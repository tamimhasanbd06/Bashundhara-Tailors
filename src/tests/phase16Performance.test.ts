import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function read(rel: string): string {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function size(rel: string): number {
  return fs.statSync(path.join(ROOT, rel)).size;
}

function run(name: string, fn: () => void) {
  fn();
  console.log(`PASS • ${name}`);
}

run('Optimized WebP companions exist and are >85% smaller than protected originals', () => {
  const checks: Array<[string, string]> = [
    ['public/assets/aistudio/image_2e2ac560.png', 'public/assets/optimized/hero-banner-1440.webp'],
    ['public/assets/aistudio/image_2e2ac560.png', 'public/assets/optimized/hero-banner-768.webp'],
    ['public/assets/aistudio/______-____989d9f1c.png', 'public/assets/optimized/category-sprite-800.webp'],
    ['public/assets/aistudio/______-____989d9f1c.png', 'public/assets/optimized/category-sprite-480.webp'],
    ['public/assets/aistudio/________fa32c63b.png', 'public/assets/optimized/hero-secondary-1200.webp'],
    ['public/assets/aistudio/________fa32c63b.png', 'public/assets/optimized/hero-secondary-640.webp'],
  ];
  for (const [orig, opt] of checks) {
    assert.equal(fs.existsSync(path.join(ROOT, orig)), true, `Missing original ${orig}`);
    assert.equal(fs.existsSync(path.join(ROOT, opt)), true, `Missing optimized ${opt}`);
    const ratio = size(opt) / size(orig);
    assert.ok(ratio < 0.15, `Expected ${opt} < 15% of ${orig}, got ${(ratio * 100).toFixed(1)}%`);
  }
});

run('Phase 15C translation gaps are localized in Bengali and English', () => {
  const ct = read('src/components/commerce/CustomTailoringConfigurator.tsx');
  assert.match(ct, /currentTemplate\?\.fields\.find\(\(f\) => f\.key === k\)/);
  assert.match(ct, /তথ্য|ইঞ্চি|সেমি/);
  assert.doesNotMatch(ct, /\{k\}:\s*\{formatInchesForUnit\(v, unit\)\}\s*\{unit\}/);

  const charts = read('src/components/demo/DashboardAnalyticsCharts.tsx');
  assert.match(charts, /custom:\s*\{\s*bn:\s*'কাস্টম',\s*en:\s*'Custom'\s*\}/);
  assert.doesNotMatch(charts, /label:\s*key\.toUpperCase\(\)/);
  assert.match(charts, /\}, \[items, locale\]\);/);

  const overview = read('src/components/demo/DemoLiveOverviewPanel.tsx');
  assert.match(overview, /SIMULATED_SUCCESS:/);
  assert.match(overview, /সিমুলেটেড পরিশোধিত/);
});

run('Route splitting, dynamic imports, and CLS skeletons are configured', () => {
  assert.match(read('src/components/LayoutShell.tsx'), /dynamic\(/);
  assert.match(read('src/views/CatalogPages.tsx'), /dynamic\(/);
  assert.match(read('src/components/demo/RoleOverviewStrip.tsx'), /dynamic\(/);
  assert.match(read('src/components/demo/DemoLiveOverviewPanel.tsx'), /dynamic\(/);
  assert.match(read('src/components/admin/AdminDashboardSection.tsx'), /dynamic\(/);
  assert.match(read('src/components/commerce/CustomTailoringConfigurator.tsx'), /min-h-\[540px\]/);
  assert.match(read('src/components/catalog/ProductDetailPageSection.tsx'), /min-h-\[75vh\]/);
  assert.match(read('src/components/catalog/FabricsPageSection.tsx'), /min-h-\[680px\]/);
});

run('HomePage uses responsive WebP hero with fetchPriority=high and CSS sprite uses WebP', () => {
  const home = read('src/views/HomePage.tsx');
  assert.match(home, /HERO_PRIMARY_BANNER_WEBP_DESKTOP/);
  assert.match(home, /HERO_PRIMARY_BANNER_WEBP_MOBILE/);
  assert.match(home, /fetchPriority="high"/);
  const css = read('src/index.css');
  assert.match(css, /category-sprite-800\.webp/);
  assert.match(css, /\.group:hover \.bt-img-zoom \{\s*will-change:\s*transform;/);
});

run('next.config.mjs and sw.js preserve deployment exclusions and private API bypass', () => {
  const cfg = read('next.config.mjs');
  assert.match(cfg, /compress:\s*true/);
  assert.match(cfg, /poweredByHeader:\s*false/);
  assert.match(cfg, /optimizePackageImports:\s*\['lucide-react'\]/);
  assert.match(cfg, /outputFileTracingExcludes/);
  assert.match(cfg, /review-download/);
  assert.match(cfg, /\/assets\/optimized\/:path\*/);

  const sw = read('public/sw.js');
  assert.match(sw, /BT_SW_VERSION\s*=\s*'1\.1\.1'/);
  assert.match(sw, /request\.destination === 'font'/);
  assert.match(sw, /\/api\/commerce\/payments/);
  assert.match(sw, /\/api\/auth/);
});

console.log('\nALL PHASE 16 PERFORMANCE REGRESSION TESTS PASSED');
