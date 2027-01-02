import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALLOW_SEARCH_INDEXING,
  SEO_CONFIG,
  isLocalOrPreviewUrl,
} from '../lib/seoConfig';
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildFaqPageJsonLd,
  buildLocalBusinessJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildProductJsonLd,
  buildWebSiteJsonLd,
} from '../lib/seo';
import { getPublicFabricsForSeo, getPublicReadymadeForSeo } from '../lib/seoCatalog';
import sitemap from '../app/sitemap';
import robots from '../app/robots';

const ROOT = process.cwd();

function readJpegDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  assert.equal(buf[0], 0xff, `${filePath} missing JPEG SOI`);
  assert.equal(buf[1], 0xd8, `${filePath} missing JPEG SOI`);
  let offset = 2;
  while (offset < buf.length) {
    assert.equal(buf[offset], 0xff, `Invalid JPEG marker at ${offset}`);
    const marker = buf[offset + 1];
    offset += 2;
    if (marker === 0xc0 || marker === 0xc2) {
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      return { width, height };
    }
    const len = buf.readUInt16BE(offset);
    offset += len;
  }
  throw new Error(`No SOF marker found in ${filePath}`);
}

// 1. Verified business identity & no fabricated/legacy locality
assert.ok(SEO_CONFIG.verifiedAreaBn.includes('নারায়ণগঞ্জ'), 'Verified area must cite Narayanganj');
assert.ok(SEO_CONFIG.localityEn.includes('Narayanganj'), 'English locality must cite Narayanganj');
assert.ok(!SEO_CONFIG.localityBn.includes('বাসাবো'), 'No legacy Basabo copy');
assert.ok(!SEO_CONFIG.localityBn.includes('মাদারটেক'), 'No legacy Madartek copy');
assert.ok(!SEO_CONFIG.localityBn.includes('বনশ্রী'), 'No legacy Banasree copy');
assert.equal(SEO_CONFIG.openingHours, null, 'Unverified openingHours must remain null');
assert.equal(SEO_CONFIG.geo, null, 'Unverified geo coordinates must remain null');
for (const b of SEO_CONFIG.branches) {
  assert.equal(b.verified, false, `Branch ${b.id} must remain verified: false`);
  assert.equal(b.geo, null, `Branch ${b.id} geo must remain null`);
  assert.equal(b.openingHours, null, `Branch ${b.id} openingHours must remain null`);
}

// 2. Explicit opt-in indexing safety gate
assert.equal(ALLOW_SEARCH_INDEXING, false, 'Default environment must not allow indexing');
assert.equal(isLocalOrPreviewUrl('http://localhost:3000'), true);
assert.equal(isLocalOrPreviewUrl('https://ais-dev-example.run.app'), true);
assert.equal(isLocalOrPreviewUrl('https://ais-pre-example.run.app'), true);
assert.equal(isLocalOrPreviewUrl('https://demo.vercel.app'), true);

// 3. robots.ts blocks crawling when indexing gate is off
const robotsOut = robots();
const rules = Array.isArray(robotsOut.rules) ? robotsOut.rules : [robotsOut.rules];
assert.equal(rules[0]?.disallow, '/', 'robots.txt must disallow / when indexing gate is off');

// 4. sitemap.ts includes public routes + dynamic records, excludes private routes, zero dupes
const entries = sitemap();
const urls = entries.map((e) => e.url);
assert.equal(new Set(urls).size, urls.length, 'Sitemap URLs must be unique');
assert.ok(urls.some((u) => u.endsWith('/readymade')), 'Sitemap must include /readymade');
assert.ok(urls.some((u) => u.endsWith('/fabrics')), 'Sitemap must include /fabrics');
assert.ok(urls.some((u) => u.endsWith('/custom-tailoring')), 'Sitemap must include /custom-tailoring');

const rmRecords = getPublicReadymadeForSeo();
const fabRecords = getPublicFabricsForSeo();
assert.ok(rmRecords.length >= 20, `Expected >=20 readymade records, got ${rmRecords.length}`);
assert.ok(fabRecords.length >= 10, `Expected >=10 fabric records, got ${fabRecords.length}`);
assert.ok(
  urls.some((u) => u.includes(`/readymade/${encodeURIComponent(rmRecords[0].slug)}`)),
  'Sitemap must include dynamic readymade slugs',
);
assert.ok(
  urls.some((u) => u.includes(`/fabrics/${encodeURIComponent(fabRecords[0].slug)}`)),
  'Sitemap must include dynamic fabric slugs',
);

const forbiddenSegments = [
  '/api/',
  '/login',
  '/account',
  '/admin',
  '/employee',
  '/desk',
  '/cart',
  '/checkout',
  '/commerce-checkout',
  '/confirmation',
  '/track-order',
  '/custom-order',
  '/measure',
  '/forbidden',
  '/offline',
];
for (const u of urls) {
  const pathname = new URL(u).pathname;
  for (const seg of forbiddenSegments) {
    assert.ok(
      !(pathname === seg || pathname.startsWith(`${seg}/`)),
      `Private route leaked into sitemap: ${u}`,
    );
  }
}

// 5. All 6 branded OG preview JPEGs exist and are 1200x630
const expectedOgs = [
  'og-home.jpg',
  'og-readymade.jpg',
  'og-custom-tailoring.jpg',
  'og-fabrics.jpg',
  'og-gallery.jpg',
  'og-default.jpg',
];
for (const file of expectedOgs) {
  const abs = path.join(ROOT, 'public/assets/og', file);
  assert.ok(fs.existsSync(abs), `Missing OG preview image: ${file}`);
  const { width, height } = readJpegDimensions(abs);
  assert.equal(width, 1200, `${file} width must be 1200`);
  assert.equal(height, 630, `${file} height must be 630`);
  const stat = fs.statSync(abs);
  assert.ok(stat.size > 20_000 && stat.size < 250_000, `${file} size unexpected: ${stat.size}`);
}

// 6. Metadata builder defaults to noindex, nofollow when gate is closed & supports absolute OG
const meta = buildPageMetadata({
  title: 'টেস্ট পেজ',
  description: 'বিবরণ',
  path: '/readymade?filter=ignored#top',
  ogImage: SEO_CONFIG.ogImages.readymade,
});
assert.equal(meta.alternates?.canonical, `${SEO_CONFIG.siteUrl}/readymade`);
assert.deepEqual(meta.robots, { index: false, follow: false });

// 7. JSON-LD builders produce clean, honest schemas (no fake offers/ratings/reviews)
const org = buildOrganizationJsonLd();
assert.equal(org['@type'], 'Organization');
const ws = buildWebSiteJsonLd();
assert.equal(ws['@type'], 'WebSite');
const lb = buildLocalBusinessJsonLd() as Record<string, unknown>;
assert.equal(lb['@type'], 'ClothingStore');
assert.equal(
  (lb.address as Record<string, unknown>).addressLocality,
  'Siddhirganj, Narayanganj',
);
assert.equal('aggregateRating' in lb, false, 'Must not fabricate aggregateRating');
assert.equal('openingHours' in lb, false, 'Must not fabricate openingHours');

const prodLd = buildProductJsonLd({
  name: 'Classic Panjabi',
  description: 'Handcrafted cotton panjabi',
  path: '/readymade/classic-panjabi',
  image: '/assets/og/og-readymade.jpg',
}) as Record<string, unknown>;
assert.equal(prodLd['@type'], 'Product');
assert.equal('offers' in prodLd, false, 'Demo Product JSON-LD must omit offers');
assert.equal('aggregateRating' in prodLd, false, 'Demo Product JSON-LD must omit aggregateRating');
assert.equal('review' in prodLd, false, 'Demo Product JSON-LD must omit review');

const bc = buildBreadcrumbJsonLd([
  { name: 'হোম', path: '/' },
  { name: 'কাপড়', path: '/fabrics' },
]);
assert.equal(bc['@type'], 'BreadcrumbList');
assert.equal(bc.itemListElement.length, 2);

const col = buildCollectionPageJsonLd({
  name: 'Fabrics',
  description: 'Fabric archive',
  path: '/fabrics',
  items: [{ name: 'Jamdani', path: '/fabrics/ctf-bd-jamdani' }],
});
assert.equal(col['@type'], 'CollectionPage');

const faq = buildFaqPageJsonLd([{ question: 'Q?', answer: 'A.' }]);
assert.equal(faq['@type'], 'FAQPage');

// 8. Check no legacy Basabo/Madartek/Banasree copy on /contact or /about
for (const file of ['src/app/contact/page.tsx', 'src/app/about/page.tsx']) {
  const txt = fs.readFileSync(path.join(ROOT, file), 'utf8');
  assert.ok(!txt.includes('বাসাবো'), `${file} must not reference বাসাবো`);
  assert.ok(!txt.includes('মাদারটেক'), `${file} must not reference মাদারটেক`);
  assert.ok(!txt.includes('বনশ্রী'), `${file} must not reference বনশ্রী`);
  assert.ok(!txt.includes('পাইনাদী ডরিক মাদানী টাওয়ার'), `${file} must not include excluded tower`);
}

// 9. X-Robots-Tag headers configured in next.config.mjs & ShareButton wired on key surfaces
const nextCfg = fs.readFileSync(path.join(ROOT, 'next.config.mjs'), 'utf8');
assert.ok(nextCfg.includes('X-Robots-Tag'), 'next.config.mjs must configure X-Robots-Tag');
assert.ok(nextCfg.includes('noindex, nofollow'), 'next.config.mjs must emit noindex, nofollow');

for (const file of [
  'src/components/commerce/ReadymadeDetailSection.tsx',
  'src/components/catalog/FabricDetailSection.tsx',
  'src/components/commerce/ReadymadeCatalogSection.tsx',
  'src/components/commerce/CustomTailoringConfigurator.tsx',
]) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  assert.ok(src.includes('../seo/ShareButton'), `${file} must import ../seo/ShareButton`);
}

// 10. Private routes explicitly set noIndex: true
for (const routeFile of [
  'src/app/commerce-checkout/page.tsx',
  'src/app/track-order/page.tsx',
  'src/app/custom-order/page.tsx',
  'src/app/measure/page.tsx',
  'src/app/admin/page.tsx',
  'src/app/employee/page.tsx',
  'src/app/desk/page.tsx',
  'src/app/account/page.tsx',
  'src/app/cart/page.tsx',
  'src/app/checkout/page.tsx',
  'src/app/confirmation/page.tsx',
  'src/app/login/page.tsx',
]) {
  const src = fs.readFileSync(path.join(ROOT, routeFile), 'utf8');
  assert.ok(src.includes('noIndex: true'), `${routeFile} must set noIndex: true`);
}

console.log(
  `phase17Seo.test.ts PASSED (${entries.length} sitemap URLs, ${rmRecords.length} readymade, ${fabRecords.length} fabrics, ${expectedOgs.length} OG JPEGs)`,
);
