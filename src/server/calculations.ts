/**
 * Server-side authoritative financial & inventory calculations.
 * Zero client-trusted totals — every invoice, due, payable, COGS, and stock check runs here.
 */

export interface OrderCalculationInput {
  unit_price_bdt: number;
  fabric_cost_per_unit_bdt: number;
  tailoring_charge_per_unit_bdt: number;
  qty: number;
  discount_bdt: number;
  tax_rate_percent?: number;
  advance_bdt: number;
}

export interface OrderCalculationResult {
  qty: number;
  fabric_cost_bdt: number;
  tailoring_charge_bdt: number;
  subtotal_bdt: number;
  discount_bdt: number;
  tax_bdt: number;
  total_bdt: number;
  advance_bdt: number;
  due_bdt: number;
  payment_status: 'paid' | 'partial' | 'unpaid';
}

function posInt(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

export function calculateOrderTotals(input: OrderCalculationInput): OrderCalculationResult {
  const qty = Math.max(1, posInt(input.qty));
  const fabricCost = posInt(input.fabric_cost_per_unit_bdt) * qty;
  const tailoringCharge = posInt(input.tailoring_charge_per_unit_bdt) * qty;
  const baseSubtotal = posInt(input.unit_price_bdt) * qty;
  const subtotal = Math.max(baseSubtotal, fabricCost + tailoringCharge);
  const discount = Math.min(posInt(input.discount_bdt), subtotal);
  const taxable = Math.max(0, subtotal - discount);
  const tax = Math.round((taxable * posInt(input.tax_rate_percent ?? 0)) / 100);
  const total = taxable + tax;
  const advance = Math.min(posInt(input.advance_bdt), total);
  const due = Math.max(0, total - advance);
  const payment_status = due === 0 ? 'paid' : advance > 0 ? 'partial' : 'unpaid';

  return {
    qty,
    fabric_cost_bdt: fabricCost,
    tailoring_charge_bdt: tailoringCharge,
    subtotal_bdt: subtotal,
    discount_bdt: discount,
    tax_bdt: tax,
    total_bdt: total,
    advance_bdt: advance,
    due_bdt: due,
    payment_status,
  };
}

export interface ServerReportInput {
  orders: ReadonlyArray<{ total_bdt: number; discount_bdt: number; fabric_cost_bdt: number; tailoring_charge_bdt: number; advance_bdt: number; due_bdt: number }>;
  invoices: ReadonlyArray<{ total_bdt: number; paid_bdt: number; due_bdt: number; payment_status: string }>;
  purchases: ReadonlyArray<{ total_bdt: number; paid_bdt: number; due_bdt: number }>;
  suppliers: ReadonlyArray<{ due_bdt: number; total_billed_bdt: number; total_paid_bdt: number }>;
  employees: ReadonlyArray<{ salary_bdt: number; status: string }>;
  expenses: ReadonlyArray<{ amount_bdt: number }>;
  fabrics: ReadonlyArray<{ stock_yards: number; cost_per_yard_bdt: number }>;
  bankAccounts: ReadonlyArray<{ balance_bdt: number; type: string; status: string }>;
  bankTransactions: ReadonlyArray<{ type: string; amount_bdt: number; reconciled: boolean }>;
}

export function calculateServerSummary(input: ServerReportInput) {
  const revenue = input.orders.reduce((s, o) => s + posInt(o.total_bdt), 0);
  const totalDiscounts = input.orders.reduce((s, o) => s + posInt(o.discount_bdt), 0);
  const totalFabricCost = input.orders.reduce((s, o) => s + posInt(o.fabric_cost_bdt), 0);
  const totalTailoringCharge = input.orders.reduce((s, o) => s + posInt(o.tailoring_charge_bdt), 0);
  const directLaborCost = Math.round(totalTailoringCharge * 0.55);
  const cogs = totalFabricCost + directLaborCost;
  const grossProfit = revenue - cogs;

  const totalCollected = input.invoices.reduce((s, inv) => s + posInt(inv.paid_bdt), 0);
  const customerOutstanding = input.invoices.reduce((s, inv) => s + posInt(inv.due_bdt), 0);

  const totalPurchases = input.purchases.reduce((s, p) => s + posInt(p.total_bdt), 0);
  const supplierPayable = input.suppliers.reduce((s, sup) => s + posInt(sup.due_bdt), 0);

  const operatingExpenses = input.expenses.reduce((s, e) => s + posInt(e.amount_bdt), 0);
  const activeEmployees = input.employees.filter((e) => e.status === 'active');
  const monthlyPayroll = activeEmployees.reduce((s, e) => s + posInt(e.salary_bdt), 0);

  const inventoryValue = input.fabrics.reduce(
    (s, f) => s + Math.round(Math.max(0, Number(f.stock_yards) || 0) * posInt(f.cost_per_yard_bdt)),
    0,
  );
  const totalStockYards = Math.round(
    input.fabrics.reduce((s, f) => s + Math.max(0, Number(f.stock_yards) || 0), 0) * 10,
  ) / 10;

  const bankAndCashBalance = input.bankAccounts
    .filter((a) => a.status === 'active')
    .reduce((s, a) => s + posInt(a.balance_bdt), 0);
  const cashBalance = input.bankAccounts
    .filter((a) => a.status === 'active' && a.type === 'cash')
    .reduce((s, a) => s + posInt(a.balance_bdt), 0);
  const unreconciledTxCount = input.bankTransactions.filter((t) => !t.reconciled).length;

  return {
    revenue_bdt: revenue,
    discounts_bdt: totalDiscounts,
    fabric_cost_bdt: totalFabricCost,
    tailoring_charge_bdt: totalTailoringCharge,
    cogs_bdt: cogs,
    gross_profit_bdt: grossProfit,
    operating_expenses_bdt: operatingExpenses,
    net_profit_bdt: grossProfit - operatingExpenses,
    total_collected_bdt: totalCollected,
    customer_outstanding_bdt: customerOutstanding,
    total_purchases_bdt: totalPurchases,
    supplier_payable_bdt: supplierPayable,
    monthly_payroll_bdt: monthlyPayroll,
    active_employee_count: activeEmployees.length,
    inventory_value_bdt: inventoryValue,
    total_stock_yards: totalStockYards,
    bank_and_cash_balance_bdt: bankAndCashBalance,
    cash_balance_bdt: cashBalance,
    unreconciled_tx_count: unreconciledTxCount,
  };
}
