import assert from 'node:assert/strict';
import {
  adjustDemoVariantStock,
  approveDemoMeasurementQuotation,
  assignDemoEmployee,
  cancelDemoOrder,
  computeOrderGrandTotal,
  DEMO_STORES,
  DemoCycleExpiredError,
  ensureDemoCycleReady,
  executeDemoReset,
  getDemoDashboardSnapshot,
  getTabId,
  initDemoTabSync,
  MemoryDemoAdapter,
  placeDemoOrderFromConfirmation,
  recordSimulatedPaymentAttempt,
  setDemoAdapterForTests,
  setDemoClockForTests,
  setDemoResetIntervalForTests,
  subscribeDemoEvents,
  updateDemoProductionStage,
  validateDemoIntegrity,
} from '../lib/demo-db';
import type { DemoDomainEvent, DemoInvoice, DemoOrder } from '../lib/demo-db';

async function runPhase11bRegressionTests() {
  const adapter = new MemoryDemoAdapter();
  setDemoAdapterForTests(adapter);

  const baseTime = Date.parse('2026-12-30T08:00:00.000Z');
  let clockMs = baseTime;
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  setDemoClockForTests(() => clockMs);
  setDemoResetIntervalForTests(ONE_DAY_MS);

  const makePreload = () => ({
    variantStock: [
      {
        id: 'VAR-RM-1',
        variant_id: 'VAR-RM-1',
        product_id: 'PRD-RM-1',
        sku: 'BT-RM-001-M',
        color_id: 'ivory',
        size_id: 'M',
        price_bdt: 2500,
        stock_qty: 10,
        baseline_stock_qty: 10,
        reserved_qty: 0,
        low_stock_threshold: 3,
        is_active: true,
        updated_at: new Date(clockMs).toISOString(),
        cycle_id: 'seed',
      },
      {
        id: 'VAR-LAST-1',
        variant_id: 'VAR-LAST-1',
        product_id: 'PRD-LAST-1',
        sku: 'BT-RM-LAST-XL',
        color_id: 'navy',
        size_id: 'XL',
        price_bdt: 3200,
        stock_qty: 1,
        baseline_stock_qty: 1,
        reserved_qty: 0,
        low_stock_threshold: 2,
        is_active: true,
        updated_at: new Date(clockMs).toISOString(),
        cycle_id: 'seed',
      },
    ],
    fabricStock: [
      {
        id: 'FV-CT-1',
        fabric_variant_id: 'FV-CT-1',
        fabric_id: 'FAB-CT-1',
        color_name_bn: 'অফ-হোয়াইট',
        color_name_en: 'Off-White',
        hex: '#F4F1EA',
        stock_yards: 30,
        baseline_stock_yards: 30,
        reserved_yards: 0,
        low_stock_threshold_yards: 5,
        is_active: true,
        updated_at: new Date(clockMs).toISOString(),
        cycle_id: 'seed',
      },
    ],
  });

  const initialMeta = await executeDemoReset('initial', {
    preloadCatalog: makePreload(),
    skipBroadcast: true,
  });

  // ---------------------------------------------------------------------------
  // 1. END-TO-END READYMADE ORDER (exact before/after audit)
  // ---------------------------------------------------------------------------
  const beforeRm = await getDemoDashboardSnapshot();
  const rmBeforeStock = beforeRm.variantStock.find((v) => v.id === 'VAR-RM-1')!.stock_qty;
  assert.equal(rmBeforeStock, 10);
  assert.equal(beforeRm.summary.gross_sales_bdt, 0);
  assert.equal(beforeRm.summary.net_sales_bdt, 0);
  assert.equal(beforeRm.summary.simulated_collected_bdt, 0);

  const rmPricing = computeOrderGrandTotal({
    subtotalBdt: 2500 * 2,
    discountBdt: 200,
    deliveryChargeBdt: 100,
    taxBdt: 0,
  });
  assert.equal(rmPricing.total_bdt, 4900);

  const rmRes = await placeDemoOrderFromConfirmation({
    idempotency_key: '11b-rm-001',
    expected_cycle_id: initialMeta.cycle_id,
    order_no: 'BT-11B-RM-001',
    customer_name: 'সিন্থেটিক ক্রেতা এক',
    customer_phone: '01700001101',
    delivery_method: 'courier_narayanganj',
    delivery_address: 'মাদানী নগর, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ',
    discount_bdt: 200,
    delivery_charge_bdt: 100,
    tax_bdt: 0,
    payment_method: 'bkash',
    payment_status: 'SIMULATED_SUCCESS',
    payment_amount_bdt: 4900,
    items: [
      {
        item_type: 'readymade',
        product_id: 'PRD-RM-1',
        variant_id: 'VAR-RM-1',
        category_slug: 'panjabi',
        title_bn: 'আইভরি কটন পাঞ্জাবি',
        title_en: 'Ivory Cotton Panjabi',
        sku: 'BT-RM-001-M',
        color_label: 'Ivory',
        size_code: 'M',
        qty: 2,
        unit_price_bdt: 2500,
      },
    ],
  });

  const afterRm = await getDemoDashboardSnapshot();
  assert.equal(rmRes.order.total_bdt, 4900);
  assert.equal(rmRes.order.paid_bdt, 4900);
  assert.equal(rmRes.order.due_bdt, 0);
  assert.equal(rmRes.invoice.total_bdt, 4900);
  assert.equal(rmRes.invoice.payment_status, 'SIMULATED_SUCCESS');
  assert.equal(afterRm.variantStock.find((v) => v.id === 'VAR-RM-1')!.stock_qty, 8);
  assert.equal(afterRm.summary.gross_sales_bdt, 4900);
  assert.equal(afterRm.summary.net_sales_bdt, 4900);
  assert.equal(afterRm.summary.simulated_collected_bdt, 4900);
  assert.equal(afterRm.summary.active_orders, 1);
  assert.equal(afterRm.summary.total_discounts_bdt, 200);
  assert.equal(afterRm.summary.total_delivery_bdt, 100);
  assert.ok(afterRm.history.some((h) => h.order_id === rmRes.order.id && h.to_status === 'confirmed'));
  console.log('PASS 11B-01: Readymade order before/after reconciliation');

  // ---------------------------------------------------------------------------
  // 2. END-TO-END CUSTOM TAILORING (fabric deduction -> assign -> lifecycle -> delivery)
  // ---------------------------------------------------------------------------
  const beforeCt = await getDemoDashboardSnapshot();
  const fabricBefore = beforeCt.fabricStock.find((f) => f.id === 'FV-CT-1')!.stock_yards;
  assert.equal(fabricBefore, 30);

  // 2.75 yd * 1000 + 1200 tailoring + 350 design = 4300, discount 100, delivery 120 => 4320
  const ctUnitPrice = 2750 + 1200 + 350;
  const ctRes = await placeDemoOrderFromConfirmation({
    idempotency_key: '11b-ct-001',
    expected_cycle_id: initialMeta.cycle_id,
    order_no: 'BT-11B-CT-001',
    customer_name: 'সিন্থেটিক ক্রেতা দুই',
    customer_phone: '01700001102',
    delivery_method: 'courier_bd',
    delivery_address: 'ঢাকা',
    discount_bdt: 100,
    delivery_charge_bdt: 120,
    payment_method: 'sslcommerz',
    payment_status: 'SIMULATED_SUCCESS',
    payment_amount_bdt: ctUnitPrice - 100 + 120,
    items: [
      {
        item_type: 'custom_tailoring',
        fabric_id: 'FAB-CT-1',
        fabric_variant_id: 'FV-CT-1',
        garment_type_id: 'panjabi',
        title_bn: 'কাস্টম প্রিমিয়াম পাঞ্জাবি',
        title_en: 'Custom Premium Panjabi',
        qty: 1,
        unit_price_bdt: ctUnitPrice,
        fabric_cost_bdt: 2750,
        tailoring_charge_bdt: 1200,
        customization_charge_bdt: 350,
        required_yards: 2.75,
        snapshot_json: {
          country: 'BD',
          synthetic_measurements: { chest: 40, length: 42, shoulder: 18 },
        },
      },
    ],
  });
  assert.equal(ctRes.order.total_bdt, 4320);

  const emp = afterRm.employees[0];
  assert.ok(emp, 'Baseline employees must exist');
  const assign = await assignDemoEmployee({
    orderId: ctRes.order.id,
    employeeId: emp.id,
    assignedBy: 'Admin',
    notes: 'Priority custom tailoring',
    expectedCycleId: initialMeta.cycle_id,
  });
  assert.equal(assign.employee_id, emp.id);

  // Full production workflow
  await updateDemoProductionStage({
    orderId: ctRes.order.id,
    nextStatus: 'cutting',
    actorRole: 'employee',
    actorName: emp.name_bn,
    expectedCycleId: initialMeta.cycle_id,
  });
  await updateDemoProductionStage({
    orderId: ctRes.order.id,
    nextStatus: 'stitching',
    actorRole: 'employee',
    actorName: emp.name_bn,
    expectedCycleId: initialMeta.cycle_id,
  });
  await updateDemoProductionStage({
    orderId: ctRes.order.id,
    nextStatus: 'quality_check',
    actorRole: 'employee',
    actorName: emp.name_bn,
    expectedCycleId: initialMeta.cycle_id,
  });
  await updateDemoProductionStage({
    orderId: ctRes.order.id,
    nextStatus: 'ready',
    actorRole: 'admin',
    actorName: 'Admin',
    expectedCycleId: initialMeta.cycle_id,
  });
  await updateDemoProductionStage({
    orderId: ctRes.order.id,
    nextStatus: 'delivered',
    actorRole: 'admin',
    actorName: 'Admin',
    expectedCycleId: initialMeta.cycle_id,
  });

  const afterCt = await getDemoDashboardSnapshot();
  assert.equal(afterCt.fabricStock.find((f) => f.id === 'FV-CT-1')!.stock_yards, 27.25);
  assert.equal(afterCt.summary.fabric_consumed_yards, 2.75);
  assert.equal(afterCt.summary.delivered_orders, 1);
  assert.equal(
    afterCt.history.filter((h) => h.order_id === ctRes.order.id).length,
    6, // confirmed + cutting + stitching + quality_check + ready + delivered
  );
  assert.ok(
    afterCt.notifications.some(
      (n) =>
        n.audience === 'customer' &&
        n.related_order_id === ctRes.order.id &&
        n.title_en === 'Order Delivered',
    ),
    'Customer must receive Order Delivered notification',
  );
  assert.ok(
    afterCt.activityLogs.some((l) => l.entity_id === ctRes.order.id && l.event_type === 'ORDER_DELIVERED'),
    'Activity log must capture ORDER_DELIVERED',
  );
  console.log('PASS 11B-02: Custom tailoring full workflow + fabric consumption + notifications');

  // ---------------------------------------------------------------------------
  // 3. MEASUREMENT QUOTATION APPROVAL + INVOICE RECONCILIATION
  // ---------------------------------------------------------------------------
  const qRes = await placeDemoOrderFromConfirmation({
    idempotency_key: '11b-quote-001',
    order_no: 'BT-11B-QT-001',
    customer_name: 'কোটেশন ক্রেতা',
    customer_phone: '01700001103',
    delivery_method: 'pickup',
    payment_method: 'cash',
    payment_status: 'unpaid',
    measurement_pending: true,
    items: [
      {
        item_type: 'custom_tailoring',
        fabric_id: 'FAB-CT-1',
        fabric_variant_id: 'FV-CT-1',
        garment_type_id: 'suit',
        title_bn: 'টু-পিস স্যুট কোটেশন',
        title_en: 'Two-Piece Suit Quotation',
        qty: 1,
        unit_price_bdt: 8500,
        required_yards: 3.2,
      },
    ],
  });
  const qSnap = await getDemoDashboardSnapshot();
  const quote = qSnap.quotations.find((q) => q.order_id === qRes.order.id)!;
  assert.ok(quote);
  // Fabric must NOT be deducted while measurement is pending
  assert.equal(qSnap.fabricStock.find((f) => f.id === 'FV-CT-1')!.stock_yards, 27.25);

  await approveDemoMeasurementQuotation({
    quotationId: quote.id,
    approvedPriceBdt: 9200,
    reviewedBy: 'Admin',
    expectedCycleId: initialMeta.cycle_id,
  });

  const qAfterApprove = await getDemoDashboardSnapshot();
  const approvedOrd = qAfterApprove.orders.find((o) => o.id === qRes.order.id)!;
  const approvedInv = qAfterApprove.invoices.find((i) => i.order_id === qRes.order.id)!;
  assert.equal(approvedOrd.total_bdt, 9200);
  assert.equal(approvedOrd.due_bdt, 9200);
  assert.equal(approvedInv.total_bdt, 9200);
  assert.equal(approvedInv.due_bdt, 9200);
  // Failed payment attempt must NOT reduce due or count as collected
  await recordSimulatedPaymentAttempt({
    orderId: approvedOrd.id,
    provider: 'nagad',
    amountBdt: 9200,
    outcome: 'SIMULATED_FAILED',
    idempotencyKey: '11b-fail-pay-01',
    expectedCycleId: initialMeta.cycle_id,
  });
  const qAfterFail = await getDemoDashboardSnapshot();
  assert.equal(qAfterFail.summary.failed_payment_attempts, 1);
  assert.equal(qAfterFail.orders.find((o) => o.id === approvedOrd.id)!.due_bdt, 9200);
  // Succeed payment afterward
  await recordSimulatedPaymentAttempt({
    orderId: approvedOrd.id,
    provider: 'nagad',
    amountBdt: 9200,
    outcome: 'SIMULATED_SUCCESS',
    idempotencyKey: '11b-ok-pay-01',
    expectedCycleId: initialMeta.cycle_id,
  });
  const qAfterPaid = await getDemoDashboardSnapshot();
  assert.equal(qAfterPaid.orders.find((o) => o.id === approvedOrd.id)!.due_bdt, 0);
  assert.equal(qAfterPaid.invoices.find((i) => i.order_id === approvedOrd.id)!.payment_status, 'SIMULATED_SUCCESS');
  console.log('PASS 11B-03: Measurement quotation approval + invoice sync + payment retry');

  // ---------------------------------------------------------------------------
  // 4. DUPLICATE VARIANT LINES + EXACT NET REVERSAL + DEFECT #5 NET SALES FIX
  // ---------------------------------------------------------------------------
  const dupLineOrder = await placeDemoOrderFromConfirmation({
    idempotency_key: '11b-dup-line-001',
    order_no: 'BT-11B-DUP-001',
    customer_name: 'বাতিল ক্রেতা',
    customer_phone: '01700001104',
    delivery_method: 'pickup',
    payment_method: 'bank_transfer',
    payment_status: 'SIMULATED_SUCCESS',
    payment_amount_bdt: 7500,
    items: [
      {
        item_type: 'readymade',
        product_id: 'PRD-RM-1',
        variant_id: 'VAR-RM-1',
        title_bn: 'পাঞ্জাবি লাইন ১',
        title_en: 'Panjabi Line 1',
        sku: 'BT-RM-001-M',
        qty: 1,
        unit_price_bdt: 2500,
      },
      {
        item_type: 'readymade',
        product_id: 'PRD-RM-1',
        variant_id: 'VAR-RM-1',
        title_bn: 'পাঞ্জাবি লাইন ২',
        title_en: 'Panjabi Line 2',
        sku: 'BT-RM-001-M',
        qty: 2,
        unit_price_bdt: 2500,
      },
    ],
  });
  const beforeCancelSnap = await getDemoDashboardSnapshot();
  // VAR-RM-1 started at 8, deducted 1+2 = 3 -> 5
  assert.equal(beforeCancelSnap.variantStock.find((v) => v.id === 'VAR-RM-1')!.stock_qty, 5);
  const expectedActiveGrossBeforeCancel = 4900 + 4320 + 9200 + 7500;
  assert.equal(beforeCancelSnap.summary.gross_sales_bdt, expectedActiveGrossBeforeCancel);

  await cancelDemoOrder({
    orderId: dupLineOrder.order.id,
    actorRole: 'admin',
    actorName: 'Admin',
    reason: 'Duplicate line cancellation audit',
    expectedCycleId: initialMeta.cycle_id,
  });

  // Duplicate cancel must be rejected
  await assert.rejects(
    () =>
      cancelDemoOrder({
        orderId: dupLineOrder.order.id,
        actorRole: 'admin',
        actorName: 'Admin',
      }),
    /বাতিল করা যাবে না/,
  );

  const afterCancelSnap = await getDemoDashboardSnapshot();
  // MUST restore exact 3 units -> back to 8 (not 1, not 2, not 6!)
  assert.equal(afterCancelSnap.variantStock.find((v) => v.id === 'VAR-RM-1')!.stock_qty, 8);
  const expectedActiveAfterCancel = 4900 + 4320 + 9200; // 18420
  assert.equal(afterCancelSnap.summary.gross_sales_bdt, expectedActiveAfterCancel);
  // CRITICAL Defect #5 regression check: cancelled order's 7500 refund MUST NOT reduce active net_sales_bdt!
  assert.equal(
    afterCancelSnap.summary.net_sales_bdt,
    expectedActiveAfterCancel,
    'net_sales_bdt must equal active orders minus active refunds only',
  );
  assert.equal(afterCancelSnap.summary.refunds_total_bdt, 7500);
  assert.equal(afterCancelSnap.summary.simulated_collected_bdt, expectedActiveAfterCancel);

  const cancelledInv = afterCancelSnap.invoices.find((i) => i.order_id === dupLineOrder.order.id)!;
  assert.equal(cancelledInv.payment_status, 'refunded');
  assert.equal(cancelledInv.due_bdt, 0);
  assert.ok(
    afterCancelSnap.notifications.some(
      (n) =>
        n.audience === 'customer' &&
        n.related_order_id === dupLineOrder.order.id &&
        n.title_en === 'Order Cancelled',
    ),
  );
  console.log('PASS 11B-04: Duplicate line exact reversal + Defect #5 net_sales_bdt fix + invoice sync');

  // ---------------------------------------------------------------------------
  // 5. CONCURRENT LAST-ITEM PURCHASE (Promise.all lock prevents double-sell)
  // ---------------------------------------------------------------------------
  const [r1, r2] = await Promise.allSettled([
    placeDemoOrderFromConfirmation({
      idempotency_key: '11b-race-1',
      order_no: 'BT-11B-RACE-1',
      customer_name: 'রেস ক্রেতা ১',
      customer_phone: '01700001201',
      delivery_method: 'pickup',
      payment_method: 'bkash',
      payment_status: 'SIMULATED_SUCCESS',
      payment_amount_bdt: 3200,
      items: [
        {
          item_type: 'readymade',
          product_id: 'PRD-LAST-1',
          variant_id: 'VAR-LAST-1',
          title_bn: 'লাস্ট আইটেম',
          title_en: 'Last Item',
          sku: 'BT-RM-LAST-XL',
          qty: 1,
          unit_price_bdt: 3200,
        },
      ],
    }),
    placeDemoOrderFromConfirmation({
      idempotency_key: '11b-race-2',
      order_no: 'BT-11B-RACE-2',
      customer_name: 'রেস ক্রেতা ২',
      customer_phone: '01700001202',
      delivery_method: 'pickup',
      payment_method: 'nagad',
      payment_status: 'SIMULATED_SUCCESS',
      payment_amount_bdt: 3200,
      items: [
        {
          item_type: 'readymade',
          product_id: 'PRD-LAST-1',
          variant_id: 'VAR-LAST-1',
          title_bn: 'লাস্ট আইটেম',
          title_en: 'Last Item',
          sku: 'BT-RM-LAST-XL',
          qty: 1,
          unit_price_bdt: 3200,
        },
      ],
    }),
  ]);
  const fulfilled = [r1, r2].filter((r) => r.status === 'fulfilled');
  const rejected = [r1, r2].filter((r) => r.status === 'rejected');
  assert.equal(fulfilled.length, 1, 'Exactly one concurrent last-item purchase must succeed');
  assert.equal(rejected.length, 1, 'Exactly one concurrent last-item purchase must fail');
  assert.match(String((rejected[0] as PromiseRejectedResult).reason), /পর্যাপ্ত স্টক নেই/);

  const afterRace = await getDemoDashboardSnapshot();
  assert.equal(afterRace.variantStock.find((v) => v.id === 'VAR-LAST-1')!.stock_qty, 0);
  const lastMoves = afterRace.stockMovements.filter(
    (m) => m.variant_id === 'VAR-LAST-1' && m.movement_type === 'sale_deduction',
  );
  assert.equal(lastMoves.length, 1, 'Only one sale_deduction must be recorded for last item');

  // Verify healthy integrity check before injecting synthetic faults
  const cleanIntegrity = await validateDemoIntegrity();
  assert.equal(cleanIntegrity.ok, true, `Expected clean integrity, got: ${cleanIntegrity.issues.join('; ')}`);
  console.log('PASS 11B-05: Concurrent last-item mutex prevents double-sell + clean integrity');

  // ---------------------------------------------------------------------------
  // 6. DEEP INTEGRITY DETECTOR (synthetic corruption / orphan / mismatch checks)
  // ---------------------------------------------------------------------------
  const corruptedOrd: DemoOrder = {
    ...rmRes.order,
    id: 'ORD-CORRUPT-1',
    order_no: rmRes.order.order_no, // duplicate order_no!
    customer_id: 'MISSING-CUS', // orphan customer!
    total_bdt: 99999, // formula mismatch!
    cycle_id: 'CYC-STALE-OLD', // cross-cycle contamination!
  };
  const corruptedInv: DemoInvoice = {
    ...rmRes.invoice,
    id: 'INV-CORRUPT-1',
    order_id: 'MISSING-ORD', // orphan invoice!
    cycle_id: 'CYC-STALE-OLD',
  };
  await adapter.put(DEMO_STORES.ORDERS, corruptedOrd);
  await adapter.put(DEMO_STORES.INVOICES, corruptedInv);

  const corruptReport = await validateDemoIntegrity();
  assert.equal(corruptReport.ok, false);
  assert.ok(corruptReport.issues.some((i) => i.includes('Orphan order')));
  assert.ok(corruptReport.issues.some((i) => i.includes('Duplicate order_no')));
  assert.ok(corruptReport.issues.some((i) => i.includes('Order total mismatch')));
  assert.ok(corruptReport.issues.some((i) => i.includes('Cross-cycle order')));
  assert.ok(corruptReport.issues.some((i) => i.includes('Orphan invoice')));
  console.log(`PASS 11B-06: validateDemoIntegrity detected ${corruptReport.issues.length} synthetic faults`);

  // ---------------------------------------------------------------------------
  // 7. EXACT 24H BOUNDARY & EXPIRED-CYCLE TRANSACTION GUARD
  // ---------------------------------------------------------------------------
  const oldCycleId = initialMeta.cycle_id;
  // 1 ms before expiry => NO reset
  clockMs = initialMeta.expires_at_ms - 1;
  const beforeBoundary = await ensureDemoCycleReady();
  assert.equal(beforeBoundary.wasReset, false);
  assert.equal(beforeBoundary.meta.cycle_id, oldCycleId);

  // Exact expiry boundary => AUTOMATIC reset
  clockMs = initialMeta.expires_at_ms;
  const atBoundary = await ensureDemoCycleReady({ preloadCatalog: makePreload() });
  assert.equal(atBoundary.wasReset, true);
  assert.equal(atBoundary.reason, 'expired_24h');
  assert.notEqual(atBoundary.meta.cycle_id, oldCycleId);

  // Transactions carrying expired cycle_id MUST fail with DemoCycleExpiredError
  await assert.rejects(
    () =>
      placeDemoOrderFromConfirmation({
        idempotency_key: '11b-stale-tx',
        expected_cycle_id: oldCycleId,
        customer_name: 'স্টেল ক্রেতা',
        customer_phone: '01700001999',
        delivery_method: 'pickup',
        payment_method: 'bkash',
        payment_status: 'SIMULATED_SUCCESS',
        payment_amount_bdt: 2500,
        items: [
          {
            item_type: 'readymade',
            product_id: 'PRD-RM-1',
            variant_id: 'VAR-RM-1',
            title_bn: 'পাঞ্জাবি',
            title_en: 'Panjabi',
            qty: 1,
            unit_price_bdt: 2500,
          },
        ],
      }),
    (err: unknown) => err instanceof DemoCycleExpiredError && err.code === 'DEMO_CYCLE_EXPIRED',
  );
  await assert.rejects(
    () =>
      adjustDemoVariantStock({
        variantId: 'VAR-RM-1',
        productId: 'PRD-RM-1',
        sku: 'BT-RM-001-M',
        newQty: 99,
        actorName: 'Admin',
        expectedCycleId: oldCycleId,
      }),
    (err: unknown) => err instanceof DemoCycleExpiredError,
  );
  const freshSnap = await getDemoDashboardSnapshot();
  assert.equal(freshSnap.orders.length, 0, 'Stale transaction must not pollute new cycle');
  assert.equal(freshSnap.variantStock.find((v) => v.id === 'VAR-RM-1')!.stock_qty, 10);
  console.log('PASS 11B-07: Exact 24h boundary reset + stale expected_cycle_id rejection');

  // ---------------------------------------------------------------------------
  // 8. BROADCASTCHANNEL ORIGIN FILTERING (mocked browser globals)
  // ---------------------------------------------------------------------------
  const listeners: Array<(e: { data: DemoDomainEvent }) => void> = [];
  const origWindow = (globalThis as Record<string, unknown>).window;
  const origBC = (globalThis as Record<string, unknown>).BroadcastChannel;
  const received: DemoDomainEvent[] = [];

  class MockBroadcastChannel {
    onmessage: ((e: { data: DemoDomainEvent }) => void) | null = null;
    constructor() {
      listeners.push((e) => this.onmessage?.(e));
    }
    postMessage() {}
    close() {}
  }

  (globalThis as Record<string, unknown>).window = {
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  (globalThis as Record<string, unknown>).BroadcastChannel = MockBroadcastChannel;
  const unsub = subscribeDemoEvents((ev) => received.push(ev));
  const cleanupSync = initDemoTabSync();

  const selfEv: DemoDomainEvent = {
    type: 'ORDER_CREATED',
    cycleId: freshSnap.meta.cycle_id,
    originTabId: getTabId(),
    nonce: 'nonce-self-11b',
    timestamp: new Date(clockMs).toISOString(),
  };
  const remoteEv: DemoDomainEvent = {
    type: 'ORDER_CREATED',
    cycleId: freshSnap.meta.cycle_id,
    originTabId: 'REMOTE-TAB-XYZ',
    nonce: 'nonce-remote-11b',
    timestamp: new Date(clockMs).toISOString(),
  };
  listeners.forEach((fn) => fn({ data: selfEv }));
  listeners.forEach((fn) => fn({ data: remoteEv }));
  listeners.forEach((fn) => fn({ data: remoteEv })); // duplicate nonce!

  cleanupSync();
  unsub();
  (globalThis as Record<string, unknown>).window = origWindow;
  (globalThis as Record<string, unknown>).BroadcastChannel = origBC;

  assert.equal(received.length, 1, 'Self-echo and duplicate nonces must be dropped; remote delivered once');
  assert.equal(received[0].nonce, 'nonce-remote-11b');
  console.log('PASS 11B-08: BroadcastChannel origin filter & nonce deduplication');

  setDemoClockForTests(null);
  setDemoResetIntervalForTests(null);
  console.log('ALL PHASE 11B REGRESSION TESTS PASSED (8/8).');
}

runPhase11bRegressionTests().catch((err) => {
  console.error('PHASE 11B REGRESSION TEST FAILED:', err);
  process.exit(1);
});
