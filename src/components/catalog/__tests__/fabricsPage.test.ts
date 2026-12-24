import assert from 'node:assert/strict';
import { MockTailorAdapter } from '../../../adapters/mock/MockTailorAdapter';
import { ServiceError } from '../../../domain/types';
import {
  buildCustomerFabricHref,
  buildFabricQueryString,
  buildShopFabricHref,
  FABRIC_RETAIL_POLICY_NOTES,
  getCatalogFabricSpriteCell,
  isFabricAvailable,
  parseFabricColorQuery,
} from '../fabricsHelpers';

async function runFabricsTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  const mock = new MockTailorAdapter();
  await mock.resetDemoData();

  await check('01-কাপড়ের-কার্ড (৪র্থ ঘর কেবল F1): F1-এ fabric ও অন্য কাপড়ে null ফলব্যাক', async () => {
    const fabrics = await mock.listFabrics();
    const f1 = fabrics.find((f) => f.id === 'F1');
    const f2 = fabrics.find((f) => f.id === 'F2');
    const f3 = fabrics.find((f) => f.id === 'F3');
    const f4 = fabrics.find((f) => f.id === 'F4');
    assert.ok(f1 && f2 && f3 && f4);
    assert.equal(getCatalogFabricSpriteCell(f1), 'fabric');
    assert.equal(getCatalogFabricSpriteCell(f2), null);
    assert.equal(getCatalogFabricSpriteCell(f3), null);
    assert.equal(getCatalogFabricSpriteCell(f4), null);
  });

  await check('01-কাপড়ের-কার্ড (নমুনা-তথ্য.json একক উৎস): F1 দর ২৮০৳ ও প্রাপ্য ৭৫ গজ এবং ক্রয়মূল্য গোপন', async () => {
    const fabrics = await mock.listFabrics();
    const f1 = fabrics.find((f) => f.id === 'F1');
    assert.ok(f1);
    assert.equal(f1.pricePerYardMinor, 28000);
    assert.equal(f1.availableYards, '75');
    assert.equal(f1.reservedYards, '25');
    assert.equal('purchaseRateMinor' in f1, false);
  });

  await check('রং ফিল্টার ও URL query: অনুমোদিত রং সিঙ্ক ও অজানা রঙে খালি', async () => {
    assert.equal(parseFabricColorQuery({ color: 'গাঢ় সবুজ' }), 'গাঢ় সবুজ');
    assert.equal(parseFabricColorQuery({ color: 'বেগুনি-অজানা' }), '');
    assert.equal(buildFabricQueryString(''), '');
    assert.ok(buildFabricQueryString('আইভরি').includes('color='));

    const filtered = await mock.listFabrics('গাঢ় সবুজ');
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].id, 'F1');

    const none = await mock.listFabrics('অজানা রং');
    assert.equal(none.length, 0);
  });

  await check('স্টক ও প্রকাশনা গার্ড: শূন্য মজুত বা অপ্রকাশিত কাপড় অর্ডার অযোগ্য', async () => {
    const [f1] = await mock.listFabrics('গাঢ় সবুজ');
    assert.ok(f1);
    assert.equal(isFabricAvailable(f1), true);
    assert.equal(isFabricAvailable({ ...f1, availableYards: '0' }), false);
    assert.equal(isFabricAvailable({ ...f1, published: false }), false);
    assert.equal(buildShopFabricHref(f1), '/custom-order?fabricId=F1');
  });

  await check('02-খুচরা-বিক্রি ও L05 বাদ: নিজের কাপড়ের লিংক ও কেবল ২টি অনুমোদিত মাপ পদ্ধতি', () => {
    assert.equal(buildCustomerFabricHref(), '/custom-order?source=customer');
    const policyText = FABRIC_RETAIL_POLICY_NOTES.map((n) => `${n.titleBn} ${n.descBn}`).join(' ');
    assert.equal(policyText.includes('বাসায়'), false);
    assert.ok(policyText.includes('অনলাইনে'));
    assert.ok(policyText.includes('দোকানে'));
  });

  await check('listFabrics সেবা ত্রুটি: NETWORK ব্যর্থতা স্পষ্ট ধরা পড়ে', async () => {
    mock.simulateNextFailure('NETWORK');
    await assert.rejects(
      () => mock.listFabrics(),
      (err: unknown) => err instanceof ServiceError && err.code === 'NETWORK',
    );
  });

  console.log(`\nALL ${passed} FABRICS CATALOG TESTS PASSED`);
}

runFabricsTests().catch((err) => {
  console.error('FABRICS CATALOG TEST FAILED:', err);
  process.exit(1);
});
