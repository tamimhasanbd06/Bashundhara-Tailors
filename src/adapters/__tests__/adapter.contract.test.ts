import assert from 'node:assert/strict';
import { MockTailorAdapter } from '../mock/MockTailorAdapter';
import {
  FrappeTailorAdapter,
  mapFrappeHttpError,
  mapFrappeOrderSummaryToDomain,
} from '../frappe/FrappeTailorAdapter';
import { resolveDataSource } from '../../services/index';
import { fromMm, toMm } from '../../domain/format';
import { ServiceError } from '../../domain/types';
import seedJson from '../../data/নমুনা-তথ্য.json';
import measurementJson from '../../data/মাপের-ছক.json';

async function runTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  const mock = new MockTailorAdapter();
  const frappe = new FrappeTailorAdapter('/api');

  await check('1. Seed JSON alignment (C1/C2, BT-1001, 3 pieces, 3000 total, 2 payments, 1500 due)', async () => {
    assert.equal(seedJson.schemaVersion, 1);
    assert.equal(seedJson.currency, 'BDT');
    assert.equal(seedJson.minorPerUnit, 100);
    await mock.resetDemoData();
    await mock.switchDemoRole('customer', 'C1');
    const orders = await mock.listMyOrders();
    assert.equal(orders.length, 1);
    const bt = orders[0];
    assert.equal(bt.id, 'BT-1001');
    assert.equal(bt.pieces.length, 3);
    assert.equal(bt.totalMinor, 300000);
    assert.equal(bt.payments.length, 2);
    assert.equal(bt.paidMinor, 150000);
    assert.equal(bt.dueMinor, 150000);
  });

  await check('2. Measurement templates derived from মাপের-ছক.json (no home measurement)', async () => {
    const panjabi = await mock.getMeasurementTemplate('panjabi');
    const jubba = await mock.getMeasurementTemplate('jubba');
    const pajama = await mock.getMeasurementTemplate('pajama');
    assert.equal(panjabi.dimensions.length, 8);
    assert.equal(panjabi.dimensions.filter((d) => d.required).length, 3);
    assert.equal(jubba.dimensions.length, 7);
    assert.equal(jubba.dimensions.filter((d) => d.required).length, 3);
    assert.equal(pajama.dimensions.length, 5);
    assert.equal(pajama.dimensions.filter((d) => d.required).length, 3);
    assert.equal(measurementJson.length, 3);
  });

  await check('3. C1 vs C2 strict customer isolation', async () => {
    await mock.switchDemoRole('customer', 'C2');
    const c2Orders = await mock.listMyOrders();
    assert.equal(c2Orders.length, 0);
    const c2Wearers = await mock.listWearers();
    assert.deepEqual(
      c2Wearers.map((w) => w.id),
      ['W3'],
    );
    await assert.rejects(
      () => mock.getOrderDetail('BT-1001'),
      (err: unknown) => err instanceof ServiceError && err.code === 'FORBIDDEN',
    );
  });

  await check('4. Idempotent order request (double submit creates one order)', async () => {
    await mock.switchDemoRole('customer', 'C1');
    await mock.clearCart();
    await mock.addToCart({
      productId: 'P1',
      productNameBn: 'পাঞ্জাবি',
      category: 'panjabi',
      wearerId: 'W1',
      wearerNameBn: 'নিজে',
      qty: 1,
      fabricSource: 'customer',
      design: { collar: 'ব্যান্ড কলার' },
      extraFeeMinor: 0,
      stitchingMinor: 80000,
      fabricMinor: 0,
      specialNote: '',
      measurementMode: 'shop',
    });
    const payload = {
      deliveryMethod: 'pickup' as const,
      requestedDate: '2099-01-10',
      customerName: 'নমুনা ক্রেতা',
      customerMobile: '01700000001',
      quoteVersion: 'Q1',
      idempotencyKey: 'contract-test-key-01',
    };
    const first = await mock.submitOrderRequest(payload);
    const second = await mock.submitOrderRequest(payload);
    assert.equal(first.id, second.id);
    assert.equal(first.totalMinor, 80000);
    await assert.rejects(
      () => mock.submitOrderRequest({ ...payload, customerName: 'ভিন্ন নাম' }),
      (err: unknown) => err instanceof ServiceError && err.code === 'CONFLICT',
    );
  });

  await check('5. Measurement gate blocks Cutting before verification', async () => {
    await mock.switchDemoRole('master');
    await assert.rejects(
      () => mock.advancePieceStatus('BT-1001', 'P1', 'Cutting'),
      (err: unknown) => err instanceof ServiceError && err.code === 'VALIDATION',
    );
  });

  await check('6. Role boundaries (cutting hides rates & suppliers; customer blocked from desk)', async () => {
    await mock.switchDemoRole('cutting');
    const rolls = await mock.listRolls();
    assert.equal(rolls[0].id, 'R1');
    assert.equal(rolls[0].totalYards, '100.000');
    assert.equal(rolls[0].reservedYards, '25.000');
    assert.equal(rolls[0].purchaseRateMinor, 0);
    await assert.rejects(
      () => mock.listSuppliers(),
      (err: unknown) => err instanceof ServiceError && err.code === 'FORBIDDEN',
    );
    await mock.switchDemoRole('customer', 'C1');
    await assert.rejects(
      () => mock.getDeskSummary(),
      (err: unknown) => err instanceof ServiceError && err.code === 'FORBIDDEN',
    );
  });

  await check('7. Payment validation rejects overpayment and separates custody from stock', async () => {
    await mock.switchDemoRole('cashier');
    await assert.rejects(
      () =>
        mock.recordPayment({
          orderId: 'BT-1001',
          amountMinor: 9999999,
          method: 'cash',
          reference: 'BAD-OVERPAY',
        }),
      (err: unknown) => err instanceof ServiceError && err.code === 'VALIDATION',
    );
    const custody = await mock.listCustody();
    assert.equal(custody[0].tag, 'CUST-001');
    assert.equal(custody[0].receivedYards, '5.000');
    assert.equal(custody[0].usedYards, '4.000');
    assert.equal(custody[0].returnedYards, '1.000');
  });

  await check('8. Inch <-> cm canonical mm conversion precision (1 in = 25.4 mm)', () => {
    const mm = toMm(42, 'in');
    assert.equal(mm, 1066.8);
    assert.equal(fromMm(mm, 'in'), 42);
    assert.equal(fromMm(mm, 'cm'), 106.68);
  });

  await check('9. FrappeAdapter contract mapping matches domain shape & error codes', async () => {
    const mapped = mapFrappeOrderSummaryToDomain({
      message: {
        data: { id: 'BT-1002', revision: 1, state: 'Requested', total_minor: 80000 },
      },
    });
    assert.deepEqual(mapped, {
      id: 'BT-1002',
      revision: 1,
      state: 'Requested',
      totalMinor: 80000,
    });
    assert.equal(mapFrappeHttpError(401).code, 'UNAUTHENTICATED');
    assert.equal(mapFrappeHttpError(403).code, 'FORBIDDEN');
    assert.equal(mapFrappeHttpError(409, 'STALE_VERSION').code, 'STALE_VERSION');
    assert.equal(mapFrappeHttpError(422, 'OUT_OF_STOCK').code, 'OUT_OF_STOCK');
    assert.equal(mapFrappeHttpError(422, 'VALIDATION', 'chest').code, 'VALIDATION');
    await assert.rejects(
      () => frappe.switchDemoRole('owner'),
      (err: unknown) => err instanceof ServiceError && err.code === 'FORBIDDEN',
    );
    await assert.rejects(
      () => frappe.getSiteInfo(),
      (err: unknown) => err instanceof ServiceError && err.code === 'NETWORK',
    );
  });

  await check('10. Simulated network failure & fail-closed env resolver', async () => {
    mock.simulateNextFailure('NETWORK');
    await assert.rejects(
      () => mock.getSiteInfo(),
      (err: unknown) => err instanceof ServiceError && err.code === 'NETWORK',
    );
    assert.equal(resolveDataSource('mock'), 'mock');
    assert.equal(resolveDataSource('frappe'), 'frappe');
    assert.throws(() => resolveDataSource('unknown_source'));
  });

  await check('11. Reset restores exact C1, C2, BT-1001, and R1', async () => {
    await mock.resetDemoData();
    await mock.switchDemoRole('owner');
    const orders = await mock.listAllOrders();
    assert.equal(orders.length, 1);
    assert.equal(orders[0].id, 'BT-1001');
    assert.equal(orders[0].dueMinor, 150000);
  });

  console.log(`\nALL ${passed} ADAPTER CONTRACT TESTS PASSED`);
}

runTests().catch((err) => {
  console.error('CONTRACT TEST FAILED:', err);
  process.exit(1);
});
