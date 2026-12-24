import assert from 'node:assert/strict';
import { MockTailorAdapter } from '../../../adapters/mock/MockTailorAdapter';
import { ServiceError } from '../../../domain/types';
import {
  DEFAULT_DEMO_NOTICE_BN,
  formatCartBadgeText,
  getVisibleFooterContacts,
  isRouteActive,
  PRIMARY_NAV_ITEMS,
  resolveAnnouncementView,
} from '../shellHelpers';

async function runShellTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  const mock = new MockTailorAdapter();

  await check('01-ঘোষণা (সফল): ডেমো সতর্কতা বজায় থাকে ও মেয়াদযুক্ত ঘোষণা দেখায়', async () => {
    await mock.resetDemoData();
    const site = await mock.getSiteInfo();
    const view = resolveAnnouncementView(
      site,
      { textBn: 'ঈদের অর্ডারের শেষ তারিখ ৩০ মার্চ', expiresAtUtc: '2099-03-30T00:00:00Z' },
      Date.parse('2026-12-24T00:00:00Z'),
      null,
    );
    assert.equal(view.demoTextBn, site.demoNotice);
    assert.equal(view.verifiedNoticeBn, 'ঈদের অর্ডারের শেষ তারিখ ৩০ মার্চ');
    assert.equal(view.hasError, false);
  });

  await check('01-ঘোষণা (সীমা/ব্যর্থ): মেয়াদোত্তীর্ণ ঘোষণা সরে যায়, ডেমো সতর্কতা থাকে ও ত্রুটি ফ্ল্যাগ হয়', () => {
    const view = resolveAnnouncementView(
      null,
      { textBn: 'পুরোনো ঘোষণা', expiresAtUtc: '2020-01-01T00:00:00Z' },
      Date.parse('2026-12-24T00:00:00Z'),
      'ঘোষণার তথ্য লোড করা যায়নি',
    );
    assert.equal(view.demoTextBn, DEFAULT_DEMO_NOTICE_BN);
    assert.equal(view.verifiedNoticeBn, null);
    assert.equal(view.hasError, true);
  });

  await check('02-নেভিগেশন (সফল): ৬টি প্রধান লিংক, L05 নেই ও নির্বাচিত পথ সক্রিয়', () => {
    assert.equal(PRIMARY_NAV_ITEMS.length, 6);
    assert.deepEqual(
      PRIMARY_NAV_ITEMS.map((i) => i.label),
      ['হোম', 'পোশাক', 'কাপড়', 'নিজের মাপে বানান', 'মজুরি', 'যোগাযোগ'],
    );
    const hasHomeMeasurement = PRIMARY_NAV_ITEMS.some((i) => i.label.includes('বাসায়'));
    assert.equal(hasHomeMeasurement, false);
    assert.equal(isRouteActive('/', '/'), true);
    assert.equal(isRouteActive('/products/classic-emerald-panjabi', '/products'), true);
    assert.equal(isRouteActive('/pricing', '/products'), false);
  });

  await check('02-নেভিগেশন (সীমা/ব্যর্থ): ব্যাগের সংখ্যা বাংলা ও ত্রুটিতে কাল্পনিক ০ নেই', () => {
    assert.equal(formatCartBadgeText(0, false, null), 'ব্যাগ (০)');
    assert.equal(formatCartBadgeText(3, false, null), 'ব্যাগ (৩)');
    assert.equal(formatCartBadgeText(5, true, null), 'ব্যাগ (…)');
    assert.equal(formatCartBadgeText(5, false, 'ব্যর্থ'), 'ব্যাগ (!)');
    assert.equal(formatCartBadgeText(-2, false, null), 'ব্যাগ (০)');
  });

  await check('03-সেবা যাচাই (site.read ও cart.count): ত্রুটি, খালি ও সঠিক সংখ্যা', async () => {
    await mock.resetDemoData();
    await mock.switchDemoRole('customer', 'C1');
    const emptyCart = await mock.getCart();
    assert.equal(emptyCart.length, 0);

    await mock.addToCart({
      productId: 'P1',
      productNameBn: 'পাঞ্জাবি',
      category: 'panjabi',
      wearerId: 'W1',
      wearerNameBn: 'নিজে',
      qty: 2,
      fabricSource: 'customer',
      design: { collar: 'ব্যান্ড কলার' },
      extraFeeMinor: 0,
      stitchingMinor: 80000,
      fabricMinor: 0,
      specialNote: '',
      measurementMode: 'shop',
    });
    const filledCart = await mock.getCart();
    const totalQty = filledCart.reduce((acc, l) => acc + l.qty, 0);
    assert.equal(formatCartBadgeText(totalQty, false, null), 'ব্যাগ (২)');

    mock.simulateNextFailure('NETWORK');
    await assert.rejects(
      () => mock.getSiteInfo(),
      (err: unknown) => err instanceof ServiceError && err.code === 'NETWORK',
    );
  });

  await check('04-ফুটার (সফল ও সীমা): অনুপস্থিত ফোন, ইমেইল, ঠিকানা ও সময় লুকানো থাকে', async () => {
    await mock.resetDemoData();
    const site = await mock.getSiteInfo();
    const hidden = getVisibleFooterContacts(site);
    assert.equal(hidden.address, null);
    assert.equal(hidden.phone, null);
    assert.equal(hidden.email, null);
    assert.equal(hidden.hours, null);

    const visible = getVisibleFooterContacts({
      ...site,
      phone: ' ০১৭০০০০০০০০ ',
      email: '   ',
      address: 'ঢাকা',
    });
    assert.equal(visible.phone, '০১৭০০০০০০০০');
    assert.equal(visible.email, null);
    assert.equal(visible.address, 'ঢাকা');
  });

  console.log(`\nALL ${passed} LAYOUT SHELL TESTS PASSED`);
}

runShellTests().catch((err) => {
  console.error('LAYOUT SHELL TEST FAILED:', err);
  process.exit(1);
});
