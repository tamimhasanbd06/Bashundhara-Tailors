import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildCtConsumptionRulesSeed,
  buildCtCountriesSeed,
  buildCtDesignCompatRulesSeed,
  buildCtDesignOptionsAndValuesSeed,
  buildCtFabricGarmentCompatSeed,
  buildCtFabricsSeed,
  buildCtFabricVariantsSeed,
  buildCtGarmentTypesSeed,
  buildCtMeasurementTemplatesSeed,
  buildCtSettingsSeed,
  buildCtTailoringChargesSeed,
  buildRmImagesSeed,
  buildRmProductsSeed,
} from '../../server/commerceSeed';
import { resolveAndPriceCustomConfig } from '../../server/commerceCalculations';
import {
  displayInchesNumeric,
  formatInchesForUnit,
  normalizeCanonicalInches,
  parseMeasurementToCanonicalInches,
} from '../measurementUnits';
import {
  clearCustomTailoringDraft,
  getCustomTailoringDraft,
  saveCustomTailoringDraft,
} from '../commerceClient';
import { readStorageJson, resetMemoryStorageForTests, STORAGE_KEYS } from '../localStorageStore';

function runPhase8Tests() {
  // 1. Unique primary images across all 28 readymade designs
  const products = buildRmProductsSeed();
  const images = buildRmImagesSeed();
  assert.equal(products.length, 28);
  const primaryUrls = products.map((p) => {
    const imgs = images
      .filter((img) => img.product_id === p.id)
      .sort((a, b) => a.sort_order - b.sort_order);
    assert.ok(imgs.length > 0, `Product ${p.id} must have at least one image`);
    return imgs[0].url;
  });
  const uniquePrimary = new Set(primaryUrls);
  assert.equal(
    uniquePrimary.size,
    products.length,
    `Expected 28 unique primary images, found ${uniquePrimary.size}`,
  );

  // Verify SOURCES.json records Phase 08 audit and all 25 WebP assets
  const manifestPath = path.join(process.cwd(), 'public', 'assets', 'commerce', 'SOURCES.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.total_optimized_assets, 25);
  assert.equal(manifest.assets.length, 25);
  assert.ok(manifest.phase08_image_audit, 'SOURCES.json must include phase08_image_audit');

  // 2. Design option illustration keys populated for all values
  const { options, values } = buildCtDesignOptionsAndValuesSeed();
  const compatRules = buildCtDesignCompatRulesSeed();
  const settings = buildCtSettingsSeed();
  assert.ok(compatRules.length >= 4, 'Expected at least 4 seeded compatibility rules');
  for (const val of values) {
    assert.ok(
      typeof val.illustration_key === 'string' && val.illustration_key.includes(':'),
      `Design value ${val.id} missing illustration_key`,
    );
  }
  assert.equal(settings.showroom_measurement_enabled, true);

  // Permanent exclusions guard on new Phase 08 seeds
  const seedText = JSON.stringify({ options, values, compatRules, settings });
  assert.ok(!seedText.includes('L05'), 'L05 must never appear in Phase 08 seeds');
  assert.ok(!seedText.includes('পাইনাদী ডরিক মাদানী টাওয়ার'), 'Excluded building name must never appear');

  // 3. Lossless canonical inch <-> cm conversion
  const originalIn = 42.25;
  const cmDisplay = formatInchesForUnit(originalIn, 'cm');
  const backToIn = parseMeasurementToCanonicalInches(cmDisplay, 'cm');
  assert.ok(Number.isFinite(backToIn), 'Parsed cm must be finite');
  assert.ok(
    Math.abs(backToIn - originalIn) < 0.02,
    `Expected round-trip ~${originalIn}, got ${backToIn} (via ${cmDisplay} cm)`,
  );
  assert.deepEqual(normalizeCanonicalInches({ chest: 40.123456 }), { chest: 40.1235 });
  assert.equal(displayInchesNumeric(40, 'in'), 40);
  assert.equal(displayInchesNumeric(40, 'cm'), 101.6);

  // 4. Server-side compatibility rule rejection
  const ctx = {
    countries: buildCtCountriesSeed(),
    fabrics: buildCtFabricsSeed(),
    fabricVariants: buildCtFabricVariantsSeed(),
    garments: buildCtGarmentTypesSeed(),
    compat: buildCtFabricGarmentCompatSeed(),
    options,
    values,
    compatRules,
    settings,
    templates: buildCtMeasurementTemplatesSeed(),
    rules: buildCtConsumptionRulesSeed(),
    charges: buildCtTailoringChargesSeed(),
  };

  // Pick first active compat rule and verify server rejects that pair
  const rule = compatRules.find((r) => r.is_active)!;
  const srcVal = values.find((v) => v.id === rule.source_value_id)!;
  const tgtVal = values.find((v) => v.id === rule.incompatible_value_id)!;
  const srcOpt = options.find((o) => o.id === srcVal.option_id)!;
  const tgtOpt = options.find((o) => o.id === tgtVal.option_id)!;
  const compatFabric = ctx.compat.find((c) => c.garment_type_id === rule.garment_type_id)!;
  const fabric = ctx.fabrics.find((f) => f.id === compatFabric.fabric_id)!;
  const variant = ctx.fabricVariants.find((v) => v.fabric_id === fabric.id)!;
  const tpl = ctx.templates.find((t) => t.garment_type_id === rule.garment_type_id)!;
  const validMeasurements = Object.fromEntries(tpl.fields.map((f) => [f.key, f.default_in]));

  const rejectedPair = resolveAndPriceCustomConfig(
    {
      country_id: fabric.country_id,
      fabric_id: fabric.id,
      fabric_variant_id: variant.id,
      garment_type_id: rule.garment_type_id,
      option_selections: {
        [srcOpt.id]: srcVal.id,
        [tgtOpt.id]: tgtVal.id,
      },
      measurement_method: 'new',
      measurement_unit: 'in',
      measurements_in: validMeasurements,
    },
    ctx,
  );
  assert.equal(rejectedPair.ok, false, `Expected server to reject rule ${rule.id}`);

  // 5. Showroom measurement mode: pending_showroom + price_is_estimate + empty measurements_in
  const showroomQuote = resolveAndPriceCustomConfig(
    {
      country_id: fabric.country_id,
      fabric_id: fabric.id,
      fabric_variant_id: variant.id,
      garment_type_id: rule.garment_type_id,
      option_selections: {},
      measurement_method: 'showroom',
      measurement_unit: 'in',
      measurements_in: {},
    },
    ctx,
  );
  assert.equal(showroomQuote.ok, true, 'Showroom quote must succeed when enabled');
  if (showroomQuote.ok) {
    assert.equal(showroomQuote.snapshot.measurement_method, 'showroom');
    assert.equal(showroomQuote.snapshot.measurement_status, 'pending_showroom');
    assert.equal(showroomQuote.snapshot.price_is_estimate, true);
    assert.deepEqual(showroomQuote.snapshot.measurements_in, {});
  }

  // Showroom disabled rejection
  const disabledShowroom = resolveAndPriceCustomConfig(
    {
      country_id: fabric.country_id,
      fabric_id: fabric.id,
      fabric_variant_id: variant.id,
      garment_type_id: rule.garment_type_id,
      option_selections: {},
      measurement_method: 'showroom',
      measurement_unit: 'in',
      measurements_in: {},
    },
    {
      ...ctx,
      settings: { ...settings, showroom_measurement_enabled: false },
    },
  );
  assert.equal(disabledShowroom.ok, false, 'Showroom mode must be rejected when disabled by admin');

  // 6. Draft privacy: measurements must NEVER be written to persistent localStorage
  resetMemoryStorageForTests();
  saveCustomTailoringDraft({
    step: 5,
    country_id: fabric.country_id,
    fabric_id: fabric.id,
    fabric_variant_id: variant.id,
    garment_type_id: rule.garment_type_id,
    option_selections: {},
    measurement_method: 'new',
    measurement_unit: 'in',
    measurements_in: { chest: 42, length: 40 },
    qty: 1,
    updated_at: new Date().toISOString(),
  });
  const rawStored = readStorageJson<{ measurements_in?: Record<string, number> } | null>(
    STORAGE_KEYS.tailoringDraft,
    null,
  );
  assert.deepEqual(
    rawStored?.measurements_in,
    {},
    'Persistent localStorage draft must never retain private body measurements',
  );
  const restored = getCustomTailoringDraft();
  assert.equal(restored?.measurements_in.chest, 42, 'Session storage restores measurements within active tab');
  clearCustomTailoringDraft();
  assert.equal(getCustomTailoringDraft(), null);

  console.log('PHASE8_TAILORING_TESTS_PASSED');
}

runPhase8Tests();
