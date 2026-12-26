import { NextResponse } from 'next/server';
import { getSeedErpState } from '../../../services/erpStore';

export async function GET() {
  const seed = getSeedErpState();
  return NextResponse.json({
    suppliers: seed.suppliers,
    total_payable_bdt: seed.suppliers.reduce((s, item) => s + item.due_bdt, 0),
  });
}
