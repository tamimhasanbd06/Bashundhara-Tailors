import { NextRequest, NextResponse } from 'next/server';
import { requireStaff } from '../../../../server/auth';
import {
  checkIdempotency,
  readBankAccounts,
  readBankTransactions,
  readInvoices,
  readOrders,
  readPayments,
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
  const party_type = body.party_type === 'supplier' ? 'supplier' : 'customer';
  const invoice_id = typeof body.invoice_id === 'string' ? body.invoice_id.trim() : '';
  const supplier_id = typeof body.supplier_id === 'string' ? body.supplier_id.trim() : '';
  const account_id = typeof body.account_id === 'string' ? body.account_id.trim() : 'BA-01';
  const amount = Math.round(Number(body.amount_bdt ?? 0));
  const methodRaw = typeof body.method === 'string' ? body.method : 'cash';
  const method: 'cash' | 'bank' | 'bkash_sim' | 'nagad_sim' =
    methodRaw === 'bank' || methodRaw === 'bkash_sim' || methodRaw === 'nagad_sim' ? methodRaw : 'cash';

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: 'Valid positive payment amount is required' }, { status: 400 });
  }

  const result = await withDbLock('erp-tx', async () => {
    const cached = await checkIdempotency<Record<string, unknown>>(idemKey);
    if (cached) return { status: 200 as const, payload: { ...cached, idempotent_replay: true } };

    const [payments, invoices, orders, suppliers, accounts, txs] = await Promise.all([
      readPayments(), readInvoices(), readOrders(), readSuppliers(), readBankAccounts(), readBankTransactions(),
    ]);
    const accIdx = accounts.findIndex((a) => a.id === account_id);
    if (accIdx < 0) return { error: 'Account not found', status: 404 as const };
    const today = new Date().toISOString().slice(0, 10);

    if (party_type === 'customer') {
      const invIdx = invoices.findIndex((i) => i.id === invoice_id);
      if (invIdx < 0) return { error: 'Invoice not found', status: 404 as const };
      if (amount > invoices[invIdx].due_bdt) {
        return { error: `বকেয়ার (৳${invoices[invIdx].due_bdt}) চেয়ে বেশি পেমেন্ট গ্রহণ করা যাবে না।`, status: 409 as const };
      }
      invoices[invIdx] = {
        ...invoices[invIdx],
        paid_bdt: invoices[invIdx].paid_bdt + amount,
        due_bdt: invoices[invIdx].due_bdt - amount,
        payment_status: invoices[invIdx].due_bdt - amount === 0 ? 'paid' : 'partial',
      };
      const ordIdx = orders.findIndex((o) => o.id === invoices[invIdx].order_id);
      if (ordIdx >= 0) {
        orders[ordIdx] = {
          ...orders[ordIdx],
          advance_bdt: orders[ordIdx].advance_bdt + amount,
          due_bdt: Math.max(0, orders[ordIdx].due_bdt - amount),
        };
      }
      accounts[accIdx] = { ...accounts[accIdx], balance_bdt: accounts[accIdx].balance_bdt + amount };

      const payment = {
        id: `PAY-${Date.now()}`,
        direction: 'in' as const,
        party_type: 'customer' as const,
        party_id: invoices[invIdx].customer_id,
        invoice_id,
        account_id,
        method,
        amount_bdt: amount,
        date: today,
        ref: `SIM-${invoices[invIdx].order_no}`,
        is_simulation: true,
        note_bn: 'গ্রাহক পেমেন্ট সিমুলেশন — বাস্তব গেটওয়ে সংযুক্ত নয়',
      };
      txs.unshift({
        id: `TX-${Date.now()}`,
        date: today,
        account_id,
        type: 'credit',
        category: 'customer_payment',
        description_bn: `ইনভয়েস ${invoice_id} পেমেন্ট আদায়`,
        amount_bdt: amount,
        ref: payment.ref,
        reconciled: false,
      });

      await writeAtomicMulti(`pay-cust-${payment.id}`, [
        { filename: 'payments.json', data: [payment, ...payments] },
        { filename: 'invoices.json', data: invoices },
        { filename: 'orders.json', data: orders },
        { filename: 'bank_accounts.json', data: accounts },
        { filename: 'bank_transactions.json', data: txs },
      ]);
      const payload = { payment, invoice: invoices[invIdx], is_simulation: true };
      await recordIdempotency(idemKey, payload);
      return { status: 201 as const, payload };
    } else {
      const supIdx = suppliers.findIndex((s) => s.id === supplier_id);
      if (supIdx < 0) return { error: 'Supplier not found', status: 404 as const };
      if (amount > suppliers[supIdx].due_bdt) {
        return { error: `সাপ্লায়ার বকেয়ার (৳${suppliers[supIdx].due_bdt}) চেয়ে বেশি পরিশোধ করা যাবে না।`, status: 409 as const };
      }
      if (accounts[accIdx].balance_bdt < amount) {
        return { error: 'নির্বাচিত অ্যাকাউন্টে পর্যাপ্ত ব্যালেন্স নেই।', status: 409 as const };
      }
      suppliers[supIdx] = {
        ...suppliers[supIdx],
        total_paid_bdt: suppliers[supIdx].total_paid_bdt + amount,
        due_bdt: suppliers[supIdx].due_bdt - amount,
      };
      accounts[accIdx] = { ...accounts[accIdx], balance_bdt: accounts[accIdx].balance_bdt - amount };

      const payment = {
        id: `PAY-${Date.now()}`,
        direction: 'out' as const,
        party_type: 'supplier' as const,
        party_id: supplier_id,
        account_id,
        method,
        amount_bdt: amount,
        date: today,
        ref: `SIM-SUP-${supplier_id}`,
        is_simulation: true,
        note_bn: 'সাপ্লায়ার পেমেন্ট সিমুলেশন — বাস্তব ব্যাংক এপিআই নয়',
      };
      txs.unshift({
        id: `TX-${Date.now()}`,
        date: today,
        account_id,
        type: 'debit',
        category: 'supplier_payment',
        description_bn: `${suppliers[supIdx].name_bn} বকেয়া পরিশোধ`,
        amount_bdt: amount,
        ref: payment.ref,
        reconciled: false,
      });
      await writeAtomicMulti(`pay-sup-${payment.id}`, [
        { filename: 'payments.json', data: [payment, ...payments] },
        { filename: 'suppliers.json', data: suppliers },
        { filename: 'bank_accounts.json', data: accounts },
        { filename: 'bank_transactions.json', data: txs },
      ]);
      const payload = { payment, supplier: suppliers[supIdx], is_simulation: true };
      await recordIdempotency(idemKey, payload);
      return { status: 201 as const, payload };
    }
  });

  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result.payload, { status: result.status });
}
