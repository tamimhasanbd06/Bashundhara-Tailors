import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  approveDemoMeasurementQuotation,
  cancelDemoOrder,
  computeDemoFinancialSummary,
  DEMO_STORES,
  executeDemoReset,
  getDemoDashboardSnapshot,
  MemoryDemoAdapter,
  placeDemoOrderFromConfirmation,
  recordSimulatedPaymentAttempt,
  setDemoAdapterForTests,
  setDemoClockForTests,
  setDemoResetIntervalForTests,
  updateDemoProductionStage,
  validateDemoIntegrity,
  type DemoOrder,
} from '../lib/demo-db';
import { filterOrdersByRange } from '../components/demo/DashboardAnalyticsCharts';
import {
  calculateCommerceTotals,
  resolveAndPriceCustomConfig,
} from '../server/commerceCalculations';
import {
  buildCtConsumptionRulesSeed,
  buildCtCountriesSeed,
  buildCtDesignCompatRulesSeed,
  buildCtDesignOptionsAndValuesSeed,
  buildCtFabricGarmentCompatSeed,
  buildCtFabricsSeed,
  buildCtFabricVariantsSeed,
  buildCtGarmentTypesSeed,
  buildCtMeasurementTemplatesSeed,
  buildCtSettingsSeed,
  buildCtTailoringChargesSeed,
} from '../server/commerceSeed';

async function runPhase15cTests() {
  const ROOT = process.cwd();

  // 1. Date range filter rejects unparseable timestamps when scoped to 7d/30d
  const now = new Date('2027-01-02T00:00:00.000Z');
  const makeOrd = (id: string, created_at: string): DemoOrder => ({
    id,
    order_no: `BT-${id}`,
    idempotency_key: `idem-${id}`,
    customer_id: 'C1',
    customer_name: 'Test',
    customer_phone: '01700000000',
    customer_email: '',
    order_type: 'READYMADE',
    status: 'confirmed',
    payment_status: 'SIMULATED_SUCCESS',
    payment_method: 'bkash',
    payment_ref: null,
    measurement_pending: false,
    delivery_method: 'pickup',
    delivery_address: '',
    discount_code: null,
    subtotal_bdt: 1000,
    discount_bdt: 0,
    tax_bdt: 0,
    delivery_charge_bdt: 0,
    total_bdt: 1000,
    paid_bdt: 1000,
    refunded_bdt: 0,
    due_bdt: 0,
    assigned_employee_id: null,
    assigned_employee_name: null,
    notes: '',
    is_demo: true,
    source: 'demo_created',
    workspace_id: 'ws-1',
    cycle_id: 'cyc-1',
    created_at,
    updated_at: created_at,
  });
  const sampleOrders = [
    makeOrd('recent', '2027-01-01T12:00:00.000Z'),
    makeOrd('old', '2026-11-01T12:00:00.000Z'),
    makeOrd('corrupt', 'not-a-valid-date'),
  ];
  assert.deepEqual(
    filterOrdersByRange(sampleOrders, '7d', now).map((o) => o.id),
    ['recent'],
    '7d filter must include recent orders and exclude old or corrupt timestamps',
  );
  assert.equal(filterOrdersByRange(sampleOrders, 'all', now).length, 3);

  // 2. Demo DB: Showroom measurement approval gate + delayed payment fabric deduction + idempotency
  const adapter = new MemoryDemoAdapter();
  setDemoAdapterForTests(adapter);
  const baseTime = Date.parse('2027-01-01T10:00:00.000Z');
  setDemoClockForTests(() => baseTime);
  setDemoResetIntervalForTests(24 * 60 * 60 * 1000);

  await executeDemoReset('initial', {
    preloadCatalog: {
      variantStock: [
        {
          id: 'VAR-15C',
          variant_id: 'VAR-15C',
          product_id: 'PRD-15C',
          sku: 'BT-15C-L',
          color_id: 'forest',
          size_id: 'L',
          price_bdt: 3000,
          stock_qty: 5,
          baseline_stock_qty: 5,
          reserved_qty: 0,
          low_stock_threshold: 2,
          is_active: true,
          updated_at: new Date(baseTime).toISOString(),
          cycle_id: 'seed',
        },
      ],
      fabricStock: [
        {
          id: 'FV-15C',
          fabric_variant_id: 'FV-15C',
          fabric_id: 'FAB-15C',
          color_name_bn: 'ফরেস্ট গ্রিন',
          color_name_en: 'Forest Green',
          hex: '#0f3d2e',
          stock_yards: 20,
          baseline_stock_yards: 20,
          reserved_yards: 0,
          low_stock_threshold_yards: 5,
          is_active: true,
          updated_at: new Date(baseTime).toISOString(),
          cycle_id: 'seed',
        },
      ],
    },
    skipBroadcast: true,
  });

  const showroomOrder = await placeDemoOrderFromConfirmation({
    idempotency_key: 'idem-15c-showroom',
    order_no: 'BT-15C-001',
    customer_id: 'CUST-15C',
    customer_name: 'তানভীর আহমেদ',
    customer_phone: '01755000111',
    delivery_method: 'pickup',
    payment_method: 'bkash',
    payment_status: 'unpaid',
    measurement_pending: true,
    items: [
      {
        item_type: 'custom_tailoring',
        fabric_id: 'FAB-15C',
        fabric_variant_id: 'FV-15C',
        garment_type_id: 'CTG-PANJABI',
        title_bn: 'কাস্টম পাঞ্জাবি',
        title_en: 'Custom Panjabi',
        qty: 1,
        unit_price_bdt: 4800,
        fabric_cost_bdt: 3000,
        tailoring_charge_bdt: 1500,
        customization_charge_bdt: 300,
        required_yards: 3.5,
      },
    ],
  });
  assert.equal(showroomOrder.order.status, 'measurement_pending');
  assert.equal(showroomOrder.order.measurement_pending, true);
  // Fabric must NOT be consumed before approval & payment
  let snap = await getDemoDashboardSnapshot();
  assert.equal(snap.fabricStock.find((f) => f.id === 'FV-15C')?.stock_yards, 20);
  assert.equal(snap.summary.pending_measurements, 1);

  // Direct jump to confirmed OR cutting while measurement_pending MUST fail
  await assert.rejects(
    () =>
      updateDemoProductionStage({
        orderId: showroomOrder.order.id,
        nextStatus: 'confirmed',
        actorRole: 'admin',
        actorName: 'Admin',
      }),
    /মাপ অনুমোদন/,
  );
  await assert.rejects(
    () =>
      updateDemoProductionStage({
        orderId: showroomOrder.order.id,
        nextStatus: 'cutting',
        actorRole: 'employee',
        actorName: 'Master Tailor',
      }),
    /মাপ অনুমোদন/,
  );

  // Approve showroom measurement quotation -> moves to pending_payment
  const quoteId = snap.quotations.find((q) => q.order_id === showroomOrder.order.id)!.id;
  await approveDemoMeasurementQuotation({
    quotationId: quoteId,
    approvedPriceBdt: 4900,
    reviewedBy: 'Admin',
  });
  snap = await getDemoDashboardSnapshot();
  assert.equal(snap.orders.find((o) => o.id === showroomOrder.order.id)?.status, 'pending_payment');
  assert.equal(snap.summary.pending_measurements, 0);
  // Still unpaid -> fabric remains untouched until payment completes
  assert.equal(snap.fabricStock.find((f) => f.id === 'FV-15C')?.stock_yards, 20);

  // Delayed SIMULATED_SUCCESS payment -> confirms order AND deducts exact 3.5 yd fabric
  await recordSimulatedPaymentAttempt({
    orderId: showroomOrder.order.id,
    provider: 'bkash',
    amountBdt: 4900,
    outcome: 'SIMULATED_SUCCESS',
    idempotencyKey: 'pay-15c-ok',
  });
  snap = await getDemoDashboardSnapshot();
  assert.equal(snap.orders.find((o) => o.id === showroomOrder.order.id)?.status, 'confirmed');
  assert.equal(snap.fabricStock.find((f) => f.id === 'FV-15C')?.stock_yards, 16.5);
  assert.equal(snap.summary.fabric_consumed_yards, 3.5);
  assert.equal(snap.summary.simulated_collected_bdt, 4900);
  assert.equal(snap.items.find((i) => i.order_id === showroomOrder.order.id)?.fabric_consumed, true);

  // Repeated payment attempt with new key MUST fail and MUST NOT double-deduct fabric
  await assert.rejects(
    () =>
      recordSimulatedPaymentAttempt({
        orderId: showroomOrder.order.id,
        provider: 'bkash',
        amountBdt: 4900,
        outcome: 'SIMULATED_SUCCESS',
        idempotencyKey: 'pay-15c-dup',
      }),
    /ইতিমধ্যে সম্পন্ন/,
  );
  snap = await getDemoDashboardSnapshot();
  assert.equal(snap.fabricStock.find((f) => f.id === 'FV-15C')?.stock_yards, 16.5);

  // Now cutting stage succeeds cleanly
  const moved = await updateDemoProductionStage({
    orderId: showroomOrder.order.id,
    nextStatus: 'cutting',
    actorRole: 'employee',
    actorName: 'Master Tailor',
  });
  assert.equal(moved.status, 'cutting');

  // Verify cancelled order excluded from gross sales & revenue, readymade stock reversed once
  const rmOrd = await placeDemoOrderFromConfirmation({
    idempotency_key: 'idem-15c-rm',
    order_no: 'BT-15C-002',
    customer_id: 'CUST-15C',
    customer_name: 'তানভীর আহমেদ',
    customer_phone: '01755000111',
    delivery_method: 'courier_narayanganj',
    delivery_charge_bdt: 80,
    payment_method: 'nagad',
    payment_status: 'SIMULATED_SUCCESS',
    payment_amount_bdt: 6080,
    items: [
      {
        item_type: 'readymade',
        product_id: 'PRD-15C',
        variant_id: 'VAR-15C',
        title_bn: 'পাঞ্জাবি',
        title_en: 'Panjabi',
        qty: 2,
        unit_price_bdt: 3000,
      },
    ],
  });
  await cancelDemoOrder({
    orderId: rmOrd.order.id,
    actorRole: 'admin',
    actorName: 'Admin',
  });
  snap = await getDemoDashboardSnapshot();
  const recomputed = computeDemoFinancialSummary({
    orders: snap.orders,
    items: snap.items,
    payments: snap.payments,
    variantStock: snap.variantStock,
    fabricStock: snap.fabricStock,
    fabricMovements: snap.fabricMovements,
    employees: snap.employees,
    assignments: snap.assignments,
  });
  assert.equal(recomputed.gross_sales_bdt, 4900, 'Cancelled order must not inflate gross sales');
  assert.equal(recomputed.cancelled_orders, 1);
  assert.equal(snap.variantStock.find((v) => v.id === 'VAR-15C')?.stock_qty, 5);
  assert.equal((await validateDemoIntegrity()).ok, true);
  assert.ok(DEMO_STORES.ORDERS);

  setDemoClockForTests(null);
  setDemoResetIntervalForTests(null);
  setDemoAdapterForTests(null);

  // 3. Server custom tailoring calculation parity across all 3 measurement modes + coupons + delivery
  const { options, values } = buildCtDesignOptionsAndValuesSeed();
  const ctx = {
    countries: buildCtCountriesSeed(),
    fabrics: buildCtFabricsSeed(),
    fabricVariants: buildCtFabricVariantsSeed(),
    garments: buildCtGarmentTypesSeed(),
    compat: buildCtFabricGarmentCompatSeed(),
    options,
    values,
    compatRules: buildCtDesignCompatRulesSeed(),
    settings: buildCtSettingsSeed(),
    templates: buildCtMeasurementTemplatesSeed(),
    rules: buildCtConsumptionRulesSeed(),
    charges: buildCtTailoringChargesSeed(),
  };
  const fabric = ctx.fabrics[0];
  const fVar = ctx.fabricVariants.find((v) => v.fabric_id === fabric.id)!;
  const compatGId = ctx.compat.find((c) => c.fabric_id === fabric.id)!.garment_type_id;
  const tpl = ctx.templates.find((t) => t.garment_type_id === compatGId)!;
  const validM = Object.fromEntries(tpl.fields.map((f) => [f.key, f.default_in]));

  const qNew = resolveAndPriceCustomConfig(
    {
      country_id: fabric.country_id,
      fabric_id: fabric.id,
      fabric_variant_id: fVar.id,
      garment_type_id: compatGId,
      option_selections: {},
      measurement_method: 'new',
      measurement_unit: 'in',
      measurements_in: validM,
    },
    ctx,
  );
  assert.equal(qNew.ok, true);

  const qProfile = resolveAndPriceCustomConfig(
    {
      country_id: fabric.country_id,
      fabric_id: fabric.id,
      fabric_variant_id: fVar.id,
      garment_type_id: compatGId,
      option_selections: {},
      measurement_method: 'profile',
      measurement_unit: 'in',
      measurements_in: validM,
      measurement_profile_id: 'MP-TEST-01',
    },
    ctx,
  );
  assert.equal(qProfile.ok, true);
  if (qNew.ok && qProfile.ok) {
    assert.equal(qProfile.unit_price_bdt, qNew.unit_price_bdt);
    assert.equal(qProfile.snapshot.measurement_method, 'profile');
  }

  const qShowroom = resolveAndPriceCustomConfig(
    {
      country_id: fabric.country_id,
      fabric_id: fabric.id,
      fabric_variant_id: fVar.id,
      garment_type_id: compatGId,
      option_selections: {},
      measurement_method: 'showroom',
      measurement_unit: 'in',
      measurements_in: {},
    },
    ctx,
  );
  assert.equal(qShowroom.ok, true);
  if (qShowroom.ok) {
    assert.equal(qShowroom.snapshot.price_is_estimate, true);
    assert.equal(qShowroom.snapshot.measurement_status, 'pending_showroom');
  }

  // Invalid measurements MUST be rejected
  const badM = { ...validM, [tpl.fields[0].key]: 999 };
  const qBad = resolveAndPriceCustomConfig(
    {
      country_id: fabric.country_id,
      fabric_id: fabric.id,
      fabric_variant_id: fVar.id,
      garment_type_id: compatGId,
      option_selections: {},
      measurement_method: 'new',
      measurement_unit: 'in',
      measurements_in: badM,
    },
    ctx,
  );
  assert.equal(qBad.ok, false);

  // Coupons & delivery fee thresholds
  const invCoupon = calculateCommerceTotals({
    subtotalBdt: 5000,
    deliveryMethod: 'courier_narayanganj',
    discountCode: 'FAKE99',
  });
  assert.equal(invCoupon.discount_bdt, 0);
  assert.equal(invCoupon.discount_code, undefined);
  assert.equal(invCoupon.delivery_fee_bdt, 80);
  assert.equal(invCoupon.total_bdt, 5080);

  const validCoupon = calculateCommerceTotals({
    subtotalBdt: 8000,
    deliveryMethod: 'courier_bd',
    discountCode: 'EID10',
  });
  assert.equal(validCoupon.discount_bdt, 800);
  assert.equal(validCoupon.discount_code, 'EID10');
  assert.equal(validCoupon.delivery_fee_bdt, 140);
  assert.equal(validCoupon.total_bdt, 7340);

  const freeShip = calculateCommerceTotals({
    subtotalBdt: 12000,
    deliveryMethod: 'courier_bd',
  });
  assert.equal(freeShip.delivery_fee_bdt, 0);

  // 4. Static regression guards for Phase 15C fixes
  const chartsSrc = fs.readFileSync(path.join(ROOT, 'src/components/demo/DashboardAnalyticsCharts.tsx'), 'utf8');
  assert.ok(!chartsSrc.includes('matched.length > 0 ? matched : snapshot.orders'), 'Must not leak other customers orders');
  assert.ok(chartsSrc.includes('nonCancelledOrderIds'), 'Desk garment mix must exclude cancelled orders');
  assert.ok(chartsSrc.includes('activeOrDone.length > 0'), 'Employee completion rate must exclude cancelled orders');

  const payRouteSrc = fs.readFileSync(path.join(ROOT, 'src/app/api/commerce/payments/route.ts'), 'utf8');
  assert.ok(payRouteSrc.includes('qtyByVariant'), 'Payments route must aggregate duplicate variant lines');
  assert.ok(payRouteSrc.includes('Insufficient fabric stock'), 'Payments route must verify fabric stock');

  const checkoutSrc = fs.readFileSync(path.join(ROOT, 'src/components/commerce/CommerceCheckoutSection.tsx'), 'utf8');
  assert.ok(checkoutSrc.includes('submitInFlightRef'), 'Checkout must guard against rapid double-click submission');
  assert.ok(checkoutSrc.includes('paymentInFlightRef'), 'Checkout must guard against rapid payment double-clicks');
  assert.ok(checkoutSrc.includes('bt-coupon-error'), 'Checkout must render inline invalid coupon feedback');
  assert.ok(checkoutSrc.includes('customer_id: session.customerId'), 'Checkout must link logged-in customer_id to IndexedDB');

  console.log('PASS phase15cVerification.test.ts (Phase 15C E2E, gating, accuracy, edge-case guards)');
}

runPhase15cTests().catch((err) => {
  console.error('phase15cVerification.test.ts FAILED:', err);
  process.exit(1);
});
