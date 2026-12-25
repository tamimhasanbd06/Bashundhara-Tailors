import assert from 'node:assert/strict';
import { MockTailorAdapter } from '../../../adapters/mock/MockTailorAdapter';
import { BRAND_DIRECTORY, toTelHref } from '../../../data/brandDirectory';
import {
  FAQ_TOPICS,
  POLICY_NAV_LINKS,
  filterFaqs,
  getApprovedMeasurementNoteBn,
  getUniqueHotlines,
  getVisibleSiteContactRows,
} from '../infoHelpers';

async function runInfoPagesTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  const mock = new MockTailorAdapter();
  await mock.resetDemoData();

  await check('BRAND_DIRECTORY: ৩টি অনুমোদিত শাখা, অনন্য হটলাইন ও যাচাইসাপেক্ষ Facebook নোট', () => {
    assert.equal(BRAND_DIRECTORY.branches.length, 3);
    assert.ok(BRAND_DIRECTORY.facebookPageNoteBn.includes('যাচাইসাপেক্ষ'));
    const hotlines = getUniqueHotlines(BRAND_DIRECTORY.branches);
    assert.equal(hotlines.length, 3);
    assert.deepEqual(
      hotlines.map((h) => h.href),
      ['tel:+8801302547038', 'tel:+8801721839873', 'tel:+8801841670522'],
    );
    assert.equal(toTelHref('০১৩০২-৫৪৭০৩৮'), 'tel:+8801302547038');
    assert.equal(toTelHref(''), '#');
  });

  await check('সাইট যোগাযোগ সারি: অনুপস্থিত মান কল্পনা না করে সৎ ফলব্যাক ও ইমেইল লুকানো', () => {
    const nullRows = getVisibleSiteContactRows(null);
    assert.equal(nullRows.length, 4);
    assert.equal(nullRows.every((r) => !r.verified), true);
    assert.equal(nullRows.some((r) => r.key === 'email'), false);

    const populatedRows = getVisibleSiteContactRows({
      brandName: 'বসুন্ধরা টেইলার্স',
      tagline: 'আপনার মাপে, আপনার পছন্দে',
      isDemo: true,
      demoNotice: 'ডেমো',
      address: 'ঢাকা',
      hours: 'সকাল ১০টা – রাত ৯টা',
      weeklyOff: 'শুক্রবার',
      phone: '01302-547038',
      email: 'info@example.com',
      mapVerified: false,
    });
    assert.equal(populatedRows.length, 5);
    assert.equal(populatedRows.every((r) => r.verified), true);
    assert.equal(populatedRows.find((r) => r.key === 'phone')?.href, 'tel:+8801302547038');
    assert.equal(populatedRows.find((r) => r.key === 'email')?.href, 'mailto:info@example.com');
  });

  await check('L05-মুক্ত নীতি: মাপ পদ্ধতি নোটে কেবল অনলাইন ও দোকানের পথ', () => {
    const note = getApprovedMeasurementNoteBn();
    assert.equal(note.includes('বাসায়'), false);
    assert.ok(note.includes('অনলাইনে'));
    assert.ok(note.includes('দোকানে'));
  });

  await check('প্রশ্নোত্তর ছাঁকনি ও অনুসন্ধান: বিষয়, বাংলা শব্দ ও শূন্য ফলাফল', async () => {
    const faqs = await mock.listFaqs();
    assert.equal(faqs.length, 5);
    assert.equal(filterFaqs(faqs, 'all', '').length, 5);
    assert.equal(filterFaqs(faqs, 'measurement', '').length, 2);
    assert.equal(filterFaqs(faqs, 'pricing', '').length, 1);
    assert.equal(filterFaqs(faqs, 'all', 'কাপড়').length >= 2, true);
    assert.equal(filterFaqs(faqs, 'delivery', 'অসম্ভবশব্দ').length, 0);

    const validTopics = new Set(FAQ_TOPICS.map((t) => t.key));
    for (const item of faqs) {
      assert.ok(validTopics.has(item.topic));
    }
  });

  await check('প্রশ্নোত্তর L05 যাচাই: বাসায় গিয়ে মাপ নেওয়ার সেবা নেই বলে স্পষ্ট উল্লেখ', async () => {
    const faqs = await mock.listFaqs();
    const measureFaq = faqs.find((f) => f.questionBn.includes('মাপ'));
    assert.ok(measureFaq);
    assert.ok(measureFaq.answerBn.includes('অনলাইনে'));
    assert.ok(measureFaq.answerBn.includes('দোকানে'));
    assert.ok(measureFaq.answerBn.includes('সেবা নেই'));
  });

  await check('নীতিমালা পাতা: ৩টি খসড়া নীতিমালা লোড ও অজানা স্লাগে null ফেরত', async () => {
    assert.equal(POLICY_NAV_LINKS.length, 3);
    for (const link of POLICY_NAV_LINKS) {
      const doc = await mock.getPolicy(link.slug);
      assert.ok(doc);
      assert.equal(doc.status, 'draft');
      assert.ok(doc.sections.length >= 2);
    }
    const missing = await mock.getPolicy('unknown-slug' as 'terms');
    assert.equal(missing, null);
  });

  console.log(`\nALL ${passed} INFO PAGES TESTS PASSED`);
}

runInfoPagesTests().catch((err) => {
  console.error('INFO PAGES TEST FAILED:', err);
  process.exit(1);
});
