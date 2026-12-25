import assert from 'node:assert/strict';
import { MockTailorAdapter } from '../../../adapters/mock/MockTailorAdapter';
import { todayIsoDhaka } from '../../../domain/format';
import { CartLine } from '../../../domain/types';
import {
  DELIVERY_OPTIONS,
  SAMPLE_DELIVERY_FEE_MINOR,
  computeCartLineTotalMinor,
  defaultRequestedDateIso,
  measurementModeLabelBn,
  sanitizeDemoCustomerName,
  validateCheckoutForm,
  validateTrackOrderInput,
} from '../checkoutHelpers';

async function runCheckoutTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  const mock = new MockTailorAdapter();
  await mock.resetDemoData();

  await check('ব্যাগের সারি হিসাব: নিজের কাপড়ে কাপড়ের মূল্য ০ ও দোকানের কাপড়ে গজ/সংখ্যা গুণিত', () => {
    const baseLine: CartLine = {
      id: 'L1',
      productId: 'P1',
      productNameBn: 'পাঞ্জাবি',
      category: 'panjabi',
      wearerId: 'W1',
      wearerNameBn: 'নিজের জন্য',
      qty: 2,
      fabricSource: 'customer',
      design: {},
      extraFeeMinor: 15000,
      stitchingMinor: 80000,
      fabricMinor: 90000,
      specialNote: '',
      measurementMode: 'shop',
    };
    assert.equal(computeCartLineTotalMinor(baseLine), (80000 + 15000) * 2);
    assert.equal(
      computeCartLineTotalMinor({ ...baseLine, fabricSource: 'shop' }),
      (80000 + 90000 + 15000) * 2,
    );
  });

  await check('মাপের লেবেল: L05 (বাসায় গিয়ে মাপ) সম্পূর্ণ বাদ', () => {
    const labels = [
      measurementModeLabelBn('previous', 2),
      measurementModeLabelBn('new'),
      measurementModeLabelBn('shop'),
    ].join(' ');
    assert.equal(labels.includes('বাসায়'), false);
    assert.ok(measurementModeLabelBn('previous', 2).includes('২'));
    assert.ok(measurementModeLabelBn('shop').includes('দোকানে'));
    assert.ok(measurementModeLabelBn('new').includes('অনলাইনে'));
  });

  await check('ডেলিভারি অপশন: দোকান থেকে ০ এবং বাসায় নমুনা ফি ১২০ টাকা', () => {
    const pickup = DELIVERY_OPTIONS.find((o) => o.method === 'pickup');
    const delivery = DELIVERY_OPTIONS.find((o) => o.method === 'delivery');
    assert.equal(pickup?.feeMinor, 0);
    assert.equal(delivery?.feeMinor, SAMPLE_DELIVERY_FEE_MINOR);
    assert.equal(sanitizeDemoCustomerName('রহিম উদ্দিন (নমুনা)'), 'রহিম উদ্দিন');
  });

  await check('চেকআউট ফর্ম ভ্যালিডেশন: নাম, বাংলা/ইংরেজি মোবাইল, ঠিকানা, তারিখ ও সম্মতি', () => {
    const validDate = defaultRequestedDateIso(7);
    assert.ok(validDate >= todayIsoDhaka());

    const empty = validateCheckoutForm({
      customerName: '',
      customerMobile: '',
      deliveryMethod: 'delivery',
      deliveryAddress: '',
      requestedDate: '2020-01-01',
      confirmed: false,
      minDateIso: '2026-12-24',
    });
    assert.ok(empty.fieldErrors.customerName);
    assert.ok(empty.fieldErrors.customerMobile);
    assert.ok(empty.fieldErrors.deliveryAddress);
    assert.ok(empty.fieldErrors.requestedDate);
    assert.ok(empty.fieldErrors.confirmed);

    const ok = validateCheckoutForm({
      customerName: 'করিম মিয়া',
      customerMobile: '০১৭১১-০০০০১১',
      deliveryMethod: 'pickup',
      deliveryAddress: '',
      requestedDate: '2026-12-31',
      confirmed: true,
      minDateIso: '2026-12-24',
    });
    assert.equal(ok.firstError, null);
    assert.equal(ok.normalizedMobile, '01711000011');
  });

  await check('অর্ডার অনুসন্ধান ইনপুট যাচাই: অতিথির জন্য শেষ ৪ অঙ্ক বা Q-কোড আবশ্যক', () => {
    assert.equal(validateTrackOrderInput('', '0001', false).valid, false);
    assert.equal(validateTrackOrderInput('BT-1001', '12', false).valid, false);
    assert.equal(validateTrackOrderInput('BT-1001', '০০০১', false).valid, true);
    assert.equal(validateTrackOrderInput('BT-1002', 'Q-1', false).valid, true);
    assert.equal(validateTrackOrderInput('BT-1001', '', true).valid, true);
  });

  await check('চেকআউট এন্ড-টু-এন্ড: কোটেশন, ডাবল সাবমিট প্রতিরোধ, ব্যাগ খালি ও অনুসন্ধান বিচ্ছিন্নতা', async () => {
    const [products, fabrics] = await Promise.all([mock.listProducts(), mock.listFabrics()]);
    const p1 = products[0];
    const f1 = fabrics[0];
    assert.ok(p1 && f1);

    await mock.switchDemoRole('guest');
    await mock.addToCart({
      productId: p1.id,
      productNameBn: p1.nameBn,
      category: p1.category,
      wearerId: 'GUEST-SELF',
      wearerNameBn: 'নিজের জন্য',
      qty: 1,
      fabricSource: 'shop',
      fabricId: f1.id,
      fabricNameBn: f1.nameBn,
      fabricYardsPerPiece: p1.requiredFabricYards,
      design: { collar: 'ব্যান্ড কলার' },
      extraFeeMinor: 0,
      stitchingMinor: p1.stitchingMinor,
      fabricMinor: Math.round(f1.pricePerYardMinor * Number.parseFloat(p1.requiredFabricYards)),
      specialNote: '',
      measurementMode: 'shop',
      measurementUnit: 'in',
    });

    const cart = await mock.getCart();
    const pickupQuote = await mock.previewQuote(cart, 'pickup');
    const deliveryQuote = await mock.previewQuote(cart, 'delivery');
    assert.equal(pickupQuote.deliveryMinor, 0);
    assert.equal(deliveryQuote.deliveryMinor, SAMPLE_DELIVERY_FEE_MINOR);
    assert.equal(deliveryQuote.totalMinor - pickupQuote.totalMinor, SAMPLE_DELIVERY_FEE_MINOR);

    const payload = {
      deliveryMethod: 'delivery' as const,
      deliveryAddress: 'ধানমন্ডি ৩২, ঢাকা',
      requestedDate: defaultRequestedDateIso(7),
      customerName: 'অতিথি ক্রেতা',
      customerMobile: '01799000111',
      quoteVersion: deliveryQuote.quoteVersion,
      notes: 'সন্ধ্যায় কল করবেন',
      idempotencyKey: 'checkout-test-idem-1',
    };
    const first = await mock.submitOrderRequest(payload);
    const second = await mock.submitOrderRequest(payload);
    assert.equal(first.id, second.id);
    assert.equal(first.state, 'Requested');
    assert.equal(first.paidMinor, 0);
    assert.equal(first.pieces[0].status, 'PendingMeasurement');
    assert.equal((await mock.getCart()).length, 0);

    // Guest can track own order via quoteVersion, not wrong code
    assert.equal((await mock.trackOrder(first.id, first.quoteVersion))?.id, first.id);
    assert.equal(await mock.trackOrder(first.id, '9999'), null);

    // Signed-in C1 cannot view guest or C2 order
    await mock.switchDemoRole('customer', 'C1');
    assert.equal(await mock.trackOrder(first.id, first.quoteVersion), null);

    await mock.resetDemoData();
  });

  console.log(`\nALL ${passed} CHECKOUT TESTS PASSED`);
}

runCheckoutTests().catch((err) => {
  console.error('CHECKOUT TEST FAILED:', err);
  process.exit(1);
});
