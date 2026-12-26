/**
 * বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স — কেন্দ্রীয় গাণিতিক হিসাব-নিকাশ ইউটিলিটি
 *
 * সব সংখ্যা BDT পূর্ণ টাকায় হিসাব করা হয় এবং NaN/নেগেটিভ গার্ড করা আছে।
 */

export interface OrderPricingInput {
  subtotal_bdt: number;
  discount_bdt?: number;
  tax_rate_percent?: number;
  tax_bdt?: number;
  advance_bdt?: number;
  tailoring_charge_bdt?: number;
  fabric_cost_bdt?: number;
}

export interface OrderPricingSummary {
  subtotal_bdt: number;
  discount_bdt: number;
  taxable_bdt: number;
  tax_bdt: number;
  total_bdt: number;
  advance_bdt: number;
  due_bdt: number;
  tailoring_charge_bdt: number;
  fabric_cost_bdt: number;
  cogs_bdt: number;
  gross_profit_bdt: number;
}

export interface ErpAccountingInput {
  orders: ReadonlyArray<OrderPricingInput>;
  employees: ReadonlyArray<{ salary_bdt: number; status: string }>;
  suppliers: ReadonlyArray<{ total_billed_bdt: number; total_paid_bdt: number; due_bdt: number }>;
  bankAccounts: ReadonlyArray<{ balance_bdt: number; status: string }>;
  bankTransactions: ReadonlyArray<{ type: string; amount_bdt: number; reconciled: boolean }>;
}

export interface ErpAccountingSummary {
  revenue_total_bdt: number;
  discount_total_bdt: number;
  tax_total_bdt: number;
  advance_collected_bdt: number;
  customer_due_total_bdt: number;
  tailoring_charge_total_bdt: number;
  fabric_cost_total_bdt: number;
  cogs_total_bdt: number;
  gross_profit_bdt: number;
  gross_margin_percent: number;
  payroll_monthly_bdt: number;
  active_employee_count: number;
  supplier_billed_total_bdt: number;
  supplier_paid_total_bdt: number;
  supplier_payable_bdt: number;
  bank_total_balance_bdt: number;
  bank_credits_bdt: number;
  bank_debits_bdt: number;
  unreconciled_tx_count: number;
  net_cash_position_bdt: number;
}

function safeNum(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

export function computeOrderMath(input: OrderPricingInput): OrderPricingSummary {
  const subtotal = safeNum(input.subtotal_bdt);
  const discount = Math.min(safeNum(input.discount_bdt), subtotal);
  const taxable = Math.max(0, subtotal - discount);
  const tax =
    input.tax_bdt !== undefined
      ? safeNum(input.tax_bdt)
      : Math.round((taxable * safeNum(input.tax_rate_percent)) / 100);
  const total = taxable + tax;
  const advance = Math.min(safeNum(input.advance_bdt), total);
  const due = Math.max(0, total - advance);

  const tailoringCharge =
    input.tailoring_charge_bdt !== undefined
      ? safeNum(input.tailoring_charge_bdt)
      : Math.round(subtotal * 0.6);
  const fabricCost =
    input.fabric_cost_bdt !== undefined
      ? safeNum(input.fabric_cost_bdt)
      : Math.round(subtotal * 0.4);

  // COGS = fabric material cost + direct tailoring labor cost (estimated 55% of tailoring charge)
  const directLaborCost = Math.round(tailoringCharge * 0.55);
  const cogs = fabricCost + directLaborCost;
  const grossProfit = total - cogs;

  return {
    subtotal_bdt: subtotal,
    discount_bdt: discount,
    taxable_bdt: taxable,
    tax_bdt: tax,
    total_bdt: total,
    advance_bdt: advance,
    due_bdt: due,
    tailoring_charge_bdt: tailoringCharge,
    fabric_cost_bdt: fabricCost,
    cogs_bdt: cogs,
    gross_profit_bdt: grossProfit,
  };
}

export function computeErpAccountingSummary(input: ErpAccountingInput): ErpAccountingSummary {
  let revenueTotal = 0;
  let discountTotal = 0;
  let taxTotal = 0;
  let advanceCollected = 0;
  let customerDueTotal = 0;
  let tailoringTotal = 0;
  let fabricCostTotal = 0;
  let cogsTotal = 0;

  for (const order of input.orders) {
    const calc = computeOrderMath(order);
    revenueTotal += calc.total_bdt;
    discountTotal += calc.discount_bdt;
    taxTotal += calc.tax_bdt;
    advanceCollected += calc.advance_bdt;
    customerDueTotal += calc.due_bdt;
    tailoringTotal += calc.tailoring_charge_bdt;
    fabricCostTotal += calc.fabric_cost_bdt;
    cogsTotal += calc.cogs_bdt;
  }

  const grossProfit = revenueTotal - cogsTotal;
  const grossMarginPercent =
    revenueTotal > 0 ? Math.round((grossProfit / revenueTotal) * 1000) / 10 : 0;

  const activeEmployees = input.employees.filter((e) => e.status === 'active');
  const payrollMonthly = activeEmployees.reduce((sum, e) => sum + safeNum(e.salary_bdt), 0);

  const supplierBilled = input.suppliers.reduce((sum, s) => sum + safeNum(s.total_billed_bdt), 0);
  const supplierPaid = input.suppliers.reduce((sum, s) => sum + safeNum(s.total_paid_bdt), 0);
  const supplierPayable = input.suppliers.reduce((sum, s) => sum + safeNum(s.due_bdt), 0);

  const bankTotalBalance = input.bankAccounts
    .filter((a) => a.status === 'active')
    .reduce((sum, a) => sum + safeNum(a.balance_bdt), 0);

  let bankCredits = 0;
  let bankDebits = 0;
  let unreconciledCount = 0;
  for (const tx of input.bankTransactions) {
    if (tx.type === 'credit') bankCredits += safeNum(tx.amount_bdt);
    if (tx.type === 'debit') bankDebits += safeNum(tx.amount_bdt);
    if (!tx.reconciled) unreconciledCount += 1;
  }

  return {
    revenue_total_bdt: revenueTotal,
    discount_total_bdt: discountTotal,
    tax_total_bdt: taxTotal,
    advance_collected_bdt: advanceCollected,
    customer_due_total_bdt: customerDueTotal,
    tailoring_charge_total_bdt: tailoringTotal,
    fabric_cost_total_bdt: fabricCostTotal,
    cogs_total_bdt: cogsTotal,
    gross_profit_bdt: grossProfit,
    gross_margin_percent: grossMarginPercent,
    payroll_monthly_bdt: payrollMonthly,
    active_employee_count: activeEmployees.length,
    supplier_billed_total_bdt: supplierBilled,
    supplier_paid_total_bdt: supplierPaid,
    supplier_payable_bdt: supplierPayable,
    bank_total_balance_bdt: bankTotalBalance,
    bank_credits_bdt: bankCredits,
    bank_debits_bdt: bankDebits,
    unreconciled_tx_count: unreconciledCount,
    net_cash_position_bdt: bankTotalBalance + customerDueTotal - supplierPayable,
  };
}
