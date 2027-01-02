import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  addDemoCustomProduct,
  adjustDemoVariantStock,
  assertNoSensitiveFields,
  assignDemoEmployee,
  cancelDemoOrder,
  computeOrderGrandTotal,
  DEMO_STORES,
  ensureDemoCycleReady,
  executeDemoReset,
  exportSanitizedDemoReport,
  getDemoDashboardSnapshot,
  isAllowedStatusTransition,
  MemoryDemoAdapter,
  placeDemoOrderFromConfirmation,
  recordSimulatedPaymentAttempt,
  RESETTABLE_STORES,
  setDemoAdapterForTests,
  setDemoClockForTests,
  setDemoResetIntervalForTests,
  subscribeDemoEvents,
  updateDemoProductionStage,
  upsertDemoProductOverride,
  validateDemoIntegrity,
} from '../lib/demo-db';
import type { DemoDomainEvent } from '../lib/demo-db';

async function runTests() {
  const adapter = new MemoryDemoAdapter();
  setDemoAdapterForTests(adapter);

  const baseTime = Date.parse('2026-12-30T10:00:00.000Z');
  let clockMs = baseTime;
  setDemoClockForTests(() => clockMs);
  setDemoResetIntervalForTests(24 * 60 * 60 * 1000); // 24 hours

  const preloadCatalog = {
    variantStock: [
      {
        id: 'VAR-001',
        variant_id: 'VAR-001',
        product_id: 'PRD-001',
        sku: 'BT-PNJ-001-L',
        color_id: 'ivory',
        size_id: 'L',
        price_bdt: 2800,
        stock_qty: 10,
        baseline_stock_qty: 10,
        reserved_qty: 0,
        low_stock_threshold: 3,
        is_active: true,
        updated_at: new Date(baseTime).toISOString(),
        cycle_id: 'seed',
      },
    ],
    fabricStock: [
      {
        id: 'FV-001',
        fabric_variant_id: 'FV-001',
        fabric_id: 'FAB-001',
        color_name_bn: 'সাদা',
        color_name_en: 'White',
        hex: '#FFFFFF',
        stock_yards: 40,
        baseline_stock_yards: 40,
        reserved_yards: 0,
        low_stock_threshold_yards: 5,
        is_active: true,
        updated_at: new Date(baseTime).toISOString(),
        cycle_id: 'seed',
      },
    ],
  };

  await executeDemoReset('initial', { preloadCatalog, skipBroadcast: true });

  // TEST 01 — Readymade order + payment + stock deduction + invoice + accounting
  const order1Res = await placeDemoOrderFromConfirmation({
    idempotency_key: 'idem-test-01',
    order_no: 'BT-DEMO-9001',
    customer_name: 'রহিম উদ্দিন',
    customer_phone: '01711000111',
    delivery_method: 'courier_narayanganj',
    delivery_address: 'মাদানী নগর, নারায়ণগঞ্জ',
    discount_bdt: 100,
    delivery_charge_bdt: 80,
    tax_bdt: 0,
    payment_method: 'bkash',
    payment_status: 'SIMULATED_SUCCESS',
    payment_amount_bdt: 5580,
    items: [
      {
        item_type: 'readymade',
        product_id: 'PRD-001',
        variant_id: 'VAR-001',
        category_slug: 'panjabi',
        title_bn: 'প্রিমিয়াম পাঞ্জাবি',
        title_en: 'Premium Panjabi',
        sku: 'BT-PNJ-001-L',
        qty: 2,
        unit_price_bdt: 2800,
      },
    ],
  });
  assert.equal(order1Res.duplicate, false);
  assert.equal(
    order1Res.order.total_bdt,
    computeOrderGrandTotal({ subtotalBdt: 5600, discountBdt: 100, deliveryChargeBdt: 80, taxBdt: 0 }).total_bdt,
  );
  assert.equal(order1Res.order.paid_bdt, 5580);
  assert.equal(order1Res.order.due_bdt, 0);
  assert.equal(order1Res.invoice.notice_en, 'DEMO — NOT A REAL TRANSACTION');

  let snap = await getDemoDashboardSnapshot();
  assert.equal(snap.variantStock.find((v) => v.id === 'VAR-001')?.stock_qty, 8);
  assert.equal(snap.summary.gross_sales_bdt, 5580);
  assert.equal(snap.summary.simulated_collected_bdt, 5580);
  assert.equal(snap.summary.total_orders, 1);

  // TEST 02 — Custom tailoring order + fabric consumption + tailoring price breakdown
  const order2Res = await placeDemoOrderFromConfirmation({
    idempotency_key: 'idem-test-02',
    order_no: 'BT-DEMO-9002',
    customer_name: 'করিম সাহেব',
    customer_phone: '01722000222',
    delivery_method: 'pickup',
    delivery_charge_bdt: 0,
    payment_method: 'sslcommerz',
    payment_status: 'SIMULATED_SUCCESS',
    payment_amount_bdt: 4700,
    items: [
      {
        item_type: 'custom_tailoring',
        fabric_id: 'FAB-001',
        fabric_variant_id: 'FV-001',
        garment_type_id: 'CTG-PANJABI',
        title_bn: 'কাস্টম সুতি পাঞ্জাবি',
        title_en: 'Custom Cotton Panjabi',
        qty: 1,
        unit_price_bdt: 4700,
        fabric_cost_bdt: 2800,
        tailoring_charge_bdt: 1500,
        customization_charge_bdt: 400,
        required_yards: 3.5,
      },
    ],
  });
  assert.equal(order2Res.order.order_type, 'CUSTOM');
  snap = await getDemoDashboardSnapshot();
  assert.equal(snap.fabricStock.find((f) => f.id === 'FV-001')?.stock_yards, 36.5);
  assert.equal(snap.summary.fabric_consumed_yards, 3.5);

  // TEST 03 — Employee assignment + valid stage transition + workload metrics
  const empId = snap.employees[0].id;
  await assignDemoEmployee({
    orderId: order2Res.order.id,
    employeeId: empId,
    assignedBy: 'Admin',
  });
  const stageUpdated = await updateDemoProductionStage({
    orderId: order2Res.order.id,
    nextStatus: 'cutting',
    actorRole: 'employee',
    actorName: snap.employees[0].name_bn,
  });
  assert.equal(stageUpdated.status, 'cutting');
  snap = await getDemoDashboardSnapshot();
  const empWork = snap.summary.employee_workload.find((w) => w.employee_id === empId);
  assert.ok(empWork && empWork.in_progress_count === 1 && empWork.assigned_count === 0);

  // TEST 04 — Failed payment retry + idempotency (no double stock/payment)
  const dupOrder = await placeDemoOrderFromConfirmation({
    idempotency_key: 'idem-test-01', // same key as TEST 01
    customer_name: 'রহিম উদ্দিন',
    customer_phone: '01711000111',
    delivery_method: 'courier_narayanganj',
    payment_method: 'bkash',
    payment_status: 'SIMULATED_SUCCESS',
    items: [
      {
        item_type: 'readymade',
        variant_id: 'VAR-001',
        title_bn: 'প্রিমিয়াম পাঞ্জাবি',
        title_en: 'Premium Panjabi',
        qty: 2,
        unit_price_bdt: 2800,
      },
    ],
  });
  assert.equal(dupOrder.duplicate, true);
  assert.equal((await getDemoDashboardSnapshot()).variantStock.find((v) => v.id === 'VAR-001')?.stock_qty, 8);

  const unpaidOrder = await placeDemoOrderFromConfirmation({
    idempotency_key: 'idem-test-04',
    order_no: 'BT-DEMO-9004',
    customer_name: 'নাসির আহমেদ',
    customer_phone: '01733000333',
    delivery_method: 'pickup',
    payment_method: 'nagad',
    payment_status: 'unpaid',
    items: [
      {
        item_type: 'readymade',
        variant_id: 'VAR-001',
        title_bn: 'প্রিমিয়াম পাঞ্জাবি',
        title_en: 'Premium Panjabi',
        qty: 1,
        unit_price_bdt: 2800,
      },
    ],
  });
  await recordSimulatedPaymentAttempt({
    orderId: unpaidOrder.order.id,
    provider: 'nagad',
    amountBdt: 2800,
    outcome: 'SIMULATED_FAILED',
    idempotencyKey: 'pay-attempt-fail-1',
  });
  await recordSimulatedPaymentAttempt({
    orderId: unpaidOrder.order.id,
    provider: 'nagad',
    amountBdt: 2800,
    outcome: 'SIMULATED_SUCCESS',
    idempotencyKey: 'pay-attempt-ok-2',
  });
  await assert.rejects(
    () =>
      recordSimulatedPaymentAttempt({
        orderId: unpaidOrder.order.id,
        provider: 'nagad',
        amountBdt: 2800,
        outcome: 'SIMULATED_SUCCESS',
        idempotencyKey: 'pay-attempt-ok-3',
      }),
    /ইতিমধ্যে সম্পন্ন/,
  );

  // TEST 05 — Order cancellation + single stock reversal + accounting adjustment
  snap = await getDemoDashboardSnapshot();
  // Delayed SIMULATED_SUCCESS payment on unpaidOrder (qty 1) deducted stock 8 -> 7
  assert.equal(snap.variantStock.find((v) => v.id === 'VAR-001')?.stock_qty, 7);
  await cancelDemoOrder({
    orderId: unpaidOrder.order.id,
    actorRole: 'admin',
    actorName: 'Admin',
  });
  snap = await getDemoDashboardSnapshot();
  assert.equal(snap.orders.find((o) => o.id === unpaidOrder.order.id)?.status, 'cancelled');
  // Cancel the paid readymade order1Res (2 units deducted earlier) -> single reversal 8 -> 10
  await cancelDemoOrder({
    orderId: order1Res.order.id,
    actorRole: 'admin',
    actorName: 'Admin',
  });
  snap = await getDemoDashboardSnapshot();
  assert.equal(snap.variantStock.find((v) => v.id === 'VAR-001')?.stock_qty, 10);
  assert.equal(snap.orders.find((o) => o.id === order1Res.order.id)?.status, 'cancelled');
  // Second cancel must fail (no double reversal)
  await assert.rejects(
    () => cancelDemoOrder({ orderId: order1Res.order.id, actorRole: 'admin', actorName: 'Admin' }),
  );
  assert.equal((await getDemoDashboardSnapshot()).variantStock.find((v) => v.id === 'VAR-001')?.stock_qty, 10);

  // TEST 06 — Product override, custom product, and stock adjustment
  await upsertDemoProductOverride({
    productId: 'PRD-001',
    basePriceBdt: 3100,
    updatedBy: 'Admin',
  });
  const customProd = await addDemoCustomProduct({
    nameBn: 'বিশেষ ঈদ জুব্বা',
    nameEn: 'Special Eid Jubba',
    categorySlug: 'jubba',
    basePriceBdt: 4200,
    stockQty: 6,
  });
  await adjustDemoVariantStock({
    variantId: 'VAR-001',
    productId: 'PRD-001',
    sku: 'BT-PNJ-001-L',
    newQty: 15,
    actorName: 'Admin',
    reason: 'Manual recount',
  });
  snap = await getDemoDashboardSnapshot();
  assert.equal(snap.productOverrides.find((p) => p.product_id === 'PRD-001')?.base_price_bdt, 3100);
  assert.ok(snap.customProducts.some((c) => c.id === customProd.id));
  assert.equal(snap.variantStock.find((v) => v.id === 'VAR-001')?.stock_qty, 15);

  // TEST 07 — Persistence & preserved absolute expires_at_ms across repeated reads / actions
  const initialExpiry = snap.meta.expires_at_ms;
  clockMs = baseTime + 2 * 60 * 60 * 1000; // +2 hours (still inside 24h window)
  const checkWithinWindow = await ensureDemoCycleReady({ preloadCatalog });
  assert.equal(checkWithinWindow.wasReset, false);
  assert.equal(checkWithinWindow.meta.expires_at_ms, initialExpiry);

  // TEST 08 — Event bus propagation
  const received: DemoDomainEvent[] = [];
  const unsub = subscribeDemoEvents((ev) => received.push(ev));
  await upsertDemoProductOverride({
    productId: 'PRD-001',
    basePriceBdt: 3150,
    updatedBy: 'Admin',
  });
  unsub();
  assert.ok(received.some((e) => e.type === 'PRODUCT_UPDATED'));

  // TEST 09 — 24-hour automatic reset with controlled clock
  const prevCycleId = checkWithinWindow.meta.cycle_id;
  clockMs = baseTime + 24 * 60 * 60 * 1000 + 1000; // +24h 1s (expired)
  const expiredCheck = await ensureDemoCycleReady({ preloadCatalog });
  assert.equal(expiredCheck.wasReset, true);
  assert.equal(expiredCheck.reason, 'expired_24h');
  assert.notEqual(expiredCheck.meta.cycle_id, prevCycleId);
  assert.equal(expiredCheck.meta.reset_count, 1);
  snap = await getDemoDashboardSnapshot();
  assert.equal(snap.orders.length, 0);
  assert.equal(snap.customProducts.length, 0);
  assert.equal(snap.productOverrides.length, 0);
  assert.equal(snap.variantStock.find((v) => v.id === 'VAR-001')?.stock_qty, 10);
  assert.equal(snap.fabricStock.find((f) => f.id === 'FV-001')?.stock_yards, 40);

  // Integrity check & sanitized export
  const integrity = await validateDemoIntegrity();
  assert.equal(integrity.ok, true, `Expected clean integrity, got: ${integrity.issues.join('; ')}`);
  const reportJson = await exportSanitizedDemoReport();
  assert.ok(reportJson.includes('DEMO — NOT A REAL TRANSACTION'));
  assert.ok(RESETTABLE_STORES.length === 22);
  assert.ok(!RESETTABLE_STORES.includes(DEMO_STORES.META));

  // TEST 10 — Security: forbid sensitive fields, invalid transitions, direct localStorage usage
  assert.throws(() => assertNoSensitiveFields({ customer_name: 'x', password: 'abc' }));
  assert.throws(() => assertNoSensitiveFields({ payment: { cvv: '123' } }));
  assert.throws(() => assertNoSensitiveFields({ auth_token: 'xyz' }));
  assert.equal(isAllowedStatusTransition('READYMADE', 'confirmed', 'cutting'), false);
  assert.equal(isAllowedStatusTransition('READYMADE', 'confirmed', 'stitching'), false);
  assert.equal(isAllowedStatusTransition('CUSTOM', 'confirmed', 'cutting'), true);

  // Ensure no direct window.localStorage / localStorage.clear calls in src/lib/demo-db or src/components/demo
  const scanDirs = ['src/lib/demo-db', 'src/components/demo'];
  for (const dir of scanDirs) {
    const walk = (d: string) => {
      for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
        const full = path.join(d, ent.name);
        if (ent.isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(ent.name)) {
          const raw = fs.readFileSync(full, 'utf8');
          const content = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
          assert.ok(!/localStorage\.clear\s*\(/.test(content), `Forbidden localStorage.clear in ${full}`);
          assert.ok(!/sessionStorage\.clear\s*\(/.test(content), `Forbidden sessionStorage.clear in ${full}`);
          assert.ok(!/\b(window\.)?localStorage\.(getItem|setItem|removeItem)\b/.test(content), `Direct localStorage access in ${full}`);
        }
      }
    };
    walk(dir);
  }

  // Cleanup test hooks
  setDemoClockForTests(null);
  setDemoResetIntervalForTests(null);
  setDemoAdapterForTests(null);

  console.log('phase11DemoDb.test.ts: ALL 10 TEST SUITES PASSED');
}

runTests().catch((err) => {
  console.error('phase11DemoDb.test.ts FAILED:', err);
  process.exit(1);
});
