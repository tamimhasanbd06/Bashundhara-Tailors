import assert from 'node:assert/strict';
import { MockTailorAdapter } from '../../../adapters/mock/MockTailorAdapter';
import {
  ACCOUNT_MEASUREMENT_NOTE_BN,
  DEMO_CUSTOMER_OPTIONS,
  DEMO_STAFF_OPTIONS,
  garmentCategoryLabelBn,
  resolvePostLoginTarget,
  summarizeCustomerOrders,
  validateNewWearerName,
} from '../accountHelpers';

async function runAccountTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  const mock = new MockTailorAdapter();
  await mock.resetDemoData();

  await check('নিরাপদ রিডাইরেক্ট ও রোল সামঞ্জস্য: ওপেন রিডাইরেক্ট ও ক্রস-রোল ডেড-এন্ড প্রতিরোধ', () => {
    assert.equal(resolvePostLoginTarget('https://evil.example', 'customer', '/account'), '/account');
    assert.equal(resolvePostLoginTarget('//evil.example', 'customer', '/account'), '/account');
    assert.equal(resolvePostLoginTarget('/login?foo=1', 'customer', '/account'), '/account');
    assert.equal(resolvePostLoginTarget('/desk', 'customer', '/account'), '/account');
    assert.equal(resolvePostLoginTarget('/account', 'owner', '/desk'), '/desk');
    assert.equal(resolvePostLoginTarget('/custom-order', 'customer', '/account'), '/custom-order');
    assert.equal(resolvePostLoginTarget(undefined, 'cashier', '/desk'), '/desk');
  });

  await check('ডেমো ভূমিকা তালিকা: ২ গ্রাহক ও ১১ কর্মী ভূমিকা উপস্থিত', () => {
    assert.equal(DEMO_CUSTOMER_OPTIONS.length, 2);
    assert.deepEqual(
      DEMO_CUSTOMER_OPTIONS.map((c) => c.customerId),
      ['C1', 'C2'],
    );
    assert.equal(DEMO_STAFF_OPTIONS.length, 11);
  });

  await check('সদস্য নাম যাচাই ও L05-মুক্ত মাপের নোট', () => {
    assert.equal(validateNewWearerName('').valid, false);
    assert.equal(validateNewWearerName('ক').valid, false);
    assert.equal(validateNewWearerName('অ'.repeat(65)).valid, false);
    const valid = validateNewWearerName('  বড় ভাই  ');
    assert.equal(valid.valid, true);
    assert.equal(valid.trimmed, 'বড় ভাই');

    assert.equal(ACCOUNT_MEASUREMENT_NOTE_BN.includes('বাসায়'), false);
    assert.ok(ACCOUNT_MEASUREMENT_NOTE_BN.includes('অনলাইনে'));
    assert.ok(ACCOUNT_MEASUREMENT_NOTE_BN.includes('দোকানে'));
    assert.equal(garmentCategoryLabelBn('panjabi'), 'পাঞ্জাবি');
    assert.equal(garmentCategoryLabelBn('jubba'), 'জুব্বা');
    assert.equal(garmentCategoryLabelBn('pajama'), 'পায়জামা');
  });

  await check('অর্ডার সারাংশ গণনা: বাতিল অর্ডার পরিশোধ/বকেয়া থেকে বাদ যায়', async () => {
    await mock.switchDemoRole('customer', 'C1');
    const c1Orders = await mock.listMyOrders();
    assert.ok(c1Orders.length >= 1);
    const activeSummary = summarizeCustomerOrders(c1Orders);
    assert.equal(activeSummary.totalOrders, c1Orders.length);
    assert.equal(activeSummary.totalPieces, 3);
    assert.equal(activeSummary.totalPaidMinor + activeSummary.totalDueMinor, c1Orders[0].totalMinor);

    const withCancelled = [
      ...c1Orders,
      { ...c1Orders[0], id: 'BT-CANCEL', state: 'Cancelled' as const, paidMinor: 50000, dueMinor: 90000 },
    ];
    const filteredSummary = summarizeCustomerOrders(withCancelled);
    assert.equal(filteredSummary.totalOrders, c1Orders.length + 1);
    assert.equal(filteredSummary.activeOrders, c1Orders.length);
    assert.equal(filteredSummary.totalPaidMinor, activeSummary.totalPaidMinor);
    assert.equal(filteredSummary.totalDueMinor, activeSummary.totalDueMinor);
  });

  await check('গ্রাহক বিচ্ছিন্নতা ও সদস্য সংরক্ষণ: C1 ও C2 সম্পূর্ণ পৃথক', async () => {
    await mock.switchDemoRole('customer', 'C1');
    const c1Orders = await mock.listMyOrders();
    const c1Wearers = await mock.listWearers();
    const c1Measurements = await mock.listMeasurements();
    assert.ok(c1Orders.some((o) => o.id === 'BT-1001'));
    assert.ok(c1Wearers.length >= 2);
    assert.ok(c1Measurements.length >= 1);

    const added = await mock.saveWearer({ displayName: 'মেজো ভাই', relationship: 'family' });
    assert.equal(added.displayName, 'মেজো ভাই');

    await mock.switchDemoRole('customer', 'C2');
    const c2Orders = await mock.listMyOrders();
    const c2Wearers = await mock.listWearers();
    const c2Measurements = await mock.listMeasurements();
    assert.equal(c2Orders.some((o) => o.id === 'BT-1001'), false);
    assert.equal(c2Wearers.some((w) => w.id === added.id), false);
    assert.equal(c2Measurements.some((m) => m.customerId === 'C1'), false);

    await mock.resetDemoData();
  });

  await check('অতিথি সেশনে সদস্য যোগ ব্লক ও মাপের তালিকা খালি', async () => {
    await mock.switchDemoRole('guest');
    assert.deepEqual(await mock.listMyOrders(), []);
    assert.deepEqual(await mock.listMeasurements(), []);
    await assert.rejects(() =>
      mock.saveWearer({ displayName: 'অতিথি সদস্য', relationship: 'family' }),
    );
    await mock.resetDemoData();
  });

  console.log(`\nALL ${passed} ACCOUNT TESTS PASSED`);
}

runAccountTests().catch((err) => {
  console.error('ACCOUNT TEST FAILED:', err);
  process.exit(1);
});
