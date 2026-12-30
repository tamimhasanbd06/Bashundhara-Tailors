import type {
  DemoEmployee,
  DemoEmployeeAssignment,
  DemoFabricMovement,
  DemoFabricStock,
  DemoOrder,
  DemoOrderItem,
  DemoOrderStatus,
  DemoPaymentRecord,
  DemoVariantStock,
} from './types';

/**
 * Centralized pure financial & operational calculation engine for the Phase 11 demo DB.
 *
 * Accounting integrity rules:
 * - Integer BDT arithmetic (no floating-point drift).
 * - Never confuse Order Value, Revenue (non-cancelled), Cash Collected (simulated success), and Profit.
 * - Never invent tax rates or profit formulas not provided by records.
 * - Exclude cancelled orders, failed/cancelled payments, and duplicate references.
 */

export function safeBdt(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n);
}

export function computeProductLineTotal(unitPriceBdt: number, qty: number): number {
  const safeQty = Math.max(0, Math.floor(Number(qty) || 0));
  return safeBdt(unitPriceBdt) * safeQty;
}

export function computeCustomGarmentCost(input: {
  fabricCostBdt: number;
  tailoringChargeBdt: number;
  customizationChargeBdt: number;
}): number {
  return (
    safeBdt(input.fabricCostBdt) +
    safeBdt(input.tailoringChargeBdt) +
    safeBdt(input.customizationChargeBdt)
  );
}

export function computeOrderGrandTotal(input: {
  subtotalBdt: number;
  discountBdt?: number;
  taxBdt?: number;
  deliveryChargeBdt?: number;
}): {
  subtotal_bdt: number;
  discount_bdt: number;
  tax_bdt: number;
  delivery_charge_bdt: number;
  total_bdt: number;
} {
  const subtotal = safeBdt(input.subtotalBdt);
  const discount = Math.min(safeBdt(input.discountBdt), subtotal);
  const tax = safeBdt(input.taxBdt);
  const delivery = safeBdt(input.deliveryChargeBdt);
  const total = Math.max(0, subtotal - discount + tax + delivery);
  return {
    subtotal_bdt: subtotal,
    discount_bdt: discount,
    tax_bdt: tax,
    delivery_charge_bdt: delivery,
    total_bdt: total,
  };
}

export function computeOrderPaymentBalance(input: {
  orderTotalBdt: number;
  payments: ReadonlyArray<Pick<DemoPaymentRecord, 'status' | 'amount_bdt'>>;
  refundedBdt?: number;
}): {
  paid_bdt: number;
  refunded_bdt: number;
  due_bdt: number;
  overpaid_bdt: number;
} {
  const eligiblePaid = input.payments
    .filter((p) => p.status === 'SIMULATED_SUCCESS')
    .reduce((sum, p) => sum + safeBdt(p.amount_bdt), 0);
  const refunded = Math.min(safeBdt(input.refundedBdt), eligiblePaid);
  const netPaid = Math.max(0, eligiblePaid - refunded);
  const total = safeBdt(input.orderTotalBdt);
  return {
    paid_bdt: netPaid,
    refunded_bdt: refunded,
    due_bdt: Math.max(0, total - netPaid),
    overpaid_bdt: Math.max(0, netPaid - total),
  };
}

export interface DatePoint {
  date: string; // YYYY-MM-DD in business timezone
  order_count: number;
  gross_sales_bdt: number;
  collected_bdt: number;
}

export interface CategoryPerf {
  category: string;
  qty_sold: number;
  sales_bdt: number;
}

export interface ProductPerf {
  key: string;
  title_bn: string;
  title_en: string;
  qty_sold: number;
  sales_bdt: number;
}

export interface EmployeeWorkload {
  employee_id: string;
  employee_name: string;
  role: string;
  assigned_count: number;
  in_progress_count: number;
  completed_count: number;
}

export interface DemoFinancialSummary {
  total_orders: number;
  active_orders: number;
  cancelled_orders: number;
  delivered_orders: number;
  pending_orders: number;
  confirmed_orders: number;
  processing_orders: number;
  pending_measurements: number;
  gross_sales_bdt: number; // sum of non-cancelled order totals
  net_sales_bdt: number; // non-cancelled totals minus refunds
  total_discounts_bdt: number;
  total_delivery_bdt: number;
  total_tax_bdt: number;
  simulated_collected_bdt: number; // strictly SIMULATED_SUCCESS payments
  outstanding_balance_bdt: number;
  refunds_total_bdt: number;
  failed_payment_attempts: number;
  today_orders: number;
  today_collected_bdt: number;
  low_stock_variants: number;
  out_of_stock_variants: number;
  available_fabric_yards: number;
  fabric_consumed_yards: number;
  status_distribution: Record<DemoOrderStatus, number>;
  daily_series: DatePoint[];
  category_performance: CategoryPerf[];
  product_performance: ProductPerf[];
  employee_workload: EmployeeWorkload[];
}

export function formatBusinessDate(isoTimestamp: string, timezone = 'Asia/Dhaka'): string {
  try {
    const dt = new Date(isoTimestamp);
    if (Number.isNaN(dt.getTime())) return isoTimestamp.slice(0, 10);
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(dt);
  } catch {
    return isoTimestamp.slice(0, 10);
  }
}

export function computeDemoFinancialSummary(input: {
  orders: ReadonlyArray<DemoOrder>;
  items: ReadonlyArray<DemoOrderItem>;
  payments: ReadonlyArray<DemoPaymentRecord>;
  variantStock: ReadonlyArray<DemoVariantStock>;
  fabricStock: ReadonlyArray<DemoFabricStock>;
  fabricMovements: ReadonlyArray<DemoFabricMovement>;
  employees: ReadonlyArray<DemoEmployee>;
  assignments: ReadonlyArray<DemoEmployeeAssignment>;
  dateFrom?: string;
  dateTo?: string;
  timezone?: string;
}): DemoFinancialSummary {
  const tz = input.timezone || 'Asia/Dhaka';
  const today = formatBusinessDate(new Date().toISOString(), tz);

  const orders = input.orders.filter((o) => {
    const d = formatBusinessDate(o.created_at, tz);
    if (input.dateFrom && d < input.dateFrom) return false;
    if (input.dateTo && d > input.dateTo) return false;
    return true;
  });
  const orderIds = new Set(orders.map((o) => o.id));
  const items = input.items.filter((i) => orderIds.has(i.order_id));
  const payments = input.payments.filter((p) => orderIds.has(p.order_id));

  const statusDist: Record<DemoOrderStatus, number> = {
    measurement_pending: 0,
    pending_payment: 0,
    confirmed: 0,
    cutting: 0,
    stitching: 0,
    quality_check: 0,
    ready: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };

  let grossSales = 0;
  let refunds = 0;
  let activeRefunds = 0;
  let discounts = 0;
  let delivery = 0;
  let tax = 0;
  let outstanding = 0;
  let todayOrders = 0;
  let activeCount = 0;

  const dailyMap = new Map<string, DatePoint>();
  const ensureDay = (d: string): DatePoint => {
    let pt = dailyMap.get(d);
    if (!pt) {
      pt = { date: d, order_count: 0, gross_sales_bdt: 0, collected_bdt: 0 };
      dailyMap.set(d, pt);
    }
    return pt;
  };

  const activeOrderIds = new Set<string>();
  for (const ord of orders) {
    statusDist[ord.status] = (statusDist[ord.status] ?? 0) + 1;
    const day = formatBusinessDate(ord.created_at, tz);
    const pt = ensureDay(day);
    pt.order_count += 1;
    if (day === today) todayOrders += 1;

    refunds += safeBdt(ord.refunded_bdt);
    if (ord.status !== 'cancelled') {
      activeCount += 1;
      activeOrderIds.add(ord.id);
      activeRefunds += safeBdt(ord.refunded_bdt);
      grossSales += safeBdt(ord.total_bdt);
      discounts += safeBdt(ord.discount_bdt);
      delivery += safeBdt(ord.delivery_charge_bdt);
      tax += safeBdt(ord.tax_bdt);
      outstanding += safeBdt(ord.due_bdt);
      pt.gross_sales_bdt += safeBdt(ord.total_bdt);
    }
  }

  let simulatedCollected = 0;
  let todayCollected = 0;
  let failedAttempts = 0;
  const seenTx = new Set<string>();

  for (const pay of payments) {
    if (seenTx.has(pay.tx_ref)) continue;
    seenTx.add(pay.tx_ref);
    if (pay.status === 'SIMULATED_FAILED' || pay.status === 'CANCELLED') {
      failedAttempts += 1;
      continue;
    }
    if (pay.status === 'SIMULATED_SUCCESS' && activeOrderIds.has(pay.order_id)) {
      const amt = safeBdt(pay.amount_bdt);
      simulatedCollected += amt;
      const day = formatBusinessDate(pay.created_at, tz);
      ensureDay(day).collected_bdt += amt;
      if (day === today) todayCollected += amt;
    }
  }

  // Category & product performance from active (non-cancelled) order items only
  const catMap = new Map<string, CategoryPerf>();
  const prodMap = new Map<string, ProductPerf>();
  for (const item of items) {
    if (!activeOrderIds.has(item.order_id)) continue;
    const catKey = item.item_type === 'custom_tailoring'
      ? 'custom-tailoring'
      : item.category_slug || 'readymade';
    const cEntry = catMap.get(catKey) ?? { category: catKey, qty_sold: 0, sales_bdt: 0 };
    cEntry.qty_sold += Math.max(0, Math.floor(item.qty));
    cEntry.sales_bdt += safeBdt(item.line_total_bdt);
    catMap.set(catKey, cEntry);

    const pKey = item.product_id || item.garment_type_id || item.title_en;
    const pEntry = prodMap.get(pKey) ?? {
      key: pKey,
      title_bn: item.title_bn,
      title_en: item.title_en,
      qty_sold: 0,
      sales_bdt: 0,
    };
    pEntry.qty_sold += Math.max(0, Math.floor(item.qty));
    pEntry.sales_bdt += safeBdt(item.line_total_bdt);
    prodMap.set(pKey, pEntry);
  }

  let lowStock = 0;
  let outOfStock = 0;
  for (const v of input.variantStock) {
    if (!v.is_active) continue;
    const avail = Math.max(0, v.stock_qty - v.reserved_qty);
    if (avail <= 0) outOfStock += 1;
    else if (avail <= v.low_stock_threshold) lowStock += 1;
  }

  const availableFabricYards = Number(
    input.fabricStock
      .filter((f) => f.is_active)
      .reduce((sum, f) => sum + Math.max(0, f.stock_yards - f.reserved_yards), 0)
      .toFixed(2),
  );

  const fabricConsumedYards = Number(
    input.fabricMovements
      .filter((m) => m.movement_type === 'consumption')
      .reduce((sum, m) => sum + Math.abs(m.yards_delta), 0)
      .toFixed(2),
  );

  const workload: EmployeeWorkload[] = input.employees.map((emp) => {
    const empAssigns = input.assignments.filter((a) => a.employee_id === emp.id);
    return {
      employee_id: emp.id,
      employee_name: emp.name_bn,
      role: emp.role,
      assigned_count: empAssigns.filter((a) => a.status === 'assigned').length,
      in_progress_count: empAssigns.filter((a) => a.status === 'in_progress').length,
      completed_count: empAssigns.filter((a) => a.status === 'completed').length,
    };
  });

  const processingCount =
    statusDist.cutting + statusDist.stitching + statusDist.quality_check + statusDist.ready + statusDist.shipped;

  return {
    total_orders: orders.length,
    active_orders: activeCount,
    cancelled_orders: statusDist.cancelled,
    delivered_orders: statusDist.delivered,
    pending_orders: statusDist.pending_payment + statusDist.measurement_pending,
    confirmed_orders: statusDist.confirmed,
    processing_orders: processingCount,
    pending_measurements: statusDist.measurement_pending,
    gross_sales_bdt: grossSales,
    net_sales_bdt: Math.max(0, grossSales - activeRefunds),
    total_discounts_bdt: discounts,
    total_delivery_bdt: delivery,
    total_tax_bdt: tax,
    simulated_collected_bdt: simulatedCollected,
    outstanding_balance_bdt: outstanding,
    refunds_total_bdt: refunds,
    failed_payment_attempts: failedAttempts,
    today_orders: todayOrders,
    today_collected_bdt: todayCollected,
    low_stock_variants: lowStock,
    out_of_stock_variants: outOfStock,
    available_fabric_yards: availableFabricYards,
    fabric_consumed_yards: fabricConsumedYards,
    status_distribution: statusDist,
    daily_series: [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date)),
    category_performance: [...catMap.values()].sort((a, b) => b.sales_bdt - a.sales_bdt),
    product_performance: [...prodMap.values()].sort((a, b) => b.sales_bdt - a.sales_bdt).slice(0, 10),
    employee_workload: workload,
  };
}
