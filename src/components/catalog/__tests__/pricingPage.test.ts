import assert from 'node:assert/strict';
import { MockTailorAdapter } from '../../../adapters/mock/MockTailorAdapter';
import { BRAND_DIRECTORY, toTelHref } from '../../../data/brandDirectory';
import { ServiceError } from '../../../domain/types';
import {
  calculateStitchingEstimate,
  EMBROIDERY_EXTRA_MINOR,
  isEmbroideryApplicable,
  parsePricingQtyInput,
  PRICING_POLICY_NOTES,
} from '../pricingHelpers';

async function runPricingTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  const mock = new MockTailorAdapter();
  await mock.resetDemoData();

  await check('01-তালিকা (নমুনা-তথ্য.json একক উৎস): পাঞ্জাবি ৮০০, জুব্বা ১৪০০, পায়জামা ৪০০ টাকা', async () => {
    const products = await mock.listProducts();
    const p1 = products.find((p) => p.id === 'P1');
    const p2 = products.find((p) => p.id === 'P2');
    const p3 = products.find((p) => p.id === 'P3');
    assert.ok(p1 && p2 && p3);
    assert.equal(p1.stitchingMinor, 80000);
    assert.equal(p2.stitchingMinor, 140000);
    assert.equal(p3.stitchingMinor, 40000);
    assert.equal(isEmbroideryApplicable(p1), true);
    assert.equal(isEmbroideryApplicable(p2), true);
    assert.equal(isEmbroideryApplicable(p3), false);
  });

  await check('02-হিসাব (বাংলা/ইংরেজি পরিমাণ যাচাই): সঠিক পূর্ণসংখ্যা ও অবৈধ ইনপুট ধরা', () => {
    assert.deepEqual(parsePricingQtyInput('১'), { qty: 1, error: null });
    assert.deepEqual(parsePricingQtyInput('12'), { qty: 12, error: null });
    assert.ok(parsePricingQtyInput('').error);
    assert.ok(parsePricingQtyInput('0').error);
    assert.ok(parsePricingQtyInput('-3').error);
    assert.ok(parsePricingQtyInput('2.5').error);
    assert.ok(parsePricingQtyInput('abc').error);
    assert.ok(parsePricingQtyInput('100').error);
  });

  await check('02-হিসাব (গণনা): এমব্রয়ডারিসহ পাঞ্জাবি এবং পায়জামায় এমব্রয়ডারি ০', async () => {
    const products = await mock.listProducts();
    const panjabi = products.find((p) => p.id === 'P1');
    const pajama = products.find((p) => p.id === 'P3');
    const estPanjabi = calculateStitchingEstimate({
      product: panjabi,
      qty: 2,
      includeEmbroidery: true,
    });
    assert.equal(estPanjabi.stitchingTotalMinor, 160000);
    assert.equal(estPanjabi.extraTotalMinor, EMBROIDERY_EXTRA_MINOR * 2);
    assert.equal(estPanjabi.grandTotalMinor, 230000);

    const estPajama = calculateStitchingEstimate({
      product: pajama,
      qty: 3,
      includeEmbroidery: true,
    });
    assert.equal(estPajama.embroideryApplicable, false);
    assert.equal(estPajama.extraTotalMinor, 0);
    assert.equal(estPajama.grandTotalMinor, 120000);
  });

  await check('নীতি নোট (L05 বাদ ও যাচাইসাপেক্ষ অল্টারেশন নোট)', () => {
    const combined = PRICING_POLICY_NOTES.map((n) => `${n.titleBn} ${n.bodyBn}`).join(' ');
    assert.equal(combined.includes('বাসায়'), false);
    assert.ok(combined.includes('অনলাইনে'));
    assert.ok(combined.includes('দোকানে'));
    assert.ok(combined.includes('১ বছর'));
    assert.ok(combined.includes('যাচাইসাপেক্ষ'));
  });

  await check('শাখা ও হটলাইন তালিকা: ৩টি শাখা, সঠিক হটলাইন ও tel: লিংক (J06 চালু নয়)', () => {
    assert.equal(BRAND_DIRECTORY.branches.length, 3);
    assert.equal(BRAND_DIRECTORY.branches[0].hotlinesBn[0], '০১৩০২-৫৪৭০৩৮');
    assert.equal(BRAND_DIRECTORY.branches[1].hotlinesBn[0], '০১৭২১-৮৩৯৮৭৩');
    assert.deepEqual(BRAND_DIRECTORY.branches[2].hotlinesBn, ['০১৩০২-৫৪৭০৩৮', '০১৮৪১-৬৭০৫২২']);
    assert.equal(toTelHref('০১৩০২-৫৪৭০৩৮'), 'tel:+8801302547038');
    assert.equal(toTelHref('০১৭২১-৮৩৯৮৭৩'), 'tel:+8801721839873');
    assert.equal(toTelHref('০১৮৪১-৬৭০৫২২'), 'tel:+8801841670522');
    assert.ok(BRAND_DIRECTORY.facebookPageNoteBn.includes('যাচাইসাপেক্ষ'));
  });

  await check('pricing listProducts সেবা ত্রুটি: NETWORK ব্যর্থতা স্পষ্ট ধরা পড়ে', async () => {
    mock.simulateNextFailure('NETWORK');
    await assert.rejects(
      () => mock.listProducts(),
      (err: unknown) => err instanceof ServiceError && err.code === 'NETWORK',
    );
  });

  console.log(`\nALL ${passed} PRICING & DIRECTORY TESTS PASSED`);
}

runPricingTests().catch((err) => {
  console.error('PRICING & DIRECTORY TEST FAILED:', err);
  process.exit(1);
});
