import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {
  clearCustomTailoringDraft,
  getCustomTailoringDraft,
  saveCustomTailoringDraft,
} from '../services/commerceClient';
import { readStorageJson, resetMemoryStorageForTests, STORAGE_KEYS } from '../services/localStorageStore';
import { BT_PWA_VERSION } from '../services/pwaManager';

const ROOT = process.cwd();

function read(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function run() {
  // 1. Static guard: critical data loaders must NEVER depend on locale
  const loaderFiles: Array<{ file: string; forbiddenPatterns: RegExp[] }> = [
    {
      file: 'src/components/commerce/CustomTailoringConfigurator.tsx',
      forbiddenPatterns: [
        /\}, \[locale\]\);/,
        /measurementProfileId,\s*\n\s*qty,\s*\n\s*locale,/,
      ],
    },
    {
      file: 'src/components/commerce/ReadymadeDetailSection.tsx',
      forbiddenPatterns: [/\}, \[slug,\s*locale\]\);/],
    },
    {
      file: 'src/components/commerce/ReadymadeCatalogSection.tsx',
      forbiddenPatterns: [
        /\}, \[locale\]\);/,
        /\}, \[quickSlug,\s*locale/,
      ],
    },
    {
      file: 'src/components/catalog/FabricDetailSection.tsx',
      forbiddenPatterns: [/\}, \[slug,\s*locale\]\);/],
    },
    {
      file: 'src/components/commerce/CommerceCheckoutSection.tsx',
      forbiddenPatterns: [/\}, \[payload,\s*deliveryMethod,\s*appliedCoupon,\s*locale\]\);/],
    },
    {
      file: 'src/components/demo/DemoDbProvider.tsx',
      forbiddenPatterns: [
        /\}, \[locale\]\);/,
        /\}, \[checkCycleAndRefresh,\s*locale,/,
        /\}, \[route\.path,\s*ready,\s*locale,/,
      ],
    },
    {
      file: 'src/components/erp/ErpWorkspace.tsx',
      forbiddenPatterns: [/\}, \[locale,\s*payInvoice\]\);/],
    },
    {
      file: 'src/components/account/CustomerServerPanel.tsx',
      forbiddenPatterns: [/\}, \[locale\]\);/],
    },
    {
      file: 'src/components/commerce/AdminCommerceTab.tsx',
      forbiddenPatterns: [/\}, \[locale\]\);/],
    },
  ];

  for (const entry of loaderFiles) {
    const content = read(entry.file);
    for (const pattern of entry.forbiddenPatterns) {
      assert.ok(
        !pattern.test(content),
        `Forbidden locale-coupled loader dependency found in ${entry.file}: ${pattern}`,
      );
    }
  }

  // 2. CustomTailoringConfigurator init guard exists
  const ct = read('src/components/commerce/CustomTailoringConfigurator.tsx');
  assert.ok(
    ct.includes('initializedRef.current'),
    'CustomTailoringConfigurator must guard one-time catalog/draft initialization with initializedRef',
  );

  // 3. Language-switch draft & measurement privacy preservation
  resetMemoryStorageForTests();
  clearCustomTailoringDraft();
  const activeDraft = {
    step: 5,
    country_id: 'CTR-EG',
    fabric_id: 'CTF-EG-GIZA',
    fabric_variant_id: 'CTV-05',
    garment_type_id: 'CT-PANJABI',
    option_selections: { 'OPT-PAN-COLLAR': 'VAL-PAN-COL-PIPING', 'OPT-PAN-SLEEVE': 'VAL-PAN-SLV-CUFF' },
    measurement_method: 'new' as const,
    measurement_unit: 'in' as const,
    measurements_in: { chest: 40, length: 42, shoulder: 18, sleeve: 25 },
    measurement_profile_id: undefined,
    measurement_confirmed: true,
    qty: 2,
    updated_at: '2027-01-01T00:00:00.000Z',
  };

  saveCustomTailoringDraft(activeDraft);

  // Simulate switching BN -> EN -> BN (storage persists stable IDs, never measurements in localStorage)
  const rawStored = readStorageJson<Record<string, unknown>>(STORAGE_KEYS.tailoringDraft, {});
  assert.deepEqual(
    rawStored.measurements_in,
    {},
    'Body measurements must NEVER be written to persistent localStorage',
  );
  const restored = getCustomTailoringDraft();
  assert.ok(restored, 'Draft must restore across language switches');
  assert.equal(restored.step, 5);
  assert.equal(restored.country_id, 'CTR-EG');
  assert.equal(restored.fabric_id, 'CTF-EG-GIZA');
  assert.equal(restored.fabric_variant_id, 'CTV-05');
  assert.equal(restored.garment_type_id, 'CT-PANJABI');
  assert.deepEqual(restored.option_selections, activeDraft.option_selections);
  assert.equal(restored.measurement_method, 'new');
  assert.equal(restored.measurement_unit, 'in');
  assert.equal(restored.measurement_confirmed, true);
  assert.equal(restored.qty, 2);
  assert.deepEqual(restored.measurements_in, activeDraft.measurements_in);
  clearCustomTailoringDraft();

  // 4. Service worker parses cleanly, versions match, and private APIs are explicitly bypassed
  const swCode = read('public/sw.js');
  assert.doesNotThrow(() => new vm.Script(swCode), 'public/sw.js must be valid JavaScript');
  assert.ok(
    swCode.includes(`const BT_SW_VERSION = '${BT_PWA_VERSION}'`),
    `public/sw.js BT_SW_VERSION must match BT_PWA_VERSION (${BT_PWA_VERSION})`,
  );
  for (const prefix of [
    '/api/auth',
    '/api/erp',
    '/api/commerce/orders',
    '/api/commerce/payments',
    '/api/commerce/measurements',
    '/api/commerce/admin',
  ]) {
    assert.ok(swCode.includes(`'${prefix}'`), `sw.js must list private prefix ${prefix}`);
  }

  // 5. Default Bengali lang + suppressHydrationWarning
  const layout = read('src/app/layout.tsx');
  assert.ok(
    layout.includes('<html lang="bn" suppressHydrationWarning>'),
    'Root layout must default to lang="bn" with suppressHydrationWarning',
  );

  // 6. Verify no native <select> or <input type="date"> in JSX (excluding comments)
  const checkDir = (dir: string) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (ent.name === '__tests__' || ent.name === 'tests') continue;
        checkDir(full);
      } else if (/\.(tsx|ts)$/.test(ent.name) && !ent.name.includes('.test.')) {
        const src = fs.readFileSync(full, 'utf8');
        const noComments = src
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .replace(/^\s*\/\/.*$/gm, '');
        assert.ok(!/<select\b/.test(noComments), `Native <select> found in ${full}`);
        assert.ok(!/type=["']date["']/.test(noComments), `Native date input found in ${full}`);
        if (!full.endsWith('localStorageStore.ts')) {
          assert.ok(
            !/\b(window\.)?localStorage\.(getItem|setItem|removeItem|clear)\s*\(/.test(noComments),
            `Direct localStorage call found outside localStorageStore.ts in ${full}`,
          );
        }
      }
    }
  };
  checkDir(path.join(ROOT, 'src'));

  console.log('phase14dStabilization.test.ts: PASS (9 locale-decoupled loaders, draft privacy, SW v1.1.1 guards, BN default, storage & control hygiene)');
}

run();
