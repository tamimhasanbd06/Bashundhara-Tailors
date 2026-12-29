import { NextRequest, NextResponse } from 'next/server';
import { requireStaff } from '../../../../server/auth';
import {
  checkIdempotency,
  readBankAccounts,
  readBankTransactions,
  readExpenses,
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
  const description_bn = typeof body.description_bn === 'string' ? body.description_bn.trim() : '';
  const account_id = typeof body.account_id === 'string' ? body.account_id.trim() : 'BA-01';
  const categoryRaw = typeof body.category === 'string' ? body.category : 'misc';
  const category: 'rent' | 'utilities' | 'trims' | 'salary' | 'misc' =
    categoryRaw === 'rent' || categoryRaw === 'utilities' || categoryRaw === 'trims' || categoryRaw === 'salary'
      ? categoryRaw
      : 'misc';
  const amount_bdt = Math.round(Number(body.amount_bdt ?? 0));

  if (!description_bn || !Number.isFinite(amount_bdt) || amount_bdt <= 0) {
    return NextResponse.json({ error: 'Description and valid amount are required' }, { status: 400 });
  }

  const result = await withDbLock('erp-tx', async () => {
    const cached = await checkIdempotency<Record<string, unknown>>(idemKey);
    if (cached) return { status: 200 as const, payload: { ...cached, idempotent_replay: true } };

    const [expenses, accounts, txs] = await Promise.all([
      readExpenses(), readBankAccounts(), readBankTransactions(),
    ]);
    const accIdx = accounts.findIndex((a) => a.id === account_id);
    if (accIdx < 0) return { error: 'Account not found', status: 404 as const };
    if (accounts[accIdx].balance_bdt < amount_bdt) {
      return { error: 'নির্বাচিত অ্যাকাউন্টে পর্যাপ্ত ব্যালেন্স নেই।', status: 409 as const };
    }
    const today = new Date().toISOString().slice(0, 10);
    const expense = {
      id: `EXP-${String(expenses.length + 1).padStart(2, '0')}`,
      category,
      description_bn,
      account_id,
      amount_bdt,
      date: today,
      recorded_by: auth.role_group,
    };
    accounts[accIdx] = { ...accounts[accIdx], balance_bdt: accounts[accIdx].balance_bdt - amount_bdt };
    txs.unshift({
      id: `TX-${Date.now()}`,
      date: today,
      account_id,
      type: 'debit',
      category: 'expense',
      description_bn,
      amount_bdt,
      ref: expense.id,
      reconciled: false,
    });

    await writeAtomicMulti(`exp-${expense.id}`, [
      { filename: 'expenses.json', data: [expense, ...expenses] },
      { filename: 'bank_accounts.json', data: accounts },
      { filename: 'bank_transactions.json', data: txs },
    ]);
    const payload = { expense };
    await recordIdempotency(idemKey, payload);
    return { status: 201 as const, payload };
  });

  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result.payload, { status: result.status });
}
