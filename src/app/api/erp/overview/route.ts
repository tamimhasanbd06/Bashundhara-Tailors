import { NextRequest, NextResponse } from 'next/server';
import { requireStaff } from '../../../../server/auth';
import { calculateServerSummary } from '../../../../server/calculations';
import {
  readBankAccounts,
  readBankTransactions,
  readCustomers,
  readEmployees,
  readExpenses,
  readFabrics,
  readGarments,
  readInventoryMovements,
  readInvoices,
  readOrders,
  readPayments,
  readProductionJobs,
  readPurchases,
  readSuppliers,
} from '../../../../server/jsonDb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireStaff(req);
  if (auth instanceof NextResponse) return auth;

  const [
    garments,
    fabrics,
    customers,
    employees,
    suppliers,
    orders,
    productionJobs,
    invoices,
    purchases,
    inventoryMovements,
    payments,
    expenses,
    bankAccounts,
    bankTransactions,
  ] = await Promise.all([
    readGarments(),
    readFabrics(),
    readCustomers(),
    readEmployees(),
    readSuppliers(),
    readOrders(),
    readProductionJobs(),
    readInvoices(),
    readPurchases(),
    readInventoryMovements(),
    readPayments(),
    readExpenses(),
    readBankAccounts(),
    readBankTransactions(),
  ]);

  const summary = calculateServerSummary({
    orders,
    invoices,
    purchases,
    suppliers,
    employees,
    expenses,
    fabrics,
    bankAccounts,
    bankTransactions,
  });

  return NextResponse.json({
    actor: auth,
    summary,
    counts: {
      garments: garments.length,
      fabrics: fabrics.length,
      fabric_colors: fabrics.reduce((s, f) => s + f.colors.length, 0),
      customers: customers.length,
      employees: employees.length,
      suppliers: suppliers.length,
    },
    garments,
    fabrics,
    customers,
    employees,
    suppliers,
    orders,
    productionJobs,
    invoices,
    purchases,
    inventoryMovements,
    payments,
    expenses,
    bankAccounts,
    bankTransactions,
  });
}
