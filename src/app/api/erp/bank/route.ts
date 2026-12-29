import { NextRequest, NextResponse } from 'next/server';
import { requireStaff } from '../../../../server/auth';
import {
  checkIdempotency,
  readBankAccounts,
  readBankTransactions,
  recordIdempotency,
  withDbLock,
  writeAtomicMulti,
  writeBankTransactions,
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

  // Reconciliation toggle
  if (body.action === 'reconcile' && typeof body.tx_id === 'string') {
    const txId = body.tx_id.trim();
    const updated = await withDbLock('erp-tx', async () => {
      const txs = await readBankTransactions();
      const idx = txs.findIndex((t) => t.id === txId);
      if (idx < 0) return null;
      txs[idx] = { ...txs[idx], reconciled: !txs[idx].reconciled };
      await writeBankTransactions(txs);
      return txs[idx];
    });
    if (!updated) return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    return NextResponse.json({ tx: updated });
  }

  // Inter-account transfer
  const idemKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey : null;
  const fromId = typeof body.from_account_id === 'string' ? body.from_account_id.trim() : '';
  const toId = typeof body.to_account_id === 'string' ? body.to_account_id.trim() : '';
  const amount = Math.round(Number(body.amount_bdt ?? 0));
  const note = typeof body.note_bn === 'string' ? body.note_bn.trim() : '';

  if (!fromId || !toId || fromId === toId || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: 'Invalid transfer accounts or amount' }, { status: 400 });
  }

  const result = await withDbLock('erp-tx', async () => {
    const cached = await checkIdempotency<Record<string, unknown>>(idemKey);
    if (cached) return { status: 200 as const, payload: { ...cached, idempotent_replay: true } };

    const [accounts, txs] = await Promise.all([readBankAccounts(), readBankTransactions()]);
    const fromIdx = accounts.findIndex((a) => a.id === fromId);
    const toIdx = accounts.findIndex((a) => a.id === toId);
    if (fromIdx < 0 || toIdx < 0) return { error: 'Account not found', status: 404 as const };
    if (accounts[fromIdx].balance_bdt < amount) {
      return { error: 'উৎস অ্যাকাউন্টে পর্যাপ্ত ব্যালেন্স নেই।', status: 409 as const };
    }

    accounts[fromIdx] = { ...accounts[fromIdx], balance_bdt: accounts[fromIdx].balance_bdt - amount };
    accounts[toIdx] = { ...accounts[toIdx], balance_bdt: accounts[toIdx].balance_bdt + amount };
    const today = new Date().toISOString().slice(0, 10);
    const ref = `TRF-${Date.now().toString().slice(-5)}`;
    txs.unshift(
      { id: `TX-${Date.now()}-C`, date: today, account_id: toId, type: 'credit', category: 'transfer', description_bn: note || `${accounts[fromIdx].name_bn} থেকে প্রাপ্ত`, amount_bdt: amount, ref, reconciled: true },
      { id: `TX-${Date.now()}-D`, date: today, account_id: fromId, type: 'debit', category: 'transfer', description_bn: note || `${accounts[toIdx].name_bn}-এ ট্রান্সফার`, amount_bdt: amount, ref, reconciled: true },
    );
    await writeAtomicMulti(`bank-trf-${ref}`, [
      { filename: 'bank_accounts.json', data: accounts },
      { filename: 'bank_transactions.json', data: txs },
    ]);
    const payload = { accounts, ref };
    await recordIdempotency(idemKey, payload);
    return { status: 201 as const, payload };
  });

  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result.payload, { status: result.status });
}
