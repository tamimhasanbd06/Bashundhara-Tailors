import { NextResponse } from 'next/server';
import { getSeedErpState } from '../../../services/erpStore';

export async function GET() {
  const seed = getSeedErpState();
  return NextResponse.json({
    ok: true,
    service: 'bashundhara-tailors-web',
    timestamp: new Date().toISOString(),
    counts: {
      garments: seed.garments.length,
      fabric_categories: seed.fabricCategories.length,
      fabric_colors: seed.fabricColors.length,
      customers: seed.customers.length,
      employees: seed.employees.length,
      suppliers: seed.suppliers.length,
      bank_accounts: seed.bankAccounts.length,
      orders: seed.orders.length,
    },
  });
}
