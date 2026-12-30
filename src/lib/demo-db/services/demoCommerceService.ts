import type { PaymentProviderId } from '../../../domain/commerce';
import {
  computeDemoFinancialSummary,
  computeOrderGrandTotal,
  computeOrderPaymentBalance,
  computeProductLineTotal,
  DemoFinancialSummary,
  safeBdt,
} from '../calculations';
import { createDemoId, getDemoDbConfig } from '../configuration';
import { getDemoAdapter, runAtomicBatch } from '../database';
import { ensureDemoCycleReady } from '../reset';
import { DEMO_STORES } from '../schema';
import { publishDemoEvent } from '../synchronization';
import type {
  DemoActivityLog,
  DemoCustomer,
  DemoCustomerAddress,
  DemoCustomerProfile,
  DemoCustomFabric,
  DemoCustomProduct,
  DemoCycleMeta,
  DemoEmployee,
  DemoEmployeeAssignment,
  DemoFabricMovement,
  DemoFabricOverride,
  DemoFabricStock,
  DemoInvoice,
  DemoMeasurementQuotation,
  DemoMediaBlob,
  DemoNotification,
  DemoOrder,
  DemoOrderItem,
  DemoOrderStatus,
  DemoOrderStatusEntry,
  DemoOrderType,
  DemoPaymentRecord,
  DemoPaymentStatus,
  DemoProductOverride,
  DemoStockMovement,
  DemoValidationReport,
  DemoVariantStock,
} from '../types';
import {
  assertNoSensitiveFields,
  isAllowedStatusTransition,
  isValidImageBlob,
  sanitizeText,
  toNonNegativeYards,
  toPositiveInt,
} from '../validation';

/**
 * High-level transactional services connecting Customer, Commerce Checkout,
 * Simulated Payments, Inventory, Custom Tailoring, Admin Dashboard, and Employee Queue.
 */

export interface PlaceDemoOrderInput {
  idempotency_key: string;
  order_no?: string;
  customer_id?: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  delivery_method: 'pickup' | 'courier_narayanganj' | 'courier_bd';
  delivery_address?: string;
  discount_code?: string | null;
  discount_bdt?: number;
  tax_bdt?: number;
  delivery_charge_bdt?: number;
  payment_method: PaymentProviderId;
  payment_ref?: string | null;
  payment_status: DemoPaymentStatus;
  payment_amount_bdt?: number;
  measurement_pending?: boolean;
  notes?: string;
  items: Array<{
    item_type: 'readymade' | 'custom_tailoring';
    product_id?: string;
    variant_id?: string;
    category_slug?: string;
    fabric_id?: string;
    fabric_variant_id?: string;
    garment_type_id?: string;
    title_bn: string;
    title_en: string;
    sku?: string;
    color_label?: string;
    size_code?: string;
    qty: number;
    unit_price_bdt: number;
    fabric_cost_bdt?: number;
    tailoring_charge_bdt?: number;
    customization_charge_bdt?: number;
    required_yards?: number;
    snapshot_json?: Record<string, unknown>;
  }>;
}

export interface PlaceDemoOrderResult {
  order: DemoOrder;
  items: DemoOrderItem[];
  payment: DemoPaymentRecord | null;
  invoice: DemoInvoice;
  duplicate: boolean;
}

export async function placeDemoOrderFromConfirmation(
  rawInput: PlaceDemoOrderInput,
): Promise<PlaceDemoOrderResult> {
  assertNoSensitiveFields(rawInput);
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const nowIso = new Date().toISOString();

  const idemKey = sanitizeText(rawInput.idempotency_key, 120) || createDemoId('IDEM');

  // Idempotency guard: prevent duplicate order, payment, and stock deduction
  const existingOrders = await adapter.getAll<DemoOrder>(DEMO_STORES.ORDERS);
  const duplicate = existingOrders.find((o) => o.idempotency_key === idemKey);
  if (duplicate) {
    const [allItems, allPayments, allInvoices] = await Promise.all([
      adapter.getAll<DemoOrderItem>(DEMO_STORES.ORDER_ITEMS),
      adapter.getAll<DemoPaymentRecord>(DEMO_STORES.PAYMENTS),
      adapter.getAll<DemoInvoice>(DEMO_STORES.INVOICES),
    ]);
    return {
      order: duplicate,
      items: allItems.filter((i) => i.order_id === duplicate.id),
      payment: allPayments.find((p) => p.order_id === duplicate.id) ?? null,
      invoice: allInvoices.find((inv) => inv.order_id === duplicate.id)!,
      duplicate: true,
    };
  }

  // Resolve or create synthetic customer record
  const phone = sanitizeText(rawInput.customer_phone, 32) || '01700000999';
  const email = sanitizeText(rawInput.customer_email, 120) || '';
  const name = sanitizeText(rawInput.customer_name, 120) || 'ডেমো গ্রাহক';
  const customers = await adapter.getAll<DemoCustomer>(DEMO_STORES.CUSTOMERS);
  let customer = rawInput.customer_id
    ? customers.find((c) => c.id === rawInput.customer_id)
    : customers.find((c) => c.phone === phone);

  const writes: Array<{ storeName: string; records: Array<{ id: string }> }> = [];
  let createdCustomer = false;

  if (!customer) {
    customer = {
      id: rawInput.customer_id || createDemoId('DEMO-CUS'),
      name_bn: name,
      name_en: name,
      phone,
      email,
      tier: 'new',
      is_synthetic: true,
      created_at: nowIso,
      updated_at: nowIso,
      workspace_id: meta.workspace_id,
      cycle_id: meta.cycle_id,
      source: 'demo_created',
    };
    writes.push({ storeName: DEMO_STORES.CUSTOMERS, records: [customer] });
    createdCustomer = true;
  }

  const orderId = createDemoId('ORD');
  const orderNo =
    sanitizeText(rawInput.order_no, 64) ||
    `BT-DEMO-${String(existingOrders.length + 1001)}`;

  const hasRm = rawInput.items.some((i) => i.item_type === 'readymade');
  const hasCt = rawInput.items.some((i) => i.item_type === 'custom_tailoring');
  const orderType: DemoOrderType =
    hasRm && hasCt ? 'MIXED' : hasCt ? 'CUSTOM' : 'READYMADE';

  const existingVariants = await adapter.getAll<DemoVariantStock>(DEMO_STORES.VARIANT_STOCK);
  const existingFabrics = await adapter.getAll<DemoFabricStock>(DEMO_STORES.FABRIC_STOCK);
  const variantMap = new Map(existingVariants.map((v) => [v.id, { ...v }]));
  const fabricMap = new Map(existingFabrics.map((f) => [f.id, { ...f }]));

  const orderItems: DemoOrderItem[] = [];
  const stockMovements: DemoStockMovement[] = [];
  const fabricMovements: DemoFabricMovement[] = [];
  const touchedVariants: DemoVariantStock[] = [];
  const touchedFabrics: DemoFabricStock[] = [];

  let subtotal = 0;

  for (const item of rawInput.items) {
    const qty = Math.max(1, Math.floor(Number(item.qty) || 1));
    const unitPrice = safeBdt(item.unit_price_bdt);
    const lineTotal = computeProductLineTotal(unitPrice, qty);
    subtotal += lineTotal;

    const requiredYards = toNonNegativeYards(item.required_yards ?? 0);
    let fabricConsumed = false;

    // Inventory validation & deduction for readymade confirmed orders
    if (
      item.item_type === 'readymade' &&
      item.variant_id &&
      !rawInput.measurement_pending &&
      rawInput.payment_status === 'SIMULATED_SUCCESS'
    ) {
      const vRec = variantMap.get(item.variant_id);
      if (vRec) {
        const avail = Math.max(0, vRec.stock_qty - vRec.reserved_qty);
        if (avail < qty) {
          throw new Error(
            `পর্যাপ্ত স্টক নেই (${item.sku ?? item.title_bn}): আছে ${avail}টি, প্রয়োজন ${qty}টি।`,
          );
        }
        const before = vRec.stock_qty;
        vRec.stock_qty = Math.max(0, before - qty);
        vRec.updated_at = nowIso;
        touchedVariants.push(vRec);
        stockMovements.push({
          id: createDemoId('SMV'),
          variant_id: vRec.id,
          product_id: vRec.product_id,
          sku: vRec.sku,
          order_id: orderId,
          movement_type: 'sale_deduction',
          qty_delta: -qty,
          stock_before: before,
          stock_after: vRec.stock_qty,
          reason: `Readymade order ${orderNo}`,
          actor_name: name,
          created_at: nowIso,
          cycle_id: meta.cycle_id,
        });
      }
    }

    // Fabric consumption tracking for custom tailoring orders
    if (
      item.item_type === 'custom_tailoring' &&
      item.fabric_variant_id &&
      requiredYards > 0 &&
      !rawInput.measurement_pending &&
      rawInput.payment_status === 'SIMULATED_SUCCESS'
    ) {
      const totalYards = toNonNegativeYards(requiredYards * qty);
      const fRec = fabricMap.get(item.fabric_variant_id);
      if (fRec) {
        const avail = Math.max(0, fRec.stock_yards - fRec.reserved_yards);
        if (avail < totalYards) {
          throw new Error(
            `পর্যাপ্ত কাপড় মজুত নেই (${item.title_bn}): আছে ${avail} গজ, প্রয়োজন ${totalYards} গজ।`,
          );
        }
        const before = fRec.stock_yards;
        fRec.stock_yards = toNonNegativeYards(before - totalYards);
        fRec.updated_at = nowIso;
        touchedFabrics.push(fRec);
        fabricConsumed = true;
        fabricMovements.push({
          id: createDemoId('FMV'),
          fabric_variant_id: fRec.id,
          fabric_id: fRec.fabric_id,
          order_id: orderId,
          movement_type: 'consumption',
          yards_delta: -totalYards,
          yards_before: before,
          yards_after: fRec.stock_yards,
          reason: `Custom tailoring order ${orderNo}`,
          actor_name: name,
          created_at: nowIso,
          cycle_id: meta.cycle_id,
        });
      }
    }

    orderItems.push({
      id: createDemoId('OIT'),
      order_id: orderId,
      item_type: item.item_type,
      product_id: item.product_id,
      variant_id: item.variant_id,
      category_slug: item.category_slug,
      fabric_id: item.fabric_id,
      fabric_variant_id: item.fabric_variant_id,
      garment_type_id: item.garment_type_id,
      title_bn: sanitizeText(item.title_bn, 160),
      title_en: sanitizeText(item.title_en, 160),
      sku: item.sku,
      color_label: item.color_label,
      size_code: item.size_code,
      qty,
      unit_price_bdt: unitPrice,
      fabric_cost_bdt: safeBdt(item.fabric_cost_bdt),
      tailoring_charge_bdt: safeBdt(item.tailoring_charge_bdt),
      customization_charge_bdt: safeBdt(item.customization_charge_bdt),
      line_total_bdt: lineTotal,
      required_yards: requiredYards,
      fabric_consumed: fabricConsumed,
      snapshot_json: item.snapshot_json ?? {},
      cycle_id: meta.cycle_id,
    });
  }

  const pricing = computeOrderGrandTotal({
    subtotalBdt: subtotal,
    discountBdt: rawInput.discount_bdt,
    taxBdt: rawInput.tax_bdt,
    deliveryChargeBdt: rawInput.delivery_charge_bdt,
  });

  const paymentStatus: DemoPaymentStatus = rawInput.measurement_pending
    ? 'unpaid'
    : rawInput.payment_status;

  let paymentRecord: DemoPaymentRecord | null = null;
  if (
    !rawInput.measurement_pending &&
    (rawInput.payment_ref ||
      paymentStatus === 'SIMULATED_SUCCESS' ||
      paymentStatus === 'SIMULATED_FAILED' ||
      paymentStatus === 'CANCELLED')
  ) {
    paymentRecord = {
      id: createDemoId('PAY'),
      tx_ref:
        sanitizeText(rawInput.payment_ref, 100) ||
        createDemoId(`SIM-${rawInput.payment_method.toUpperCase().slice(0, 6)}`),
      idempotency_key: `pay-${idemKey}`,
      order_id: orderId,
      order_no: orderNo,
      customer_id: customer.id,
      provider: rawInput.payment_method,
      amount_bdt: safeBdt(rawInput.payment_amount_bdt ?? pricing.total_bdt),
      status: paymentStatus,
      is_simulated: true,
      label_notice: 'DEMO — NOT A REAL TRANSACTION',
      created_at: nowIso,
      updated_at: nowIso,
      cycle_id: meta.cycle_id,
    };
    writes.push({ storeName: DEMO_STORES.PAYMENTS, records: [paymentRecord] });
  }

  const balance = computeOrderPaymentBalance({
    orderTotalBdt: pricing.total_bdt,
    payments: paymentRecord ? [paymentRecord] : [],
  });

  const initialStatus: DemoOrderStatus = rawInput.measurement_pending
    ? 'measurement_pending'
    : paymentStatus === 'SIMULATED_SUCCESS'
      ? 'confirmed'
      : 'pending_payment';

  const order: DemoOrder = {
    id: orderId,
    order_no: orderNo,
    idempotency_key: idemKey,
    customer_id: customer.id,
    customer_name: name,
    customer_phone: phone,
    customer_email: email,
    order_type: orderType,
    status: initialStatus,
    payment_status: paymentStatus,
    payment_method: rawInput.payment_method,
    payment_ref: paymentRecord?.tx_ref ?? null,
    measurement_pending: Boolean(rawInput.measurement_pending),
    delivery_method: rawInput.delivery_method,
    delivery_address: sanitizeText(rawInput.delivery_address, 300),
    discount_code: rawInput.discount_code ? sanitizeText(rawInput.discount_code, 40) : null,
    subtotal_bdt: pricing.subtotal_bdt,
    discount_bdt: pricing.discount_bdt,
    tax_bdt: pricing.tax_bdt,
    delivery_charge_bdt: pricing.delivery_charge_bdt,
    total_bdt: pricing.total_bdt,
    paid_bdt: balance.paid_bdt,
    refunded_bdt: 0,
    due_bdt: balance.due_bdt,
    assigned_employee_id: null,
    assigned_employee_name: null,
    notes: sanitizeText(rawInput.notes, 400),
    is_demo: true,
    source: 'demo_created',
    workspace_id: meta.workspace_id,
    cycle_id: meta.cycle_id,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const historyEntry: DemoOrderStatusEntry = {
    id: createDemoId('OSH'),
    order_id: orderId,
    from_status: null,
    to_status: initialStatus,
    actor_role: 'customer',
    actor_name: name,
    note_bn: rawInput.measurement_pending
      ? 'দোকানে মাপ প্রদানের অনুরোধ জমা হয়েছে (অপরিশোধিত কোটেশন)।'
      : 'সিমুলেটেড পেমেন্ট যাচাইয়ের পর ডেমো অর্ডার নিশ্চিত হয়েছে।',
    note_en: rawInput.measurement_pending
      ? 'Showroom measurement quotation submitted (unpaid).'
      : 'Demo order confirmed following simulated payment.',
    created_at: nowIso,
    cycle_id: meta.cycle_id,
  };

  const invoice: DemoInvoice = {
    id: createDemoId('INV'),
    invoice_no: `INV-${orderNo}`,
    order_id: orderId,
    order_no: orderNo,
    customer_id: customer.id,
    customer_name: name,
    customer_phone: phone,
    order_type: orderType,
    subtotal_bdt: order.subtotal_bdt,
    discount_bdt: order.discount_bdt,
    tax_bdt: order.tax_bdt,
    delivery_charge_bdt: order.delivery_charge_bdt,
    total_bdt: order.total_bdt,
    paid_bdt: order.paid_bdt,
    due_bdt: order.due_bdt,
    payment_status: order.payment_status,
    payment_method: order.payment_method,
    payment_ref: order.payment_ref,
    items_snapshot: orderItems,
    notice_en: 'DEMO — NOT A REAL TRANSACTION',
    notice_bn: 'ডেমো — এটি কোনো বাস্তব আর্থিক লেনদেন নয়',
    issued_at: nowIso,
    updated_at: nowIso,
    cycle_id: meta.cycle_id,
  };

  const notification: DemoNotification = {
    id: createDemoId('NTF'),
    audience: 'admin',
    target_id: null,
    title_bn: rawInput.measurement_pending ? 'নতুন মাপ কোটেশন' : 'নতুন ডেমো অর্ডার',
    title_en: rawInput.measurement_pending ? 'New Measurement Quotation' : 'New Demo Order',
    body_bn: `${name} — ${orderNo} (৳${order.total_bdt})`,
    body_en: `${name} — ${orderNo} (৳${order.total_bdt})`,
    related_order_id: orderId,
    read: false,
    created_at: nowIso,
    cycle_id: meta.cycle_id,
  };

  const activity: DemoActivityLog = {
    id: createDemoId('ACT'),
    event_type: 'ORDER_CREATED',
    entity_type: 'order',
    entity_id: orderId,
    actor_role: 'customer',
    actor_name: name,
    summary_bn: `অর্ডার ${orderNo} তৈরি হয়েছে (মোট ৳${order.total_bdt})`,
    summary_en: `Order ${orderNo} created (total ৳${order.total_bdt})`,
    created_at: nowIso,
    cycle_id: meta.cycle_id,
  };

  writes.push(
    { storeName: DEMO_STORES.ORDERS, records: [order] },
    { storeName: DEMO_STORES.ORDER_ITEMS, records: orderItems },
    { storeName: DEMO_STORES.ORDER_STATUS_HISTORY, records: [historyEntry] },
    { storeName: DEMO_STORES.INVOICES, records: [invoice] },
    { storeName: DEMO_STORES.NOTIFICATIONS, records: [notification] },
    { storeName: DEMO_STORES.ACTIVITY_LOGS, records: [activity] },
  );

  if (touchedVariants.length > 0) {
    writes.push({ storeName: DEMO_STORES.VARIANT_STOCK, records: touchedVariants });
  }
  if (stockMovements.length > 0) {
    writes.push({ storeName: DEMO_STORES.STOCK_MOVEMENTS, records: stockMovements });
  }
  if (touchedFabrics.length > 0) {
    writes.push({ storeName: DEMO_STORES.FABRIC_STOCK, records: touchedFabrics });
  }
  if (fabricMovements.length > 0) {
    writes.push({ storeName: DEMO_STORES.FABRIC_MOVEMENTS, records: fabricMovements });
  }

  if (rawInput.measurement_pending) {
    const firstCt = orderItems.find((i) => i.item_type === 'custom_tailoring') ?? orderItems[0];
    const quotation: DemoMeasurementQuotation = {
      id: createDemoId('QOT'),
      order_id: orderId,
      order_no: orderNo,
      customer_id: customer.id,
      customer_name: name,
      garment_type_label: firstCt?.title_bn ?? 'কাস্টম পোশাক',
      estimated_price_bdt: order.total_bdt,
      approved_price_bdt: null,
      status: 'pending',
      synthetic_measurements: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: nowIso,
      cycle_id: meta.cycle_id,
    };
    writes.push({ storeName: DEMO_STORES.MEASUREMENT_QUOTATIONS, records: [quotation] });
  }

  await runAtomicBatch(writes);

  if (createdCustomer) publishDemoEvent('CUSTOMER_CREATED', meta.cycle_id, customer.id);
  publishDemoEvent('ORDER_CREATED', meta.cycle_id, orderId);
  if (initialStatus === 'confirmed') publishDemoEvent('ORDER_CONFIRMED', meta.cycle_id, orderId);
  if (paymentRecord?.status === 'SIMULATED_SUCCESS') {
    publishDemoEvent('PAYMENT_SIMULATED', meta.cycle_id, paymentRecord.id);
  }
  if (stockMovements.length > 0) publishDemoEvent('STOCK_CHANGED', meta.cycle_id, orderId);
  if (fabricMovements.length > 0) publishDemoEvent('FABRIC_CONSUMED', meta.cycle_id, orderId);

  return { order, items: orderItems, payment: paymentRecord, invoice, duplicate: false };
}

export async function recordSimulatedPaymentAttempt(input: {
  orderId: string;
  provider: PaymentProviderId;
  amountBdt: number;
  outcome: 'SIMULATED_SUCCESS' | 'SIMULATED_FAILED' | 'CANCELLED';
  idempotencyKey: string;
}): Promise<DemoPaymentRecord> {
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const nowIso = new Date().toISOString();

  const existingPays = await adapter.getAll<DemoPaymentRecord>(DEMO_STORES.PAYMENTS);
  const dup = existingPays.find((p) => p.idempotency_key === input.idempotencyKey);
  if (dup) return dup;

  const order = await adapter.get<DemoOrder>(DEMO_STORES.ORDERS, input.orderId);
  if (!order) throw new Error('অর্ডার খুঁজে পাওয়া যায়নি।');

  const alreadyPaid = existingPays.some(
    (p) => p.order_id === order.id && p.status === 'SIMULATED_SUCCESS',
  );
  if (input.outcome === 'SIMULATED_SUCCESS' && alreadyPaid) {
    throw new Error('এই অর্ডারের পেমেন্ট ইতিমধ্যে সম্পন্ন হয়েছে।');
  }

  const record: DemoPaymentRecord = {
    id: createDemoId('PAY'),
    tx_ref: createDemoId(`SIM-${input.provider.toUpperCase().slice(0, 6)}`),
    idempotency_key: input.idempotencyKey,
    order_id: order.id,
    order_no: order.order_no,
    customer_id: order.customer_id,
    provider: input.provider,
    amount_bdt: safeBdt(input.amountBdt),
    status: input.outcome,
    is_simulated: true,
    label_notice: 'DEMO — NOT A REAL TRANSACTION',
    created_at: nowIso,
    updated_at: nowIso,
    cycle_id: meta.cycle_id,
  };

  const writes: Array<{ storeName: string; records: Array<{ id: string }> }> = [
    { storeName: DEMO_STORES.PAYMENTS, records: [record] },
  ];

  if (input.outcome === 'SIMULATED_SUCCESS') {
    const orderPayments = [...existingPays.filter((p) => p.order_id === order.id), record];
    const balance = computeOrderPaymentBalance({
      orderTotalBdt: order.total_bdt,
      payments: orderPayments,
      refundedBdt: order.refunded_bdt,
    });
    const updatedOrder: DemoOrder = {
      ...order,
      paid_bdt: balance.paid_bdt,
      due_bdt: balance.due_bdt,
      payment_status: 'SIMULATED_SUCCESS',
      payment_method: input.provider,
      payment_ref: record.tx_ref,
      status: order.status === 'pending_payment' ? 'confirmed' : order.status,
      updated_at: nowIso,
    };
    writes.push({ storeName: DEMO_STORES.ORDERS, records: [updatedOrder] });

    const inv = (await adapter.getAll<DemoInvoice>(DEMO_STORES.INVOICES)).find(
      (i) => i.order_id === order.id,
    );
    if (inv) {
      const updatedInvoice: DemoInvoice = {
        ...inv,
        paid_bdt: balance.paid_bdt,
        due_bdt: balance.due_bdt,
        payment_status: 'SIMULATED_SUCCESS',
        payment_ref: record.tx_ref,
        payment_method: input.provider,
        updated_at: nowIso,
      };
      writes.push({
        storeName: DEMO_STORES.INVOICES,
        records: [updatedInvoice],
      });
    }
  }

  await runAtomicBatch(writes);
  publishDemoEvent(
    input.outcome === 'SIMULATED_SUCCESS' ? 'PAYMENT_SIMULATED' : 'PAYMENT_FAILED',
    meta.cycle_id,
    record.id,
  );
  return record;
}

export async function cancelDemoOrder(input: {
  orderId: string;
  actorRole: 'admin' | 'customer';
  actorName: string;
  reason?: string;
}): Promise<DemoOrder> {
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const nowIso = new Date().toISOString();

  const order = await adapter.get<DemoOrder>(DEMO_STORES.ORDERS, input.orderId);
  if (!order) throw new Error('অর্ডার পাওয়া যায়নি।');
  if (!isAllowedStatusTransition(order.order_type, order.status, 'cancelled')) {
    throw new Error('এই অবস্থার অর্ডার বাতিল করা যাবে না।');
  }

  const [allItems, allVariants, allStockMoves, allAssignments] = await Promise.all([
    adapter.getAll<DemoOrderItem>(DEMO_STORES.ORDER_ITEMS),
    adapter.getAll<DemoVariantStock>(DEMO_STORES.VARIANT_STOCK),
    adapter.getAll<DemoStockMovement>(DEMO_STORES.STOCK_MOVEMENTS),
    adapter.getAll<DemoEmployeeAssignment>(DEMO_STORES.ASSIGNMENTS),
  ]);

  const items = allItems.filter((i) => i.order_id === order.id);
  const alreadyReversed = new Set(
    allStockMoves
      .filter((m) => m.order_id === order.id && m.movement_type === 'cancel_reversal')
      .map((m) => m.variant_id),
  );

  const variantMap = new Map(allVariants.map((v) => [v.id, { ...v }]));
  const updatedVariants: DemoVariantStock[] = [];
  const reversalMoves: DemoStockMovement[] = [];

  for (const item of items) {
    if (item.item_type === 'readymade' && item.variant_id && !alreadyReversed.has(item.variant_id)) {
      const deducted = allStockMoves.some(
        (m) =>
          m.order_id === order.id &&
          m.variant_id === item.variant_id &&
          m.movement_type === 'sale_deduction',
      );
      if (deducted) {
        const vRec = variantMap.get(item.variant_id);
        if (vRec) {
          const before = vRec.stock_qty;
          vRec.stock_qty = before + item.qty;
          vRec.updated_at = nowIso;
          updatedVariants.push(vRec);
          reversalMoves.push({
            id: createDemoId('SMV'),
            variant_id: vRec.id,
            product_id: vRec.product_id,
            sku: vRec.sku,
            order_id: order.id,
            movement_type: 'cancel_reversal',
            qty_delta: item.qty,
            stock_before: before,
            stock_after: vRec.stock_qty,
            reason: `Cancelled ${order.order_no}`,
            actor_name: input.actorName,
            created_at: nowIso,
            cycle_id: meta.cycle_id,
          });
        }
      }
    }
  }

  // Note: Already consumed fabric is NOT automatically restored (per approved business rule)

  const refunded = order.paid_bdt;
  const updatedOrder: DemoOrder = {
    ...order,
    status: 'cancelled',
    payment_status: order.paid_bdt > 0 ? 'refunded' : 'CANCELLED',
    refunded_bdt: refunded,
    due_bdt: 0,
    updated_at: nowIso,
  };

  const historyEntry: DemoOrderStatusEntry = {
    id: createDemoId('OSH'),
    order_id: order.id,
    from_status: order.status,
    to_status: 'cancelled',
    actor_role: input.actorRole,
    actor_name: input.actorName,
    note_bn: input.reason || 'অর্ডার বাতিল করা হয়েছে; অব্যবহৃত রেডিমেড স্টক ফিরিয়ে দেওয়া হয়েছে।',
    note_en: input.reason || 'Order cancelled; unconsumed readymade stock reversed.',
    created_at: nowIso,
    cycle_id: meta.cycle_id,
  };

  const updatedAssigns = allAssignments
    .filter((a) => a.order_id === order.id && a.status !== 'completed')
    .map((a) => ({ ...a, status: 'cancelled' as const, updated_at: nowIso }));

  const writes: Array<{ storeName: string; records: Array<{ id: string }> }> = [
    { storeName: DEMO_STORES.ORDERS, records: [updatedOrder] },
    { storeName: DEMO_STORES.ORDER_STATUS_HISTORY, records: [historyEntry] },
  ];
  if (updatedVariants.length > 0) {
    writes.push({ storeName: DEMO_STORES.VARIANT_STOCK, records: updatedVariants });
  }
  if (reversalMoves.length > 0) {
    writes.push({ storeName: DEMO_STORES.STOCK_MOVEMENTS, records: reversalMoves });
  }
  if (updatedAssigns.length > 0) {
    writes.push({ storeName: DEMO_STORES.ASSIGNMENTS, records: updatedAssigns });
  }

  await runAtomicBatch(writes);
  publishDemoEvent('ORDER_CANCELLED', meta.cycle_id, order.id);
  if (reversalMoves.length > 0) publishDemoEvent('STOCK_CHANGED', meta.cycle_id, order.id);
  return updatedOrder;
}

export async function assignDemoEmployee(input: {
  orderId: string;
  employeeId: string;
  assignedBy: string;
  notes?: string;
}): Promise<DemoEmployeeAssignment> {
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const nowIso = new Date().toISOString();

  const [order, employee] = await Promise.all([
    adapter.get<DemoOrder>(DEMO_STORES.ORDERS, input.orderId),
    adapter.get<DemoEmployee>(DEMO_STORES.EMPLOYEES, input.employeeId),
  ]);
  if (!order) throw new Error('অর্ডার পাওয়া যায়নি।');
  if (!employee) throw new Error('কর্মী খুঁজে পাওয়া যায়নি।');

  const assignment: DemoEmployeeAssignment = {
    id: createDemoId('ASN'),
    order_id: order.id,
    order_no: order.order_no,
    employee_id: employee.id,
    employee_name: employee.name_bn,
    stage: order.status,
    status: 'assigned',
    notes: sanitizeText(input.notes, 240),
    assigned_by: sanitizeText(input.assignedBy, 80) || 'Admin',
    assigned_at: nowIso,
    updated_at: nowIso,
    completed_at: null,
    cycle_id: meta.cycle_id,
  };

  const updatedOrder: DemoOrder = {
    ...order,
    assigned_employee_id: employee.id,
    assigned_employee_name: employee.name_bn,
    updated_at: nowIso,
  };

  const notif: DemoNotification = {
    id: createDemoId('NTF'),
    audience: 'employee',
    target_id: employee.id,
    title_bn: 'নতুন কাজ নির্ধারিত হয়েছে',
    title_en: 'New Task Assigned',
    body_bn: `অর্ডার ${order.order_no} আপনার কিউতে যুক্ত হয়েছে।`,
    body_en: `Order ${order.order_no} has been assigned to you.`,
    related_order_id: order.id,
    read: false,
    created_at: nowIso,
    cycle_id: meta.cycle_id,
  };

  await runAtomicBatch([
    { storeName: DEMO_STORES.ASSIGNMENTS, records: [assignment] },
    { storeName: DEMO_STORES.ORDERS, records: [updatedOrder] },
    { storeName: DEMO_STORES.NOTIFICATIONS, records: [notif] },
  ]);

  publishDemoEvent('EMPLOYEE_ASSIGNED', meta.cycle_id, assignment.id);
  return assignment;
}

export async function updateDemoProductionStage(input: {
  orderId: string;
  nextStatus: DemoOrderStatus;
  actorRole: 'admin' | 'employee';
  actorName: string;
  note?: string;
}): Promise<DemoOrder> {
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const nowIso = new Date().toISOString();

  const order = await adapter.get<DemoOrder>(DEMO_STORES.ORDERS, input.orderId);
  if (!order) throw new Error('অর্ডার পাওয়া যায়নি।');
  if (!isAllowedStatusTransition(order.order_type, order.status, input.nextStatus)) {
    throw new Error(`ধাপ পরিবর্তন অনুমোদিত নয়: ${order.status} → ${input.nextStatus}`);
  }

  const updatedOrder: DemoOrder = {
    ...order,
    status: input.nextStatus,
    updated_at: nowIso,
  };

  const history: DemoOrderStatusEntry = {
    id: createDemoId('OSH'),
    order_id: order.id,
    from_status: order.status,
    to_status: input.nextStatus,
    actor_role: input.actorRole,
    actor_name: input.actorName,
    note_bn: sanitizeText(input.note, 200) || `অবস্থা পরিবর্তিত: ${input.nextStatus}`,
    note_en: sanitizeText(input.note, 200) || `Stage updated to ${input.nextStatus}`,
    created_at: nowIso,
    cycle_id: meta.cycle_id,
  };

  const allAssigns = await adapter.getAll<DemoEmployeeAssignment>(DEMO_STORES.ASSIGNMENTS);
  const updatedAssigns = allAssigns
    .filter((a) => a.order_id === order.id && a.status !== 'cancelled')
    .map((a) => ({
      ...a,
      stage: input.nextStatus,
      status:
        input.nextStatus === 'delivered' || input.nextStatus === 'ready'
          ? ('completed' as const)
          : ('in_progress' as const),
      completed_at:
        input.nextStatus === 'delivered' || input.nextStatus === 'ready' ? nowIso : a.completed_at,
      updated_at: nowIso,
    }));

  const writes: Array<{ storeName: string; records: Array<{ id: string }> }> = [
    { storeName: DEMO_STORES.ORDERS, records: [updatedOrder] },
    { storeName: DEMO_STORES.ORDER_STATUS_HISTORY, records: [history] },
  ];
  if (updatedAssigns.length > 0) {
    writes.push({ storeName: DEMO_STORES.ASSIGNMENTS, records: updatedAssigns });
  }

  await runAtomicBatch(writes);
  publishDemoEvent(
    input.nextStatus === 'delivered' ? 'ORDER_DELIVERED' : 'PRODUCTION_UPDATED',
    meta.cycle_id,
    order.id,
  );
  return updatedOrder;
}

export async function approveDemoMeasurementQuotation(input: {
  quotationId: string;
  approvedPriceBdt: number;
  reviewedBy: string;
}): Promise<DemoMeasurementQuotation> {
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const nowIso = new Date().toISOString();

  const quote = await adapter.get<DemoMeasurementQuotation>(
    DEMO_STORES.MEASUREMENT_QUOTATIONS,
    input.quotationId,
  );
  if (!quote) throw new Error('মাপ কোটেশন পাওয়া যায়নি।');

  const updatedQuote: DemoMeasurementQuotation = {
    ...quote,
    approved_price_bdt: safeBdt(input.approvedPriceBdt),
    status: 'approved',
    reviewed_by: sanitizeText(input.reviewedBy, 80) || 'Admin',
    reviewed_at: nowIso,
  };

  const writes: Array<{ storeName: string; records: Array<{ id: string }> }> = [
    { storeName: DEMO_STORES.MEASUREMENT_QUOTATIONS, records: [updatedQuote] },
  ];

  const order = await adapter.get<DemoOrder>(DEMO_STORES.ORDERS, quote.order_id);
  if (order) {
    const updatedOrder: DemoOrder = {
      ...order,
      total_bdt: safeBdt(input.approvedPriceBdt),
      due_bdt: Math.max(0, safeBdt(input.approvedPriceBdt) - order.paid_bdt),
      status: 'pending_payment',
      measurement_pending: false,
      updated_at: nowIso,
    };
    writes.push({
      storeName: DEMO_STORES.ORDERS,
      records: [updatedOrder],
    });
  }

  await runAtomicBatch(writes);
  publishDemoEvent('MEASUREMENT_APPROVED', meta.cycle_id, quote.id);
  return updatedQuote;
}

export async function upsertDemoProductOverride(input: {
  productId: string;
  nameBn?: string;
  nameEn?: string;
  basePriceBdt?: number;
  archived?: boolean;
  updatedBy: string;
}): Promise<DemoProductOverride> {
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const nowIso = new Date().toISOString();

  const existing = await adapter.get<DemoProductOverride>(
    DEMO_STORES.PRODUCT_OVERRIDES,
    input.productId,
  );
  const rec: DemoProductOverride = {
    id: input.productId,
    product_id: input.productId,
    name_bn: input.nameBn !== undefined ? sanitizeText(input.nameBn, 160) : existing?.name_bn,
    name_en: input.nameEn !== undefined ? sanitizeText(input.nameEn, 160) : existing?.name_en,
    base_price_bdt:
      input.basePriceBdt !== undefined ? safeBdt(input.basePriceBdt) : existing?.base_price_bdt,
    archived: input.archived !== undefined ? input.archived : existing?.archived,
    updated_at: nowIso,
    updated_by: sanitizeText(input.updatedBy, 80) || 'Admin',
    cycle_id: meta.cycle_id,
  };
  await adapter.put(DEMO_STORES.PRODUCT_OVERRIDES, rec);
  publishDemoEvent('PRODUCT_UPDATED', meta.cycle_id, rec.product_id);
  return rec;
}

export async function addDemoCustomProduct(input: {
  nameBn: string;
  nameEn: string;
  categorySlug: string;
  basePriceBdt: number;
  stockQty: number;
  imageUrl?: string;
}): Promise<DemoCustomProduct> {
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const nowIso = new Date().toISOString();
  const id = createDemoId('DEMO-PRD');
  const slug = `demo-${id.toLowerCase()}`;
  const rec: DemoCustomProduct = {
    id,
    slug,
    category_id: input.categorySlug,
    category_slug: sanitizeText(input.categorySlug, 60) || 'panjabi',
    name_bn: sanitizeText(input.nameBn, 140),
    name_en: sanitizeText(input.nameEn, 140) || sanitizeText(input.nameBn, 140),
    details_bn: 'অ্যাডমিন ডেমো প্যানেল থেকে যুক্ত অস্থায়ী পণ্য (২৪ ঘণ্টায় রিসেট হবে)।',
    details_en: 'Temporary demo product added from admin panel (resets after 24 hours).',
    base_price_bdt: safeBdt(input.basePriceBdt),
    image_url: sanitizeText(input.imageUrl, 300) || '/assets/commerce/rm_panjabi_ivory.webp',
    stock_qty: toPositiveInt(input.stockQty),
    sku: `SKU-${id.slice(-6)}`,
    is_active: true,
    created_at: nowIso,
    updated_at: nowIso,
    cycle_id: meta.cycle_id,
    source: 'demo_created',
  };

  const variantRec: DemoVariantStock = {
    id: `${id}-VAR-1`,
    variant_id: `${id}-VAR-1`,
    product_id: id,
    sku: rec.sku,
    color_id: 'default',
    size_id: 'L',
    price_bdt: rec.base_price_bdt,
    stock_qty: rec.stock_qty,
    baseline_stock_qty: rec.stock_qty,
    reserved_qty: 0,
    low_stock_threshold: 3,
    is_active: true,
    updated_at: nowIso,
    cycle_id: meta.cycle_id,
  };

  await runAtomicBatch([
    { storeName: DEMO_STORES.CUSTOM_PRODUCTS, records: [rec] },
    { storeName: DEMO_STORES.VARIANT_STOCK, records: [variantRec] },
  ]);
  publishDemoEvent('PRODUCT_UPDATED', meta.cycle_id, rec.id);
  publishDemoEvent('STOCK_CHANGED', meta.cycle_id, variantRec.id);
  return rec;
}

export async function adjustDemoVariantStock(input: {
  variantId: string;
  productId: string;
  sku: string;
  newQty: number;
  priceBdt?: number;
  actorName: string;
  reason?: string;
}): Promise<DemoVariantStock> {
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const nowIso = new Date().toISOString();

  const existing = await adapter.get<DemoVariantStock>(DEMO_STORES.VARIANT_STOCK, input.variantId);
  const safeNew = toPositiveInt(input.newQty);
  const before = existing?.stock_qty ?? safeNew;
  const rec: DemoVariantStock = {
    id: input.variantId,
    variant_id: input.variantId,
    product_id: input.productId,
    sku: input.sku,
    color_id: existing?.color_id ?? '',
    size_id: existing?.size_id ?? '',
    price_bdt: input.priceBdt !== undefined ? safeBdt(input.priceBdt) : existing?.price_bdt ?? 0,
    stock_qty: safeNew,
    baseline_stock_qty: existing?.baseline_stock_qty ?? safeNew,
    reserved_qty: existing?.reserved_qty ?? 0,
    low_stock_threshold: existing?.low_stock_threshold ?? 3,
    is_active: true,
    updated_at: nowIso,
    cycle_id: meta.cycle_id,
  };
  const move: DemoStockMovement = {
    id: createDemoId('SMV'),
    variant_id: rec.id,
    product_id: rec.product_id,
    sku: rec.sku,
    order_id: null,
    movement_type: 'admin_adjustment',
    qty_delta: safeNew - before,
    stock_before: before,
    stock_after: safeNew,
    reason: sanitizeText(input.reason, 160) || 'Admin stock adjustment',
    actor_name: sanitizeText(input.actorName, 80) || 'Admin',
    created_at: nowIso,
    cycle_id: meta.cycle_id,
  };
  await runAtomicBatch([
    { storeName: DEMO_STORES.VARIANT_STOCK, records: [rec] },
    { storeName: DEMO_STORES.STOCK_MOVEMENTS, records: [move] },
  ]);
  publishDemoEvent('STOCK_CHANGED', meta.cycle_id, rec.id);
  return rec;
}

export async function upsertDemoFabricOverride(input: {
  fabricId: string;
  pricePerYardBdt?: number;
  nameBn?: string;
  updatedBy: string;
}): Promise<DemoFabricOverride> {
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const nowIso = new Date().toISOString();
  const existing = await adapter.get<DemoFabricOverride>(
    DEMO_STORES.FABRIC_OVERRIDES,
    input.fabricId,
  );
  const rec: DemoFabricOverride = {
    id: input.fabricId,
    fabric_id: input.fabricId,
    name_bn: input.nameBn !== undefined ? sanitizeText(input.nameBn, 140) : existing?.name_bn,
    price_per_yard_bdt:
      input.pricePerYardBdt !== undefined
        ? safeBdt(input.pricePerYardBdt)
        : existing?.price_per_yard_bdt,
    updated_at: nowIso,
    updated_by: sanitizeText(input.updatedBy, 80) || 'Admin',
    cycle_id: meta.cycle_id,
  };
  await adapter.put(DEMO_STORES.FABRIC_OVERRIDES, rec);
  publishDemoEvent('PRODUCT_UPDATED', meta.cycle_id, rec.fabric_id);
  return rec;
}

export async function saveDemoCustomerProfile(input: {
  customerId: string;
  displayName: string;
  preferredLocale: 'bn' | 'en';
  notes?: string;
}): Promise<DemoCustomerProfile> {
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const rec: DemoCustomerProfile = {
    id: `PROF-${input.customerId}`,
    customer_id: input.customerId,
    display_name: sanitizeText(input.displayName, 120),
    preferred_locale: input.preferredLocale,
    notes: sanitizeText(input.notes, 240),
    updated_at: new Date().toISOString(),
    cycle_id: meta.cycle_id,
  };
  await adapter.put(DEMO_STORES.PROFILES, rec);
  publishDemoEvent('PROFILE_UPDATED', meta.cycle_id, rec.customer_id);
  return rec;
}

export async function saveDemoAddress(input: {
  customerId: string;
  label: string;
  recipientName: string;
  phone: string;
  area: string;
  addressLine: string;
  isDefault?: boolean;
}): Promise<DemoCustomerAddress> {
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const nowIso = new Date().toISOString();
  const rec: DemoCustomerAddress = {
    id: createDemoId('ADDR'),
    customer_id: input.customerId,
    label: sanitizeText(input.label, 40) || 'Home',
    recipient_name: sanitizeText(input.recipientName, 120),
    phone: sanitizeText(input.phone, 32),
    area: sanitizeText(input.area, 120),
    address_line: sanitizeText(input.addressLine, 260),
    is_default: Boolean(input.isDefault),
    created_at: nowIso,
    updated_at: nowIso,
    cycle_id: meta.cycle_id,
  };
  await adapter.put(DEMO_STORES.ADDRESSES, rec);
  publishDemoEvent('PROFILE_UPDATED', meta.cycle_id, input.customerId);
  return rec;
}

export async function storeDemoMediaBlob(input: {
  entityType: 'product' | 'fabric';
  entityId: string;
  file: Blob;
}): Promise<DemoMediaBlob> {
  if (!isValidImageBlob(input.file)) {
    throw new Error('অবৈধ ছবি ফাইল (সর্বোচ্চ ২ MB, PNG/JPEG/WebP)।');
  }
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const rec: DemoMediaBlob = {
    id: createDemoId('MED'),
    entity_type: input.entityType,
    entity_id: input.entityId,
    mime_type: input.file.type,
    size_bytes: input.file.size,
    blob: input.file,
    created_at: new Date().toISOString(),
    cycle_id: meta.cycle_id,
  };
  await adapter.put(DEMO_STORES.MEDIA_BLOBS, rec);
  return rec;
}

export interface DemoDashboardSnapshot {
  meta: DemoCycleMeta;
  storageKind: string;
  estimatedBytes: number;
  summary: DemoFinancialSummary;
  customers: DemoCustomer[];
  employees: DemoEmployee[];
  orders: DemoOrder[];
  items: DemoOrderItem[];
  history: DemoOrderStatusEntry[];
  payments: DemoPaymentRecord[];
  invoices: DemoInvoice[];
  variantStock: DemoVariantStock[];
  fabricStock: DemoFabricStock[];
  stockMovements: DemoStockMovement[];
  fabricMovements: DemoFabricMovement[];
  assignments: DemoEmployeeAssignment[];
  quotations: DemoMeasurementQuotation[];
  notifications: DemoNotification[];
  activityLogs: DemoActivityLog[];
  productOverrides: DemoProductOverride[];
  customProducts: DemoCustomProduct[];
  fabricOverrides: DemoFabricOverride[];
  customFabrics: DemoCustomFabric[];
}

export async function getDemoDashboardSnapshot(options?: {
  dateFrom?: string;
  dateTo?: string;
}): Promise<DemoDashboardSnapshot> {
  const { meta } = await ensureDemoCycleReady();
  const adapter = getDemoAdapter();
  const cfg = getDemoDbConfig();

  const [
    customers,
    employees,
    orders,
    items,
    history,
    payments,
    invoices,
    variantStock,
    fabricStock,
    stockMovements,
    fabricMovements,
    assignments,
    quotations,
    notifications,
    activityLogs,
    productOverrides,
    customProducts,
    fabricOverrides,
    customFabrics,
    estimatedBytes,
  ] = await Promise.all([
    adapter.getAll<DemoCustomer>(DEMO_STORES.CUSTOMERS),
    adapter.getAll<DemoEmployee>(DEMO_STORES.EMPLOYEES),
    adapter.getAll<DemoOrder>(DEMO_STORES.ORDERS),
    adapter.getAll<DemoOrderItem>(DEMO_STORES.ORDER_ITEMS),
    adapter.getAll<DemoOrderStatusEntry>(DEMO_STORES.ORDER_STATUS_HISTORY),
    adapter.getAll<DemoPaymentRecord>(DEMO_STORES.PAYMENTS),
    adapter.getAll<DemoInvoice>(DEMO_STORES.INVOICES),
    adapter.getAll<DemoVariantStock>(DEMO_STORES.VARIANT_STOCK),
    adapter.getAll<DemoFabricStock>(DEMO_STORES.FABRIC_STOCK),
    adapter.getAll<DemoStockMovement>(DEMO_STORES.STOCK_MOVEMENTS),
    adapter.getAll<DemoFabricMovement>(DEMO_STORES.FABRIC_MOVEMENTS),
    adapter.getAll<DemoEmployeeAssignment>(DEMO_STORES.ASSIGNMENTS),
    adapter.getAll<DemoMeasurementQuotation>(DEMO_STORES.MEASUREMENT_QUOTATIONS),
    adapter.getAll<DemoNotification>(DEMO_STORES.NOTIFICATIONS),
    adapter.getAll<DemoActivityLog>(DEMO_STORES.ACTIVITY_LOGS),
    adapter.getAll<DemoProductOverride>(DEMO_STORES.PRODUCT_OVERRIDES),
    adapter.getAll<DemoCustomProduct>(DEMO_STORES.CUSTOM_PRODUCTS),
    adapter.getAll<DemoFabricOverride>(DEMO_STORES.FABRIC_OVERRIDES),
    adapter.getAll<DemoCustomFabric>(DEMO_STORES.CUSTOM_FABRICS),
    adapter.estimateUsageBytes(),
  ]);

  const sortedOrders = [...orders].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const sortedPayments = [...payments].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const sortedNotifs = [...notifications].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const sortedLogs = [...activityLogs].sort((a, b) => b.created_at.localeCompare(a.created_at));

  const summary = computeDemoFinancialSummary({
    orders: sortedOrders,
    items,
    payments: sortedPayments,
    variantStock,
    fabricStock,
    fabricMovements,
    employees,
    assignments,
    dateFrom: options?.dateFrom,
    dateTo: options?.dateTo,
    timezone: cfg.timezone,
  });

  return {
    meta,
    storageKind: adapter.storageKind,
    estimatedBytes,
    summary,
    customers,
    employees,
    orders: sortedOrders,
    items,
    history,
    payments: sortedPayments,
    invoices,
    variantStock,
    fabricStock,
    stockMovements: [...stockMovements].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    fabricMovements: [...fabricMovements].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    assignments: [...assignments].sort((a, b) => b.assigned_at.localeCompare(a.assigned_at)),
    quotations: [...quotations].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    notifications: sortedNotifs,
    activityLogs: sortedLogs,
    productOverrides,
    customProducts,
    fabricOverrides,
    customFabrics,
  };
}

export async function validateDemoIntegrity(): Promise<DemoValidationReport> {
  const snap = await getDemoDashboardSnapshot();
  const issues: string[] = [];

  const orderIds = new Set(snap.orders.map((o) => o.id));
  const customerIds = new Set(snap.customers.map((c) => c.id));

  for (const ord of snap.orders) {
    if (!customerIds.has(ord.customer_id)) {
      issues.push(`Orphan order ${ord.order_no}: missing customer ${ord.customer_id}`);
    }
    if (ord.total_bdt < 0 || ord.paid_bdt < 0 || ord.due_bdt < 0) {
      issues.push(`Negative monetary value on order ${ord.order_no}`);
    }
  }
  for (const item of snap.items) {
    if (!orderIds.has(item.order_id)) {
      issues.push(`Orphan order item ${item.id}: missing order ${item.order_id}`);
    }
  }
  for (const pay of snap.payments) {
    if (!orderIds.has(pay.order_id)) {
      issues.push(`Orphan payment ${pay.tx_ref}: missing order ${pay.order_id}`);
    }
  }
  for (const v of snap.variantStock) {
    if (v.stock_qty < 0) issues.push(`Negative stock on variant ${v.sku}`);
  }
  for (const f of snap.fabricStock) {
    if (f.stock_yards < 0) issues.push(`Negative yards on fabric variant ${f.id}`);
  }

  return {
    ok: issues.length === 0,
    checked_at: new Date().toISOString(),
    issues,
    counts: {
      customers: snap.customers.length,
      orders: snap.orders.length,
      order_items: snap.items.length,
      payments: snap.payments.length,
      invoices: snap.invoices.length,
      variant_stock: snap.variantStock.length,
      fabric_stock: snap.fabricStock.length,
      stock_movements: snap.stockMovements.length,
      fabric_movements: snap.fabricMovements.length,
      assignments: snap.assignments.length,
      quotations: snap.quotations.length,
      notifications: snap.notifications.length,
      product_overrides: snap.productOverrides.length,
      custom_products: snap.customProducts.length,
      fabric_overrides: snap.fabricOverrides.length,
      custom_fabrics: snap.customFabrics.length,
    },
  };
}

export async function exportSanitizedDemoReport(): Promise<string> {
  const snap = await getDemoDashboardSnapshot();
  const validation = await validateDemoIntegrity();
  const report = {
    notice: 'DEMO — NOT A REAL TRANSACTION. Browser-local temporary data only.',
    exported_at: new Date().toISOString(),
    cycle: {
      workspace_id: snap.meta.workspace_id,
      cycle_id: snap.meta.cycle_id,
      schema_version: snap.meta.schema_version,
      last_reset_at: snap.meta.last_reset_at,
      expires_at: snap.meta.expires_at,
      storage_kind: snap.storageKind,
    },
    validation,
    summary: snap.summary,
    orders: snap.orders.map((o) => ({
      order_no: o.order_no,
      order_type: o.order_type,
      status: o.status,
      payment_status: o.payment_status,
      payment_method: o.payment_method,
      total_bdt: o.total_bdt,
      paid_bdt: o.paid_bdt,
      due_bdt: o.due_bdt,
      assigned_employee_name: o.assigned_employee_name,
      created_at: o.created_at,
    })),
    payments: snap.payments.map((p) => ({
      tx_ref: p.tx_ref,
      order_no: p.order_no,
      provider: p.provider,
      amount_bdt: p.amount_bdt,
      status: p.status,
      is_simulated: true,
      created_at: p.created_at,
    })),
  };
  return JSON.stringify(report, null, 2);
}
