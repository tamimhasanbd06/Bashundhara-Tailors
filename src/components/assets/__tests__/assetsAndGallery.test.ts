import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ASSET_CATEGORY_FILTERS,
  TAILOR_ASSET_MANIFEST,
  getAssetById,
  getAssetsByCategory,
} from '../assetManifest';

async function runAssetsTests() {
  let passed = 0;
  const check = (name: string, fn: () => void) => {
    fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  check('ম্যানিফেস্ট সংখ্যা: ১৪টি পূর্বের ও ২৮টি নতুন কাপড়সহ মোট ৪২টি স্থানীয় অ্যাসেট', () => {
    assert.equal(TAILOR_ASSET_MANIFEST.length, 42);
    const ids = new Set(TAILOR_ASSET_MANIFEST.map((a) => a.id));
    assert.equal(ids.size, TAILOR_ASSET_MANIFEST.length);
  });

  check('প্রতিটি অ্যাসেট ফাইল public/ ফোল্ডারে সত্যিই বিদ্যমান ও বাহ্যিক URL-মুক্ত', () => {
    for (const entry of TAILOR_ASSET_MANIFEST) {
      assert.ok(
        entry.src.startsWith('/assets/tailoring/') || entry.src.startsWith('/assets/fabrics/'),
        `অবৈধ পথ: ${entry.src}`,
      );
      const fullPath = path.join(process.cwd(), 'public', entry.src.replace(/^\//, ''));
      assert.ok(fs.existsSync(fullPath), `ফাইল অনুপস্থিত: ${fullPath}`);
      const stat = fs.statSync(fullPath);
      assert.ok(stat.size > 200, `ফাইল খালি বা অতি ক্ষুদ্র: ${fullPath}`);
      assert.equal(entry.isSample, true);
      assert.ok(entry.altBn.trim().length > 5);
    }
  });

  check('ক্যাটাগরি ছাঁকনি ও getAssetById সঠিকভাবে কাজ করে', () => {
    assert.equal(getAssetsByCategory('all').length, 42);
    const filterKeys = new Set(ASSET_CATEGORY_FILTERS.map((f) => f.key));
    for (const entry of TAILOR_ASSET_MANIFEST) {
      assert.ok(filterKeys.has(entry.category));
    }
    assert.ok(getAssetsByCategory('panjabi').length >= 2);
    assert.ok(getAssetsByCategory('fabric').length >= 32);
    assert.ok(getAssetsByCategory('craft').length >= 3);
    assert.equal(getAssetById('panjabi-forest-cotton')?.category, 'panjabi');
    assert.equal(getAssetById('fab-25-editorial-jamdani')?.category, 'fabric');
    assert.equal(getAssetById('non-existent-id'), undefined);
  });

  check('L05-মুক্ত যাচাই: কোনো অ্যাসেটের শিরোনাম বা বর্ণনায় বাসায় গিয়ে মাপ নেই', () => {
    for (const entry of TAILOR_ASSET_MANIFEST) {
      const text = `${entry.titleBn} ${entry.subtitleBn} ${entry.altBn}`;
      assert.equal(text.includes('বাসায় গিয়ে'), false);
    }
  });

  console.log(`\nALL ${passed} ASSET & GALLERY TESTS PASSED`);
}

runAssetsTests().catch((err) => {
  console.error('ASSET TEST FAILED:', err);
  process.exit(1);
});
