import assert from 'node:assert/strict';
import { MockTailorAdapter } from '../../../adapters/mock/MockTailorAdapter';
import { ServiceError } from '../../../domain/types';
import {
  computeAvailableRollYards,
  filterDeskOrders,
  getDeskPermissions,
  getPieceMeasurementModeNoteBn,
  validatePaymentInput,
} from '../deskHelpers';

async function runDeskTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  const mock = new MockTailorAdapter();
  await mock.resetDemoData();

  await check('ভূমিকাভিত্তিক অনুমতি (RBAC): ক্রয়দর, সরবরাহকারী ও টাকা গ্রহণের সীমা', () => {
    assert.deepEqual(getDeskPermissions('guest'), {
      isStaff: false,
      canRecordPayment: false,
      canSeeSuppliers: false,
      canSeePurchaseRates: false,
    });
    assert.deepEqual(getDeskPermissions('customer'), {
      isStaff: false,
      canRecordPayment: false,
      canSeeSuppliers: false,
      canSeePurchaseRates: false,
    });
    assert.deepEqual(getDeskPermissions('owner'), {
      isStaff: true,
      canRecordPayment: true,
      canSeeSuppliers: true,
      canSeePurchaseRates: true,
    });
    assert.deepEqual(getDeskPermissions('cutting'), {
      isStaff: true,
      canRecordPayment: false,
      canSeeSuppliers: false,
      canSeePurchaseRates: false,
    });
    assert.deepEqual(getDeskPermissions('cashier'), {
      isStaff: true,
      canRecordPayment: true,
      canSeeSuppliers: false,
      canSeePurchaseRates: false,
    });
    assert.deepEqual(getDeskPermissions('warehouse'), {
      isStaff: true,
      canRecordPayment: false,
      canSeeSuppliers: true,
      canSeePurchaseRates: true,
    });
  });

  await check('রোল বিক্রয়যোগ্য গজ হিসাব ও L05-মুক্ত মাপ পদ্ধতির লেবেল', () => {
    const avail = computeAvailableRollYards({
      id: 'R1',
      code: 'RL-1',
      fabricId: 'F1',
      fabricNameBn: 'কটন',
      colorBn: 'সবুজ',
      supplierId: 'S1',
      supplierNameBn: 'নমুনা কাপড় ঘর',
      uom: 'yd',
      widthIn: '44',
      totalYards: '50',
      reservedYards: '10.5',
      usedYards: '12',
      wasteYards: '1.5',
      lowStockThreshold: '10',
      purchaseRateMinor: 30000,
    });
    assert.equal(avail, 26);

    const depleted = computeAvailableRollYards({
      id: 'R2',
      code: 'RL-2',
      fabricId: 'F1',
      fabricNameBn: 'কটন',
      colorBn: 'সবুজ',
      supplierId: 'S1',
      supplierNameBn: 'নমুনা কাপড় ঘর',
      uom: 'yd',
      widthIn: '44',
      totalYards: '10',
      reservedYards: '6',
      usedYards: '5',
      wasteYards: '1',
      lowStockThreshold: '5',
      purchaseRateMinor: 30000,
    });
    assert.equal(depleted, 0);

    const notes = [
      getPieceMeasurementModeNoteBn('previous'),
      getPieceMeasurementModeNoteBn('new'),
      getPieceMeasurementModeNoteBn('shop'),
    ].join(' ');
    assert.equal(notes.includes('বাসায়'), false);
    assert.ok(notes.includes('অনলাইনে'));
    assert.ok(notes.includes('দোকানে'));
  });

  await check('জমা ভ্যালিডেশন: বাংলা/ইংরেজি অঙ্ক, শূন্য/ঋণাত্মক ও অতিরিক্ত জমা প্রত্যাখ্যান', () => {
    assert.equal(validatePaymentInput({ orderId: '', amountText: '500', dueMinor: 150000 }).valid, false);
    assert.equal(validatePaymentInput({ orderId: 'BT-1001', amountText: '0', dueMinor: 150000 }).valid, false);
    assert.equal(validatePaymentInput({ orderId: 'BT-1001', amountText: '-200', dueMinor: 150000 }).valid, false);
    assert.equal(validatePaymentInput({ orderId: 'BT-1001', amountText: '1600', dueMinor: 150000 }).valid, false);
    assert.equal(validatePaymentInput({ orderId: 'BT-1001', amountText: '100', dueMinor: 0 }).valid, false);

    const okBn = validatePaymentInput({ orderId: 'BT-1001', amountText: '৫০০', dueMinor: 150000 });
    assert.equal(okBn.valid, true);
    assert.equal(okBn.amountMinor, 50000);
  });

  await check('অর্ডার অনুসন্ধান ও অবস্থা ছাঁকনি (নাম, পিস নম্বর ও ট্যাগ)', async () => {
    await mock.switchDemoRole('owner');
    const orders = await mock.listAllOrders();
    assert.equal(filterDeskOrders(orders, 'BT-1001', 'ALL').length, 1);
    assert.equal(filterDeskOrders(orders, orders[0].customerNameBn, 'ALL').length, 1);
    assert.equal(filterDeskOrders(orders, 'কোনোঅস্তিত্বনেই', 'ALL').length, 0);
    assert.equal(filterDeskOrders(orders, '', 'Cancelled').length, 0);
  });

  await check('অ্যাডাপ্টার RBAC: কাটিং কর্মী ক্রয়দর/সরবরাহকারী/টাকা গ্রহণ থেকে বঞ্চিত', async () => {
    await mock.switchDemoRole('cutting');
    const rolls = await mock.listRolls();
    assert.ok(rolls.length > 0);
    assert.equal(rolls.every((r) => r.purchaseRateMinor === 0), true);
    await assert.rejects(
      () => mock.listSuppliers(),
      (err: unknown) => err instanceof ServiceError && err.code === 'FORBIDDEN',
    );
    await assert.rejects(
      () =>
        mock.recordPayment({
          orderId: 'BT-1001',
          amountMinor: 10000,
          method: 'cash',
          reference: 'DENIED',
        }),
      (err: unknown) => err instanceof ServiceError && err.code === 'FORBIDDEN',
    );
  });

  await check('টাকা গ্রহণ ও মাপের গেট: ক্যাশিয়ার জমা নথিভুক্ত করে ও বকেয়া কমে', async () => {
    await mock.switchDemoRole('cashier');
    const orders = await mock.listAllOrders();
    const target = orders.find((o) => o.id === 'BT-1001');
    assert.ok(target);
    const prevDue = target.dueMinor;
    const prevPaymentCount = target.payments.length;
    const updated = await mock.recordPayment({
      orderId: 'BT-1001',
      amountMinor: 50000,
      method: 'cash',
      reference: 'TEST-CASH-1',
    });
    assert.equal(updated.dueMinor, prevDue - 50000);
    assert.equal(updated.payments.length, prevPaymentCount + 1);
    await assert.rejects(
      () =>
        mock.recordPayment({
          orderId: 'BT-1001',
          amountMinor: updated.dueMinor + 100,
          method: 'cash',
          reference: 'OVERPAY',
        }),
      (err: unknown) => err instanceof ServiceError && err.code === 'VALIDATION',
    );

    const summary = await mock.getDeskSummary();
    assert.equal(summary.cashCollectedMinor + summary.onlineCollectedMinor, summary.totalCollectedMinor);
    await mock.resetDemoData();
  });

  console.log(`\nALL ${passed} DESK TESTS PASSED`);
}

runDeskTests().catch((err) => {
  console.error('DESK TEST FAILED:', err);
  process.exit(1);
});
