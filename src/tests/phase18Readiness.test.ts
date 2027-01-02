import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// 1. Zero external Google Fonts links in layout.tsx & single primary Bengali WOFF2 preload
const layout = read('src/app/layout.tsx');
assert.ok(!layout.includes('fonts.googleapis.com'), 'layout.tsx must not reference fonts.googleapis.com');
assert.ok(!layout.includes('fonts.gstatic.com'), 'layout.tsx must not reference fonts.gstatic.com');
assert.ok(layout.includes('/fonts/hind-siliguri-bengali-400.woff2'), 'layout.tsx should preload primary Bengali WOFF2 font to lock CLS');
assert.ok(!layout.includes('/fonts/hind-siliguri-latin-400.woff2'), 'layout.tsx should not preload secondary latin subset ahead of hero WebP');
assert.ok(read('src/components/catalog/FabricDetailSection.tsx').includes('fabric-detail-skeleton'), 'FabricDetailSection must render a responsive layout-matched skeleton to prevent CLS');

// 2. Self-hosted WOFF2 fonts & SIL OFL license exist
const expectedFonts = [
  'hind-siliguri-bengali-400.woff2',
  'hind-siliguri-latin-400.woff2',
  'hind-siliguri-bengali-500.woff2',
  'hind-siliguri-latin-500.woff2',
  'hind-siliguri-bengali-600.woff2',
  'hind-siliguri-latin-600.woff2',
  'hind-siliguri-bengali-700.woff2',
  'hind-siliguri-latin-700.woff2',
  'inter-latin-400.woff2',
  'noto-serif-bengali-bengali-500.woff2',
  'noto-serif-bengali-latin-500.woff2',
];
for (const file of expectedFonts) {
  const abs = path.join(ROOT, 'public/fonts', file);
  assert.ok(fs.existsSync(abs), `Missing self-hosted font: ${file}`);
  const buf = fs.readFileSync(abs);
  assert.equal(buf.subarray(0, 4).toString('ascii'), 'wOF2', `${file} must have valid WOFF2 header`);
}
assert.ok(
  fs.existsSync(path.join(ROOT, 'public/fonts/LICENSE-OFL.txt')),
  'Missing SIL OFL license notice in public/fonts/',
);

// 3. @font-face declarations present in src/index.css
const css = read('src/index.css');
assert.ok(css.includes("font-family: 'Hind Siliguri'"), 'index.css must declare Hind Siliguri @font-face');
assert.ok(css.includes("font-family: 'Noto Serif Bengali'"), 'index.css must declare Noto Serif Bengali @font-face');
assert.ok(css.includes("font-family: 'Inter'"), 'index.css must declare Inter @font-face');
assert.ok(css.includes('font-display: swap'), 'Self-hosted fonts must use font-display: swap');

// 4. Immutable cache header for /fonts/:path*
const nextCfg = read('next.config.mjs');
assert.ok(nextCfg.includes("source: '/fonts/:path*'"), 'next.config.mjs must cache /fonts/:path*');

// 5. Strictly one semantic <h1> on HomePage
const home = read('src/views/HomePage.tsx');
const h1Matches = home.match(/<h1[\s>]/g) || [];
assert.equal(h1Matches.length, 1, `HomePage must render exactly 1 <h1>, found ${h1Matches.length}`);

// 6. Info page action buttons stay cohesive (zero orphaned ghost CTA buttons)
for (const file of [
  'src/components/info/AboutPageSection.tsx',
  'src/components/info/ContactPageSection.tsx',
  'src/components/info/PolicyPageSection.tsx',
]) {
  const src = read(file);
  assert.ok(!src.includes('variant="ghost"'), `${file} should avoid orphaned ghost button beside secondary buttons`);
}

// 7. Pending verification wording consistency
const infoHelpers = read('src/components/info/infoHelpers.ts');
assert.ok(
  infoHelpers.includes('যাচাইসাপেক্ষ'),
  'infoHelpers.ts address fallback must reflect pending verification status',
);

// 8. Public search indexing remains disabled by default
const seoCfg = read('src/lib/seoConfig.ts');
assert.ok(seoCfg.includes("NEXT_PUBLIC_ALLOW_INDEXING"), 'seoConfig.ts must keep explicit opt-in indexing gate');

console.log(`phase18Readiness.test.ts PASSED (${expectedFonts.length} self-hosted WOFF2 fonts, 1 homepage H1, zero external fonts)`);
