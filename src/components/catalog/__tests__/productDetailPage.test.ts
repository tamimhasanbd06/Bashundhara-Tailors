import assert from 'node:assert/strict';
import { MockTailorAdapter } from '../../../adapters/mock/MockTailorAdapter';
import { ServiceError } from '../../../domain/types';
import {
  APPROVED_MEASUREMENT_METHODS,
  buildCustomOrderHref,
  buildMeasurementChecklist,
  getDetailSpriteCell,
  isDetailOrderable,
  sanitizeProductSlug,
} from '../productDetailHelpers';

async function runProductDetailTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  const mock = new MockTailorAdapter();
  await mock.resetDemoData();

  await check('01-ছবি (অনুমোদিত ঘর/ফলব্যাক): P1/P2/P3 নিজস্ব ঘর ও P4-এ null ফলব্যাক', async () => {
    const products = await mock.listProducts();
    const p1 = products.find((p) => p.id === 'P1');
    const p2 = products.find((p) => p.id === 'P2');
    const p3 = products.find((p) => p.id === 'P3');
    const p4 = products.find((p) => p.id === 'P4');
    assert.ok(p1 && p2 && p3 && p4);
    assert.equal(getDetailSpriteCell(p1), 'panjabi');
    assert.equal(getDetailSpriteCell(p2), 'jubba');
    assert.equal(getDetailSpriteCell(p3), 'pajama');
    assert.equal(getDetailSpriteCell(p4), null);
    assert.equal(getDetailSpriteCell({ ...p1, category: 'jubba' }), null);
  });

  await check('02-বিবরণ (মাপের-ছক.json একক উৎস): প্রতিটি ধরনের আবশ্যিক/ঐচ্ছিক মাপ সঠিক', async () => {
    const panjabiTpl = await mock.getMeasurementTemplate('panjabi');
    const jubbaTpl = await mock.getMeasurementTemplate('jubba');
    const pajamaTpl = await mock.getMeasurementTemplate('pajama');

    const panjabi = buildMeasurementChecklist(panjabiTpl);
    assert.equal(panjabi.totalCount, 8);
    assert.deepEqual(panjabi.requiredLabels, ['লম্বা', 'বুক', 'পেট']);
    assert.equal(panjabi.optionalLabels.length, 5);

    const jubba = buildMeasurementChecklist(jubbaTpl);
    assert.equal(jubba.totalCount, 7);
    assert.deepEqual(jubba.requiredLabels, ['লম্বা', 'বুক', 'কাঁধ']);
    assert.equal(jubba.optionalLabels.length, 4);

    const pajama = buildMeasurementChecklist(pajamaTpl);
    assert.equal(pajama.totalCount, 5);
    assert.deepEqual(pajama.requiredLabels, ['কোমর', 'হিপ', 'লম্বা']);
    assert.equal(pajama.optionalLabels.length, 2);
  });

  await check('02-বিবরণ (নমুনা-তথ্য.json মজুরি): পাঞ্জাবি ৮০০, জুব্বা ১৪০০, পায়জামা ৪০০ টাকা', async () => {
    const p1 = await mock.getProductBySlug('classic-emerald-panjabi');
    const p2 = await mock.getProductBySlug('royal-ivory-jubba');
    const p3 = await mock.getProductBySlug('tailored-cotton-pajama');
    assert.equal(p1?.stitchingMinor, 80000);
    assert.equal(p2?.stitchingMinor, 140000);
    assert.equal(p3?.stitchingMinor, 40000);
  });

  await check('03-করণীয় (L05 বাদ ও অর্ডার গার্ড): কেবল ২টি মাপ পদ্ধতি এবং বন্ধ পণ্যে অর্ডার বন্ধ', async () => {
    assert.equal(APPROVED_MEASUREMENT_METHODS.length, 2);
    assert.deepEqual(
      APPROVED_MEASUREMENT_METHODS.map((m) => m.id),
      ['online', 'shop'],
    );
    const joined = APPROVED_MEASUREMENT_METHODS.map((m) => `${m.titleBn} ${m.descBn}`).join(' ');
    assert.equal(joined.includes('বাসায়'), false);

    const p1 = await mock.getProductBySlug('classic-emerald-panjabi');
    assert.ok(p1);
    assert.equal(isDetailOrderable(p1), true);
    assert.equal(isDetailOrderable({ ...p1, published: false }), false);
    assert.equal(isDetailOrderable(null), false);
    assert.equal(buildCustomOrderHref(p1), '/custom-order?productId=P1');
  });

  await check('৪০৪ (অস্তিত্বহীন বা খালি slug): নিরাপদে null ফেরত', async () => {
    assert.equal(sanitizeProductSlug('  classic-emerald-panjabi  '), 'classic-emerald-panjabi');
    const missing = await mock.getProductBySlug('no-such-product-999');
    assert.equal(missing, null);
  });

  await check('getProductBySlug সেবা ত্রুটি: NETWORK ব্যর্থতা স্পষ্ট ধরা পড়ে', async () => {
    mock.simulateNextFailure('NETWORK');
    await assert.rejects(
      () => mock.getProductBySlug('classic-emerald-panjabi'),
      (err: unknown) => err instanceof ServiceError && err.code === 'NETWORK',
    );
  });

  console.log(`\nALL ${passed} PRODUCT DETAIL TESTS PASSED`);
}

runProductDetailTests().catch((err) => {
  console.error('PRODUCT DETAIL TEST FAILED:', err);
  process.exit(1);
});
