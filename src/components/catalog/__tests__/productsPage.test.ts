import assert from 'node:assert/strict';
import { MockTailorAdapter } from '../../../adapters/mock/MockTailorAdapter';
import { ServiceError } from '../../../domain/types';
import {
  buildCatalogQueryString,
  countActiveCatalogFilters,
  DEFAULT_CATALOG_FILTERS,
  getCatalogSpriteByType,
  isProductOrderable,
  parseCatalogQuery,
  parseMaxWageInput,
} from '../catalogHelpers';

async function runCatalogTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  const mock = new MockTailorAdapter();

  await check('01-অনুসন্ধান (সফল): URL query পার্স ও সিরিয়ালাইজ', () => {
    const parsed = parseCatalogQuery({
      q: 'পাঞ্জাবি',
      category: 'panjabi',
      color: 'গাঢ় সবুজ',
      max: '৮০০',
      sort: 'price_asc',
    });
    assert.equal(parsed.category, 'panjabi');
    assert.equal(parsed.sort, 'price_asc');
    assert.equal(countActiveCatalogFilters(parsed), 4);
    const qs = buildCatalogQueryString(parsed);
    assert.ok(qs.includes('category=panjabi'));
    assert.ok(qs.includes('sort=price_asc'));
    assert.equal(buildCatalogQueryString(DEFAULT_CATALOG_FILTERS), '');
  });

  await check('01-অনুসন্ধান (সীমা/ব্যর্থ): বাংলা/ইংরেজি মজুরি পার্স ও অবৈধ ইনপুট ধরা', () => {
    assert.deepEqual(parseMaxWageInput(''), { minor: null, error: null });
    assert.deepEqual(parseMaxWageInput('৮০০'), { minor: 80000, error: null });
    assert.deepEqual(parseMaxWageInput('1400'), { minor: 140000, error: null });
    const badNeg = parseMaxWageInput('-50');
    assert.equal(badNeg.minor, null);
    assert.ok(badNeg.error);
    const badText = parseMaxWageInput('abc');
    assert.equal(badText.minor, null);
    assert.ok(badText.error);
    const badCat = parseCatalogQuery({ category: 'unknown', sort: 'invalid' });
    assert.equal(badCat.category, '');
    assert.equal(badCat.sort, 'featured');
  });

  await check('02-ফলাফল (সফল): শূন্য ফল থেকে ফিল্টার মুছে সব প্রকাশিত পণ্য ফেরে', async () => {
    await mock.resetDemoData();
    const zeroResult = await mock.listProducts({ query: 'অস্তিত্বহীন-পোশাক-৯৯৯' });
    assert.equal(zeroResult.length, 0);

    const restored = await mock.listProducts({
      category: DEFAULT_CATALOG_FILTERS.category,
      color: DEFAULT_CATALOG_FILTERS.color,
      query: DEFAULT_CATALOG_FILTERS.q,
      maxWageMinor: null,
      sort: DEFAULT_CATALOG_FILTERS.sort,
    });
    assert.equal(restored.length, 16);

    const sortedAsc = await mock.listProducts({ sort: 'price_asc' });
    assert.ok(sortedAsc[0].stitchingMinor <= sortedAsc[sortedAsc.length - 1].stitchingMinor);
  });

  await check('02-ফলাফল (ছবি ও বন্ধ পণ্য): টাইপ মিলিয়ে sprite ও বন্ধ পণ্য অর্ডার অযোগ্য', async () => {
    const products = await mock.listProducts();
    for (const p of products) {
      const sprite = getCatalogSpriteByType(p);
      assert.equal(sprite, p.category);
      assert.equal(isProductOrderable(p), true);
    }
    assert.equal(isProductOrderable({ ...products[0], published: false }), false);
  });

  await check('catalog.list সেবা ত্রুটি: NETWORK ব্যর্থতা স্পষ্ট ধরা পড়ে', async () => {
    mock.simulateNextFailure('NETWORK');
    await assert.rejects(
      () => mock.listProducts(),
      (err: unknown) => err instanceof ServiceError && err.code === 'NETWORK',
    );
  });

  console.log(`\nALL ${passed} CATALOG PRODUCTS TESTS PASSED`);
}

runCatalogTests().catch((err) => {
  console.error('CATALOG PRODUCTS TEST FAILED:', err);
  process.exit(1);
});
