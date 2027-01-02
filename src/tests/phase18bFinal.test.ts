import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { findFabricBySlugForSeo, findReadymadeBySlugForSeo } from '../lib/seoCatalog';
import { ALLOW_SEARCH_INDEXING } from '../lib/seoConfig';

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// 1. Mobile LCP recovery: desktop-only workflow images must be lazy-loaded so React/Next does not HTTP-preload them ahead of hero WebP
const home = read('src/views/HomePage.tsx');
const panjabiIdx = home.indexOf('panjabi-forest-cotton.jpg');
const cuttingIdx = home.indexOf('workshop-cutting-table.jpg');
assert.ok(panjabiIdx > 0 && cuttingIdx > 0, 'Desktop workflow images must exist in HomePage.tsx');
assert.ok(
  home.slice(panjabiIdx, panjabiIdx + 220).includes('loading="lazy"'),
  'Desktop-only panjabi-forest-cotton.jpg must use loading="lazy" to avoid mobile preload competition',
);
assert.ok(
  home.slice(cuttingIdx, cuttingIdx + 220).includes('loading="lazy"'),
  'Desktop-only workshop-cutting-table.jpg must use loading="lazy" to avoid mobile preload competition',
);

// 2. Metric-compatible font fallback descriptors present in src/index.css
const css = read('src/index.css');
assert.ok(css.includes("font-family: 'Hind Siliguri Fallback'"), 'index.css must declare Hind Siliguri Fallback');
assert.ok(css.includes("font-family: 'Noto Serif Bengali Fallback'"), 'index.css must declare Noto Serif Bengali Fallback');
assert.ok(css.includes('ascent-override:') && css.includes('descent-override:') && css.includes('size-adjust:'), 'Fallback @font-face must include metric overrides');

// 3. Fragile hardcoded large min-heights replaced with responsive skeletons
const fabDetail = read('src/components/catalog/FabricDetailSection.tsx');
assert.ok(!fabDetail.includes('min-h-[1150px]'), 'FabricDetailSection must not use rigid min-h-[1150px]');
assert.ok(fabDetail.includes('data-testid="fabric-detail-skeleton"'), 'FabricDetailSection must render responsive skeleton');

const catalogPages = read('src/views/CatalogPages.tsx');
assert.ok(!catalogPages.includes('min-h-[1120px]'), 'CatalogPages SectionFallback must not use rigid min-h-[1120px]');
assert.ok(catalogPages.includes('data-testid="catalog-section-skeleton"'), 'CatalogPages must render responsive grid skeleton');

const fabricsSection = read('src/components/catalog/FabricsPageSection.tsx');
assert.ok(!fabricsSection.includes('min-h-[960px]'), 'FabricsPageSection must not wrap grid in rigid min-h-[960px]');
assert.ok(fabricsSection.includes('data-testid="fabrics-grid-skeleton"'), 'FabricsPageSection must render responsive grid skeleton');

const checkout = read('src/components/commerce/CommerceCheckoutSection.tsx');
assert.ok(!checkout.includes('min-h-[820px]'), 'CommerceCheckoutSection must not use rigid min-h-[820px]');
assert.ok(checkout.includes('data-testid="checkout-summary-skeleton"'), 'CommerceCheckoutSection must render responsive summary skeleton');

// 4. Invalid dynamic slugs trigger real Next.js notFound() HTTP 404
for (const routeFile of [
  'src/app/readymade/[slug]/page.tsx',
  'src/app/fabrics/[slug]/page.tsx',
  'src/app/products/[slug]/page.tsx',
]) {
  const src = read(routeFile);
  assert.ok(src.includes("from 'next/navigation'"), `${routeFile} must import from next/navigation`);
  assert.ok(src.includes('notFound()'), `${routeFile} must call notFound() when record is missing`);
}

// 5. Fabric SEO lookup matches id, code, and slugified name_en; nonexistent returns null
assert.ok(findFabricBySlugForSeo('CTF-BD-JAMDANI'), 'findFabricBySlugForSeo must match ID');
assert.ok(findFabricBySlugForSeo('ctf-bd-jamdani'), 'findFabricBySlugForSeo must be case-insensitive');
assert.equal(findFabricBySlugForSeo('does-not-exist-xyz'), null);
assert.equal(findReadymadeBySlugForSeo('does-not-exist-xyz'), null);

// 6. ClientAppShell never wraps children in a blocking Suspense fallback (prevents hero preload deferral & 200-status 404s)
const shell = read('src/components/ClientAppShell.tsx');
assert.ok(!shell.includes('<Suspense'), 'ClientAppShell must not wrap children in a root Suspense fallback');
const appCtx = read('src/state/AppContext.tsx');
assert.ok(appCtx.includes('function SearchParamsSync'), 'AppContext must isolate useSearchParams inside SearchParamsSync');
assert.ok(!fs.existsSync(path.join(ROOT, 'src/app/loading.tsx')), 'Root src/app/loading.tsx must be absent so dynamic notFound() emits true HTTP 404');
assert.ok(read('src/components/catalog/ProductsPageSection.tsx').includes('data-testid="products-grid-skeleton"'), 'ProductsPageSection must render responsive grid skeleton');

// 7. Zero external font URLs, strictly 1 homepage H1, indexing gate off by default
const layout = read('src/app/layout.tsx');
assert.ok(!layout.includes('fonts.googleapis.com') && !layout.includes('fonts.gstatic.com'));
assert.equal((home.match(/<h1[\s>]/g) || []).length, 1, 'HomePage must have exactly 1 <h1>');
assert.equal(ALLOW_SEARCH_INDEXING, false, 'Indexing gate must remain false by default');

console.log('phase18bFinal.test.ts PASSED (lazy desktop cards, non-blocking SSR shell, font fallback metrics, responsive skeletons, dynamic 404s)');
