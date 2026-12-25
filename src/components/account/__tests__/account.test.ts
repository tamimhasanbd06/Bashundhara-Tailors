import assert from 'node:assert/strict';
import { FrappeTailorAdapter } from '../../../adapters/frappe/FrappeTailorAdapter';
import { MockTailorAdapter } from '../../../adapters/mock/MockTailorAdapter';
import {
  ACCOUNT_MEASUREMENT_NOTE_BN,
  DEMO_CUSTOMER_OPTIONS,
  DEMO_STAFF_OPTIONS,
  garmentCategoryLabelBn,
  getMeasurementModeLabelBn,
  groupMeasurementsByWearerAndGarment,
  resolvePostLoginTarget,
  summarizeCustomerOrders,
  validateAddressForm,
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
    assert.equal(resolvePostLoginTarget('/admin', 'customer', '/account'), '/account');
    assert.equal(resolvePostLoginTarget('/employee', 'customer', '/account'), '/account');
    assert.equal(resolvePostLoginTarget('/account', 'owner', '/admin'), '/admin');
    assert.equal(resolvePostLoginTarget('/account', 'master', '/employee'), '/employee');
    assert.equal(resolvePostLoginTarget('/admin', 'cutting', '/employee'), '/employee');
    assert.equal(resolvePostLoginTarget('/custom-order', 'customer', '/account'), '/custom-order');
    assert.equal(resolvePostLoginTarget(undefined, 'cashier', '/employee'), '/employee');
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

  await check('ঠিকানা ফর্ম ভ্যালিডেশন: বাংলা অঙ্ক মোবাইল, HTML স্যানিটাইজেশন ও জেলা হুইটলিস্ট', () => {
    const bad = validateAddressForm({
      recipient: 'ক',
      phone: '01234',
      district: 'অবৈধ-জেলা',
      area: '',
      details: 'ছোট',
    });
    assert.equal(bad.valid, false);
    assert.ok(bad.errors.recipient);
    assert.ok(bad.errors.phone);
    assert.ok(bad.errors.district);
    assert.ok(bad.errors.area);
    assert.ok(bad.errors.details);

    const good = validateAddressForm({
      recipient: '<b>নমুনা ক্রেতা</b><script>alert(1)</script>',
      phone: '০১৭১১-২২৩৩৪৪',
      district: 'ঢাকা',
      area: 'ধানমন্ডি',
      details: 'বাসা ১২, রোড ৪/এ, ধানমন্ডি',
      isPrimary: true,
    });
    assert.equal(good.valid, true);
    assert.equal(good.sanitized.recipient, 'নমুনা ক্রেতা');
    assert.equal(good.sanitized.phone, '01711223344');
    assert.equal(good.sanitized.district, 'ঢাকা');
    assert.equal(good.sanitized.isPrimary, true);
  });

  await check('মাপ পদ্ধতির লেবেল L05-মুক্ত ও মাপের ইতিহাস সর্বশেষ সংস্করণ অনুযায়ী সাজানো', async () => {
    const labels = [
      getMeasurementModeLabelBn('previous'),
      getMeasurementModeLabelBn('new'),
      getMeasurementModeLabelBn('shop'),
    ];
    for (const label of labels) {
      assert.equal(label.includes('বাসায়'), false);
      assert.equal(label.includes('L05'), false);
    }
    assert.ok(getMeasurementModeLabelBn('new').includes('অনলাইনে'));
    assert.ok(getMeasurementModeLabelBn('shop').includes('দোকানে'));

    await mock.switchDemoRole('customer', 'C1');
    const ms = await mock.listMeasurements();
    assert.ok(ms.length >= 1);
    const sample = ms[0];
    const older = { ...sample, id: 'MS-OLD', revision: Math.max(0, sample.revision - 1) };
    const newer = { ...sample, id: 'MS-NEW', revision: sample.revision + 2 };
    const grouped = groupMeasurementsByWearerAndGarment([older, sample, newer], sample.wearerId);
    const match = grouped.find((g) => g.wearerId === sample.wearerId && g.garment === sample.garment);
    assert.ok(match);
    assert.equal(match.latestRevision, newer.revision);
    assert.equal(match.records[0].id, 'MS-NEW');
    await mock.resetDemoData();
  });

  await check('ঠিকানা CRUD ও গ্রাহক বিচ্ছিন্নতা: C1/C2 পৃথক, অতিথি ব্লক ও প্রাইমারি সুইচ', async () => {
    await mock.switchDemoRole('customer', 'C1');
    const initialC1 = await mock.listAddresses();
    const added1 = await mock.saveAddress({
      recipient: 'নমুনা ক্রেতা',
      phone: '০১৭১১-০০০১১১',
      district: 'ঢাকা',
      area: 'মিরপুর',
      details: 'সেকশন ১০, ব্লক এ, বাসা ৫',
      isPrimary: true,
    });
    assert.equal(added1.customerId, 'C1');
    assert.equal(added1.phone, '01711000111');
    assert.equal(added1.isPrimary, true);

    const added2 = await mock.saveAddress({
      recipient: 'পরিবারের ঠিকানা',
      phone: '01811000222',
      district: 'চট্টগ্রাম',
      area: 'আগ্রাবাদ',
      details: 'রোড ৩, বাসা ৯, আগ্রাবাদ',
      isPrimary: true,
    });
    const listAfterAdd = await mock.listAddresses();
    assert.equal(listAfterAdd.length, initialC1.length + 2);
    assert.equal(listAfterAdd[0].id, added2.id);
    assert.equal(listAfterAdd.filter((a) => a.isPrimary).length, 1);

    const edited = await mock.saveAddress({
      id: added1.id,
      recipient: 'আপডেট নাম',
      phone: '01711000111',
      district: 'ঢাকা',
      area: 'উত্তরা',
      details: 'সেক্টর ৭, রোড ১১, বাসা ৪',
      isPrimary: false,
    });
    assert.equal(edited.area, 'উত্তরা');

    // C2 cannot view, edit, or delete C1 addresses
    await mock.switchDemoRole('customer', 'C2');
    const c2List = await mock.listAddresses();
    assert.equal(c2List.some((a) => a.id === added1.id || a.id === added2.id), false);
    await assert.rejects(() =>
      mock.saveAddress({
        id: added1.id,
        recipient: 'অননুমোদিত',
        phone: '01711000999',
        district: 'ঢাকা',
        area: 'গুলশান',
        details: 'অন্য গ্রাহকের ঠিকানা সম্পাদনার চেষ্টা',
      }),
    );
    await assert.rejects(() => mock.deleteAddress(added1.id));

    // Deleting primary promotes remaining address
    await mock.switchDemoRole('customer', 'C1');
    await mock.deleteAddress(added2.id);
    const afterDelete = await mock.listAddresses();
    assert.equal(afterDelete.some((a) => a.id === added2.id), false);
    assert.ok(afterDelete.some((a) => a.isPrimary));

    // Guest is blocked
    await mock.switchDemoRole('guest');
    await assert.rejects(() => mock.listAddresses());
    await assert.rejects(() =>
      mock.saveAddress({
        recipient: 'অতিথি',
        phone: '01711000333',
        district: 'ঢাকা',
        area: 'বনানী',
        details: 'অতিথি ঠিকানা সংরক্ষণের চেষ্টা',
      }),
    );
    await assert.rejects(() => mock.deleteAddress(added1.id));
    await mock.resetDemoData();
  });

  await check('FrappeTailorAdapter ঠিকানা মেথডগুলো সংযোগ না থাকলে নিরাপদে ব্যর্থ হয়', async () => {
    const frappe = new FrappeTailorAdapter('https://example.invalid');
    await assert.rejects(() => frappe.listAddresses());
    await assert.rejects(() =>
      frappe.saveAddress({
        recipient: 'টেস্ট',
        phone: '01711000444',
        district: 'ঢাকা',
        area: 'বনানী',
        details: 'টেস্ট বিস্তারিত ঠিকানা',
      }),
    );
    await assert.rejects(() => frappe.deleteAddress('ADDR-1'));
  });

  console.log(`\nALL ${passed} ACCOUNT TESTS PASSED`);
}

runAccountTests().catch((err) => {
  console.error('ACCOUNT TEST FAILED:', err);
  process.exit(1);
});
