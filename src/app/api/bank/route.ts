import { NextResponse } from 'next/server';
import { getSeedErpState } from '../../../services/erpStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const seed = getSeedErpState();
  return NextResponse.json({
    accounts: seed.bankAccounts,
    transactions: seed.bankTransactions,
    total_balance_bdt: seed.bankAccounts.reduce((s, a) => s + a.balance_bdt, 0),
  });
}
