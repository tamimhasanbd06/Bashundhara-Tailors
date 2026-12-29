import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import manifest from '../app/manifest';
import {
  buildMobileNavItems,
  formatMobileBagBadge,
  getBottomNavMode,
  resolveAccountHref,
  resolveMobileNavActiveTab,
} from '../components/shell/bottomNavPolicy';

const ROOT = process.cwd();

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  const sig = buf.subarray(0, 8);
  assert.deepEqual(
    [...sig],
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    `${filePath} must be a valid PNG file`,
  );
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function run() {
  // 1. Mobile bottom navigation visibility policy
  assert.equal(getBottomNavMode('/'), 'standard');
  assert.equal(getBottomNavMode('/readymade'), 'standard');
  assert.equal(getBottomNavMode('/readymade/some-slug'), 'standard');
  assert.equal(getBottomNavMode('/fabrics'), 'standard');
  assert.equal(getBottomNavMode('/cart'), 'standard');
  assert.equal(getBottomNavMode('/account'), 'standard');
  assert.equal(getBottomNavMode('/install'), 'standard');
  assert.equal(getBottomNavMode('/custom-tailoring'), 'custom_steps');
  assert.equal(getBottomNavMode('/login'), 'hidden');
  assert.equal(getBottomNavMode('/login/admin'), 'hidden');
  assert.equal(getBottomNavMode('/checkout'), 'hidden');
  assert.equal(getBottomNavMode('/commerce-checkout'), 'hidden');
  assert.equal(getBottomNavMode('/admin'), 'hidden');
  assert.equal(getBottomNavMode('/employee'), 'hidden');
  assert.equal(getBottomNavMode('/desk'), 'hidden');
  assert.equal(getBottomNavMode('/offline'), 'hidden');

  // 2. Active tab mapping & role-aware account href
  assert.equal(resolveMobileNavActiveTab('/'), 'home');
  assert.equal(resolveMobileNavActiveTab('/readymade/silk-panjabi'), 'readymade');
  assert.equal(resolveMobileNavActiveTab('/products'), null);
  assert.equal(resolveMobileNavActiveTab('/custom-tailoring'), 'tailoring');
  assert.equal(resolveMobileNavActiveTab('/custom-order'), 'tailoring');
  assert.equal(resolveMobileNavActiveTab('/fabrics'), null);
  assert.equal(resolveMobileNavActiveTab('/cart'), 'bag');
  assert.equal(resolveMobileNavActiveTab('/account'), 'account');
  assert.equal(resolveMobileNavActiveTab('/login'), 'account');

  assert.equal(resolveAccountHref('guest'), '/login');
  assert.equal(resolveAccountHref('customer'), '/account');
  assert.equal(resolveAccountHref('owner'), '/admin');
  assert.equal(resolveAccountHref('manager'), '/admin');
  assert.equal(resolveAccountHref('tailor'), '/employee');

  assert.equal(formatMobileBagBadge(0, false, null, 'bn'), null);
  assert.equal(formatMobileBagBadge(3, false, null, 'en'), '3');
  assert.equal(formatMobileBagBadge(3, false, null, 'bn'), '৩');
  assert.equal(formatMobileBagBadge(120, false, null, 'en'), '99+');
  assert.equal(formatMobileBagBadge(120, false, null, 'bn'), '৯৯+');
  assert.equal(formatMobileBagBadge(5, true, null, 'bn'), null);
  assert.equal(formatMobileBagBadge(5, false, 'ERR', 'bn'), '!');

  const navItemsGuest = buildMobileNavItems('guest', 0, false, null);
  const navItemsCustomer = buildMobileNavItems('customer', 2, false, null);
  assert.equal(navItemsGuest.length, 5);
  assert.equal(navItemsCustomer.length, 5);
  assert.equal(navItemsGuest[4].href, '/login');
  assert.equal(navItemsCustomer[4].href, '/account');
  assert.equal(navItemsCustomer[2].compactLabelBn, 'কাস্টম');

  // 3. Web App Manifest contract & icon assets on disk
  const m = manifest();
  assert.equal(m.id, '/');
  assert.equal(m.name, 'Bashundhara Fabrics & Tailors');
  assert.equal(m.short_name, 'Bashundhara');
  assert.equal(m.lang, 'bn');
  assert.equal(m.start_url, '/');
  assert.equal(m.scope, '/');
  assert.equal(m.display, 'standalone');
  assert.equal(m.theme_color, '#0f3d2e');
  assert.equal(m.background_color, '#f5efe6');
  assert.ok(Array.isArray(m.icons) && m.icons.length >= 15, 'Manifest must expose full icon suite');
  assert.ok(Array.isArray(m.shortcuts) && m.shortcuts.length === 5, 'Manifest must expose 5 shortcuts');

  const requiredPurposes = new Set(m.icons.map((i) => i.purpose));
  assert.ok(requiredPurposes.has('any'));
  assert.ok(requiredPurposes.has('maskable'));
  assert.ok(requiredPurposes.has('monochrome'));

  for (const icon of m.icons) {
    const filePath = path.join(ROOT, 'public', icon.src.replace(/^\//, ''));
    assert.ok(fs.existsSync(filePath), `Missing manifest icon: ${icon.src}`);
    const stat = fs.statSync(filePath);
    assert.ok(stat.size > 100, `Icon too small: ${icon.src}`);
    if (typeof icon.sizes === 'string' && /^\d+x\d+$/.test(icon.sizes)) {
      const [ew, eh] = icon.sizes.split('x').map(Number);
      const actual = readPngDimensions(filePath);
      assert.equal(actual.width, ew, `${icon.src} width mismatch`);
      assert.equal(actual.height, eh, `${icon.src} height mismatch`);
    }
  }

  for (const shortcut of m.shortcuts) {
    assert.ok(shortcut.url.startsWith('/'), `Shortcut URL must be same-origin: ${shortcut.url}`);
    for (const icon of shortcut.icons ?? []) {
      const filePath = path.join(ROOT, 'public', icon.src.replace(/^\//, ''));
      assert.ok(fs.existsSync(filePath), `Missing shortcut icon: ${icon.src}`);
      const actual = readPngDimensions(filePath);
      assert.equal(actual.width, 96, `${icon.src} shortcut width must be 96`);
      assert.equal(actual.height, 96, `${icon.src} shortcut height must be 96`);
    }
  }

  const appleIcon = path.join(ROOT, 'public/icons/apple-touch-icon.png');
  assert.ok(fs.existsSync(appleIcon), 'apple-touch-icon.png missing');
  const appleDims = readPngDimensions(appleIcon);
  assert.equal(appleDims.width, 180);
  assert.equal(appleDims.height, 180);
  assert.ok(fs.existsSync(path.join(ROOT, 'public/icons/badge-96x96.png')), 'badge-96x96.png missing');

  // 4. Service Worker syntax & security rules
  const swPath = path.join(ROOT, 'public/sw.js');
  assert.ok(fs.existsSync(swPath), 'public/sw.js must exist');
  const swCode = fs.readFileSync(swPath, 'utf8');
  assert.doesNotThrow(() => new vm.Script(swCode), 'public/sw.js must parse cleanly');

  const mustContain = [
    "BT_SW_VERSION",
    "'/offline'",
    "'/api/auth'",
    "'/api/erp'",
    "'/api/commerce/orders'",
    "'/api/commerce/payments'",
    "'/login'",
    "'/account'",
    "'/admin'",
    "'/employee'",
    "'/desk'",
    "'/commerce-checkout'",
    "'/checkout'",
    "SKIP_WAITING",
    "CLEAR_PUBLIC_CACHES",
    "no-store",
    "private",
    "self.location.origin",
  ];
  for (const token of mustContain) {
    assert.ok(swCode.includes(token), `sw.js missing required safeguard: ${token}`);
  }

  // Verify no deprecated next-pwa dependency
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
  assert.ok(!allDeps['next-pwa'], 'Must not depend on deprecated next-pwa');

  // 5. No direct localStorage usage outside localStorageStore.ts inside new PWA files
  const pwaDir = path.join(ROOT, 'src/components/pwa');
  for (const file of fs.readdirSync(pwaDir)) {
    const content = fs.readFileSync(path.join(pwaDir, file), 'utf8');
    assert.ok(
      !content.includes('window.localStorage') && !content.includes('localStorage.'),
      `Direct localStorage access forbidden in src/components/pwa/${file}`,
    );
  }
  const pwaMgr = fs.readFileSync(path.join(ROOT, 'src/services/pwaManager.ts'), 'utf8');
  assert.ok(
    !pwaMgr.includes('window.localStorage') && !pwaMgr.includes('localStorage.'),
    'Direct localStorage access forbidden in pwaManager.ts',
  );

  // 6. Verify .env.example defines empty VAPID keys (no secrets hardcoded)
  const envExample = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
  assert.ok(envExample.includes('NEXT_PUBLIC_VAPID_PUBLIC_KEY=\n') || envExample.endsWith('NEXT_PUBLIC_VAPID_PUBLIC_KEY='));
  assert.ok(envExample.includes('VAPID_PRIVATE_KEY=\n') || envExample.endsWith('VAPID_PRIVATE_KEY='));
  assert.ok(envExample.includes('VAPID_SUBJECT=\n') || envExample.endsWith('VAPID_SUBJECT='));

  // 7. Verify permanent exclusions not reintroduced in new PWA files
  for (const rel of [
    'src/app/manifest.ts',
    'src/app/install/page.tsx',
    'src/app/offline/page.tsx',
    'src/components/pwa/InstallPageSection.tsx',
    'src/components/pwa/OfflinePageSection.tsx',
    'public/sw.js',
  ]) {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!text.includes('L05'), `Permanent exclusion L05 found in ${rel}`);
    assert.ok(
      !text.includes('পাইনাদী ডরিক মাদানী টাওয়ার'),
      `Permanent exclusion address found in ${rel}`,
    );
  }

  console.log('phase10Pwa.test.ts: PASS (bottom nav policy, manifest, 22 PNG icons, sw.js safeguards, storage hygiene)');
}

run();
