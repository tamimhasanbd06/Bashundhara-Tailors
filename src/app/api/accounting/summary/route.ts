import { NextResponse } from 'next/server';
import { computeErpAccountingSummary } from '../../../../services/accounting';
import { getSeedErpState } from '../../../../services/erpStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const seed = getSeedErpState();
  const summary = computeErpAccountingSummary({
    orders: seed.orders,
    employees: seed.employees,
    suppliers: seed.suppliers,
    bankAccounts: seed.bankAccounts,
    bankTransactions: seed.bankTransactions,
  });
  return NextResponse.json({ summary });
}
