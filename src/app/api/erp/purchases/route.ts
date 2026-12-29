import { NextRequest, NextResponse } from 'next/server';
import { requireStaff } from '../../../../server/auth';
import {
  checkIdempotency,
  readBankAccounts,
  readBankTransactions,
  readFabrics,
  readInventoryMovements,
  readPayments,
  readPurchases,
  readSuppliers,
  recordIdempotency,
  withDbLock,
  writeAtomicMulti,
} from '../../../../server/jsonDb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requireStaff(req);
  if (auth instanceof NextResponse) return auth;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const idemKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey : null;
  const supplier_id = typeof body.supplier_id === 'string' ? body.supplier_id.trim() : '';
  const fabric_id = typeof body.fabric_id === 'string' ? body.fabric_id.trim() : '';
  const account_id = typeof body.account_id === 'string' && body.account_id.trim() ? body.account_id.trim() : 'BA-01';
  const challan_no = typeof body.challan_no === 'string' && body.challan_no.trim() ? body.challan_no.trim() : `CH-${Date.now().toString().slice(-4)}`;
  const yards = Number(body.yards ?? 0);
  const unit_cost_bdt = Number(body.unit_cost_bdt ?? 0);
  const paid_bdt = Math.max(0, Number(body.paid_bdt ?? 0));

  if (!supplier_id || !fabric_id || !Number.isFinite(yards) || yards <= 0 || !Number.isFinite(unit_cost_bdt) || unit_cost_bdt <= 0) {
    return NextResponse.json({ error: 'Valid supplier, fabric, yards, and unit cost are required' }, { status: 400 });
  }

  const result = await withDbLock('erp-tx', async () => {
    const cached = await checkIdempotency<Record<string, unknown>>(idemKey);
    if (cached) return { status: 200 as const, payload: { ...cached, idempotent_replay: true } };

    const [purchases, suppliers, fabrics, movements, payments, accounts, txs] = await Promise.all([
      readPurchases(), readSuppliers(), readFabrics(), readInventoryMovements(),
      readPayments(), readBankAccounts(), readBankTransactions(),
    ]);
    const supIdx = suppliers.findIndex((s) => s.id === supplier_id);
    const fabIdx = fabrics.findIndex((f) => f.id === fabric_id);
    if (supIdx < 0 || fabIdx < 0) return { error: 'Supplier or fabric not found', status: 404 as const };

    if (purchases.some((p) => p.challan_no === challan_no && p.supplier_id === supplier_id)) {
      return { error: 'এই সাপ্লায়ারের এই চালান নম্বরটি আগেই এন্ট্রি করা হয়েছে।', status: 409 as const };
    }

    const total = Math.round(yards * unit_cost_bdt);
    const paid = Math.min(Math.round(paid_bdt), total);
    const due = Math.max(0, total - paid);
    const today = new Date().toISOString().slice(0, 10);

    if (paid > 0) {
      const accIdx = accounts.findIndex((a) => a.id === account_id);
      if (accIdx < 0) return { error: 'Payment account not found', status: 404 as const };
      if (accounts[accIdx].balance_bdt < paid) {
        return { error: 'নির্বাচিত অ্যাকাউন্টে পর্যাপ্ত ব্যালেন্স নেই।', status: 409 as const };
      }
      accounts[accIdx] = { ...accounts[accIdx], balance_bdt: accounts[accIdx].balance_bdt - paid };
      payments.unshift({
        id: `PAY-${Date.now()}`,
        direction: 'out',
        party_type: 'supplier',
        party_id: supplier_id,
        account_id,
        method: account_id === 'BA-01' ? 'cash' : 'bank',
        amount_bdt: paid,
        date: today,
        ref: `SIM-${challan_no}`,
        is_simulation: true,
        note_bn: `ক্রয় চালান ${challan_no} পরিশোধ (সিমুলেশন)`,
      });
      txs.unshift({
        id: `TX-${Date.now()}`,
        date: today,
        account_id,
        type: 'debit',
        category: 'supplier_payment',
        description_bn: `${suppliers[supIdx].name_bn} — চালান ${challan_no}`,
        amount_bdt: paid,
        ref: challan_no,
        reconciled: false,
      });
    }

    const purchase = {
      id: `PUR-${String(purchases.length + 1).padStart(2, '0')}`,
      challan_no,
      supplier_id,
      fabric_id,
      yards: Math.round(yards * 100) / 100,
      unit_cost_bdt: Math.round(unit_cost_bdt),
      total_bdt: total,
      paid_bdt: paid,
      due_bdt: due,
      status: (due === 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid') as 'paid' | 'partial' | 'unpaid',
      date: today,
      stock_posted: true,
    };

    fabrics[fabIdx] = {
      ...fabrics[fabIdx],
      stock_yards: Math.round((fabrics[fabIdx].stock_yards + purchase.yards) * 100) / 100,
      cost_per_yard_bdt: purchase.unit_cost_bdt,
    };
    suppliers[supIdx] = {
      ...suppliers[supIdx],
      total_billed_bdt: suppliers[supIdx].total_billed_bdt + total,
      total_paid_bdt: suppliers[supIdx].total_paid_bdt + paid,
      due_bdt: suppliers[supIdx].due_bdt + due,
    };
    movements.unshift({
      id: `MOV-${Date.now()}`,
      fabric_id,
      type: 'purchase_in',
      yards_delta: purchase.yards,
      ref_id: purchase.id,
      note_bn: `চালান ${challan_no} স্টকে গৃহীত`,
      created_at: today,
    });

    await writeAtomicMulti(`pur-${purchase.id}`, [
      { filename: 'purchases.json', data: [purchase, ...purchases] },
      { filename: 'suppliers.json', data: suppliers },
      { filename: 'fabrics.json', data: fabrics },
      { filename: 'inventory_movements.json', data: movements },
      { filename: 'payments.json', data: payments },
      { filename: 'bank_accounts.json', data: accounts },
      { filename: 'bank_transactions.json', data: txs },
    ]);

    const payload = { purchase, updated_stock_yards: fabrics[fabIdx].stock_yards };
    await recordIdempotency(idemKey, payload);
    return { status: 201 as const, payload };
  });

  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result.payload, { status: result.status });
}
