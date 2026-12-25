import assert from 'node:assert/strict';
import { FrappeTailorAdapter } from '../../../adapters/frappe/FrappeTailorAdapter';
import { MockTailorAdapter } from '../../../adapters/mock/MockTailorAdapter';
import { ServiceError } from '../../../domain/types';
import {
  computeAvailableRollYards,
  computeCustodyRemainingYards,
  filterDeskOrders,
  getDeskPermissions,
  getPieceMeasurementModeNoteBn,
  validateCustodyEntryInput,
  validateCustodyReturnInput,
  validateNewRollInput,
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

  await check('ভূমিকাভিত্তিক অনুমতি (RBAC): ক্রয়দর, সরবরাহকারী, মাপ যাচাই, হেফাজত, রোল ও টাকা গ্রহণের সীমা', () => {
    const guest = getDeskPermissions('guest');
    assert.equal(guest.isStaff, false);
    assert.equal(guest.canVerifyMeasurement, false);
    assert.equal(guest.canManageCustody, false);
    assert.equal(guest.canCreateRoll, false);
    assert.equal(guest.canAdjustRoll, false);

    const customer = getDeskPermissions('customer');
    assert.equal(customer.isStaff, false);
    assert.equal(customer.canRecordPayment, false);

    const owner = getDeskPermissions('owner');
    assert.equal(owner.isStaff, true);
    assert.equal(owner.canRecordPayment, true);
    assert.equal(owner.canSeeSuppliers, true);
    assert.equal(owner.canSeePurchaseRates, true);
    assert.equal(owner.canVerifyMeasurement, true);
    assert.equal(owner.canManageCustody, true);
    assert.equal(owner.canReturnCustody, true);
    assert.equal(owner.canCreateRoll, true);
    assert.equal(owner.canAdjustRoll, true);

    const master = getDeskPermissions('master');
    assert.equal(master.canVerifyMeasurement, true);
    assert.equal(master.canManageCustody, true);
    assert.equal(master.canRecordPayment, false);
    assert.equal(master.canCreateRoll, false);

    const cutting = getDeskPermissions('cutting');
    assert.equal(cutting.isStaff, true);
    assert.equal(cutting.canAdjustRoll, true);
    assert.equal(cutting.canCreateRoll, false);
    assert.equal(cutting.canRecordPayment, false);
    assert.equal(cutting.canSeeSuppliers, false);
    assert.equal(cutting.canSeePurchaseRates, false);

    const cashier = getDeskPermissions('cashier');
    assert.equal(cashier.canRecordPayment, true);
    assert.equal(cashier.canSeeSuppliers, false);
    assert.equal(cashier.canCreateRoll, false);

    const warehouse = getDeskPermissions('warehouse');
    assert.equal(warehouse.canSeeSuppliers, true);
    assert.equal(warehouse.canSeePurchaseRates, true);
    assert.equal(warehouse.canCreateRoll, true);
    assert.equal(warehouse.canAdjustRoll, true);
    assert.equal(warehouse.canManageCustody, true);
    assert.equal(warehouse.canReturnCustody, true);
    assert.equal(warehouse.canRecordPayment, false);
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

  await check('মাপ যাচাই প্যানেল: মাস্টার যাচাই করতে পারে, ক্যাশিয়ার ব্লক হয়', async () => {
    await mock.switchDemoRole('cashier');
    const orders = await mock.listAllOrders();
    const targetOrder = orders[0];
    const targetPiece = targetOrder.pieces[0];
    await assert.rejects(
      () => mock.verifyPieceMeasurement({ orderId: targetOrder.id, pieceId: targetPiece.id }),
      (err: unknown) => err instanceof ServiceError && err.code === 'FORBIDDEN',
    );

    await mock.switchDemoRole('master');
    const updated = await mock.verifyPieceMeasurement({
      orderId: targetOrder.id,
      pieceId: targetPiece.id,
      note: 'কাঁধে ০.৫ ইঞ্চি লুজ',
    });
    const verifiedPiece = updated.pieces.find((p) => p.id === targetPiece.id);
    assert.ok(verifiedPiece);
    assert.equal(verifiedPiece.measurementVerified, true);
    assert.ok(verifiedPiece.specialNote.includes('কাঁধে'));
    await mock.resetDemoData();
  });

  await check('হেফাজত এন্ট্রি/ফেরত ভ্যালিডেশন ও দোকান মজুত থেকে বিচ্ছিন্নতা', async () => {
    await mock.switchDemoRole('warehouse');
    const orders = await mock.listAllOrders();
    const rollsBefore = await mock.listRolls();
    const targetOrder = orders[0];
    const targetPiece = targetOrder.pieces[0];

    assert.equal(
      validateCustodyEntryInput({
        orderId: targetOrder.id,
        pieceId: targetPiece.id,
        descriptionBn: 'নীল কটন',
        receivedYards: '0',
      }).valid,
      false,
    );
    const created = await mock.recordCustodyItem({
      orderId: targetOrder.id,
      pieceId: targetPiece.id,
      descriptionBn: 'ক্রেতার হালকা নীল কটন পিস',
      receivedYards: '৩.৫',
      uom: 'yd',
    });
    assert.equal(created.receivedYards, '3.5');
    assert.equal((await mock.listRolls()).length, rollsBefore.length);

    assert.equal(
      validateCustodyReturnInput({ item: created, returnedYards: '4', wasteYards: '0' }).valid,
      false,
    );
    const returned = await mock.returnCustodyRemainder({
      custodyId: created.id,
      returnedYards: '1.0',
      wasteYards: '0.25',
    });
    assert.equal(computeCustodyRemainingYards(returned), 2.25);

    await assert.rejects(
      () => mock.returnCustodyRemainder({ custodyId: created.id, returnedYards: '3.0' }),
      (err: unknown) => err instanceof ServiceError && err.code === 'VALIDATION',
    );
    await mock.resetDemoData();
  });

  await check('নতুন রোল এন্ট্রি, স্টক সমন্বয় ও Frappe fail-closed চুক্তি', async () => {
    await mock.switchDemoRole('warehouse');
    const fabrics = await mock.listFabrics();
    const suppliers = await mock.listSuppliers();

    assert.equal(
      validateNewRollInput({
        fabricId: fabrics[0].id,
        supplierId: suppliers[0].id,
        widthIn: '44',
        totalYards: '-10',
        purchaseRateBdt: '300',
      }).valid,
      false,
    );
    const roll = await mock.createRoll({
      fabricId: fabrics[0].id,
      supplierId: suppliers[0].id,
      colorBn: 'সবুজ',
      widthIn: '44',
      totalYards: '৪০',
      purchaseRateMinor: 35000,
    });
    assert.equal(computeAvailableRollYards(roll), 40);

    await mock.switchDemoRole('cutting');
    const adjusted = await mock.adjustRollStock({
      rollId: roll.id,
      usedDeltaYards: '5.5',
      wasteDeltaYards: '0.5',
    });
    assert.equal(computeAvailableRollYards(adjusted), 34);
    assert.equal(adjusted.purchaseRateMinor, 0);

    await assert.rejects(
      () => mock.adjustRollStock({ rollId: roll.id, usedDeltaYards: '50' }),
      (err: unknown) => err instanceof ServiceError && err.code === 'VALIDATION',
    );

    const frappe = new FrappeTailorAdapter('https://example.invalid');
    await assert.rejects(() => frappe.verifyPieceMeasurement({ orderId: 'BT-1', pieceId: 'P-1' }));
    await assert.rejects(() =>
      frappe.recordCustodyItem({ orderId: 'BT-1', pieceId: 'P-1', descriptionBn: 'টেস্ট', receivedYards: '2' }),
    );
    await assert.rejects(() => frappe.returnCustodyRemainder({ custodyId: 'C-1', returnedYards: '1' }));
    await assert.rejects(() =>
      frappe.createRoll({
        fabricId: 'F1',
        supplierId: 'S1',
        colorBn: 'সাদা',
        widthIn: '44',
        totalYards: '10',
        purchaseRateMinor: 20000,
      }),
    );
    await assert.rejects(() => frappe.adjustRollStock({ rollId: 'R1', usedDeltaYards: '1' }));
    await mock.resetDemoData();
  });

  console.log(`\nALL ${passed} DESK TESTS PASSED`);
}

runDeskTests().catch((err) => {
  console.error('DESK TEST FAILED:', err);
  process.exit(1);
});
