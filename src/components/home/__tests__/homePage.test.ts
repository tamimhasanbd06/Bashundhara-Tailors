import assert from 'node:assert/strict';
import { MockTailorAdapter } from '../../../adapters/mock/MockTailorAdapter';
import { ServiceError } from '../../../domain/types';
import {
  buildHomeFaqs,
  getApprovedReviews,
  getFabricSpriteCell,
  getProductSpriteCell,
  hasVerifiedShopLocation,
  HERO_BANNER_SRC,
  HOME_CATEGORY_CARDS,
  HOME_ORDER_STEPS,
  PRODUCT_SPRITE_SRC,
  selectFeaturedProducts,
} from '../homeHelpers';

async function runHomeTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  const mock = new MockTailorAdapter();

  await check('01-ব্যানার ও অ্যাসেট পথ: অনুমোদিত প্রচ্ছদ.png ও পণ্যের-ছবি.png', () => {
    assert.equal(HERO_BANNER_SRC, '/assets/aistudio/________fa32c63b.png');
    assert.equal(PRODUCT_SPRITE_SRC, '/assets/aistudio/______-____989d9f1c.png');
    assert.deepEqual(
      HOME_CATEGORY_CARDS.map((c) => c.sprite),
      ['panjabi', 'jubba', 'pajama'],
    );
  });

  await check('03-নির্বাচিত-ডিজাইন: সর্বোচ্চ ৪টি প্রকাশিত পণ্য ও অনুপস্থিত ঘরে null (ছবি আসছে)', async () => {
    await mock.resetDemoData();
    const products = await mock.listProducts();
    const withUnpublished = [
      { ...products[0], id: 'PX', published: false },
      ...products,
      { ...products[0], id: 'P5', published: true },
    ];
    const featured = selectFeaturedProducts(withUnpublished, 4);
    assert.equal(featured.length, 4);
    assert.equal(featured.every((p) => p.published), true);
    assert.equal(getProductSpriteCell(products[0]), 'panjabi');
    assert.equal(getProductSpriteCell(products[1]), 'jubba');
    assert.equal(getProductSpriteCell(products[2]), 'pajama');
    assert.equal(getProductSpriteCell(products[3]), null);
  });

  await check('05-কাপড়ের-সংগ্রহ: চতুর্থ ঘরের সবুজ বুনন কেবল F1-এর জন্য', async () => {
    const fabrics = await mock.listFabrics();
    assert.equal(getFabricSpriteCell(fabrics[0]), 'fabric');
    assert.equal(getFabricSpriteCell(fabrics[1]), null);
  });

  await check('06-অর্ডারের-ধাপ: ৪ ধাপ ও L05 (বাসায় গিয়ে মাপ) সম্পূর্ণ বাদ', () => {
    assert.equal(HOME_ORDER_STEPS.length, 4);
    const hasL05 = HOME_ORDER_STEPS.some((s) => s.descBn.includes('বাসায়') || s.titleBn.includes('বাসায়'));
    assert.equal(hasL05, false);
  });

  await check('09-মতামত: যাচাই ও সম্মতি ছাড়া কোনো মতামত দেখানো হয় না', () => {
    assert.deepEqual(getApprovedReviews([]), []);
    const filtered = getApprovedReviews([
      { id: '1', authorBn: 'ক', textBn: 'অসমর্থিত', verified: false, consented: true, published: true },
      { id: '2', authorBn: 'খ', textBn: 'সম্মতিহীন', verified: true, consented: false, published: true },
      { id: '3', authorBn: 'গ', textBn: 'সঠিক', verified: true, consented: true, published: true },
    ]);
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].id, '3');
  });

  await check('10-দোকানের-ঠিকানা ও ১১-প্রশ্ন: যাচাইহীন ঠিকানা লুকানো ও আবশ্যিক প্রশ্ন', async () => {
    const site = await mock.getSiteInfo();
    assert.equal(hasVerifiedShopLocation(site), false);
    assert.equal(
      hasVerifiedShopLocation({ ...site, mapVerified: true, address: 'ঢাকা' }),
      true,
    );
    const faqs = buildHomeFaqs(await mock.listFaqs());
    assert.equal(faqs.length, 2);
    assert.equal(faqs[0].questionBn, 'নিজের কাপড় দেওয়া যাবে?');
    assert.equal(faqs[1].questionBn, 'আগের মাপ কোথায় পাব?');
    assert.equal(faqs[1].answerBn, 'প্রবেশ করে আমার মাপ খুলুন।');
  });

  await check('home.read সেবা ত্রুটি: NETWORK ব্যর্থতা স্পষ্ট ধরা পড়ে', async () => {
    mock.simulateNextFailure('NETWORK');
    await assert.rejects(
      () => mock.listProducts(),
      (err: unknown) => err instanceof ServiceError && err.code === 'NETWORK',
    );
  });

  console.log(`\nALL ${passed} HOMEPAGE TESTS PASSED`);
}

runHomeTests().catch((err) => {
  console.error('HOMEPAGE TEST FAILED:', err);
  process.exit(1);
});
