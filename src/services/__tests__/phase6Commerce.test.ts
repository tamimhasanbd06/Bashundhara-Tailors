import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildCtConsumptionRulesSeed,
  buildCtCountriesSeed,
  buildCtDesignOptionsAndValuesSeed,
  buildCtFabricGarmentCompatSeed,
  buildCtFabricsSeed,
  buildCtFabricVariantsSeed,
  buildCtGarmentTypesSeed,
  buildCtMeasurementTemplatesSeed,
  buildCtTailoringChargesSeed,
  buildRmCategoriesSeed,
  buildRmColorsSeed,
  buildRmImagesSeed,
  buildRmProductsSeed,
  buildRmSizesSeed,
  buildRmVariantsSeed,
} from '../../server/commerceSeed';
import {
  calculateCommerceTotals,
  calculateRequiredFabricYards,
  fromInches,
  resolveAndPriceCustomConfig,
  toInches,
  validateMeasurementsAgainstTemplate,
} from '../../server/commerceCalculations';
import {
  addToReadymadeCart,
  clearDirectCheckout,
  getDirectCheckout,
  getReadymadeCart,
  setDirectCheckout,
} from '../commerceClient';
import { resetMemoryStorageForTests } from '../localStorageStore';

function runPhase6Tests() {
  // 1. Readymade Catalog Integrity
  const categories = buildRmCategoriesSeed();
  const products = buildRmProductsSeed();
  const colors = buildRmColorsSeed();
  const sizes = buildRmSizesSeed();
  const images = buildRmImagesSeed();
  const variants = buildRmVariantsSeed();

  assert.equal(categories.length, 7, 'Must include all 7 readymade categories');
  assert.equal(products.length, 28, 'Phase 07 requires 28 unique readymade designs (4 per category)');
  for (const cat of categories) {
    const count = products.filter((p) => p.category_slug === cat.slug).length;
    assert.ok(count >= 4, `Category ${cat.slug} must have at least 4 unique designs, found ${count}`);
  }
  const slugSet = new Set(products.map((p) => p.slug));
  assert.equal(slugSet.size, products.length, 'Every readymade design must have a unique slug');
  assert.deepEqual(
    sizes.map((s) => s.code),
    ['M', 'L', 'XL', 'XXL', 'XXXL'],
    'Must support M–XXXL sizing',
  );
  assert.ok(variants.length > products.length, 'Variants must belong to unique designs without duplicating product cards');
  assert.ok(variants.some((v) => v.stock_qty === 0), 'Should include out-of-stock combos for disabled-variant testing');
  assert.ok(variants.some((v) => v.stock_qty > 0), 'Should include available stock');
  const skuSet = new Set(variants.map((v) => v.sku));
  assert.equal(skuSet.size, variants.length, 'Every variant SKU must be unique');
  assert.ok(colors.length >= 8);
  for (const img of images) {
    assert.ok(img.url.startsWith('/assets/'), `Expected verified local asset path, got ${img.url}`);
    assert.ok(!img.url.includes('http'), 'External hotlinked images are forbidden');
    const diskPath = path.join(process.cwd(), 'public', img.url.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(diskPath), `Image asset missing on disk: ${diskPath}`);
  }

  // Verify Phase 07/08 SOURCES.json manifest & WebP assets
  const manifestPath = path.join(process.cwd(), 'public', 'assets', 'commerce', 'SOURCES.json');
  assert.ok(fs.existsSync(manifestPath), 'SOURCES.json manifest must exist');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.total_optimized_assets, 25, 'Must record all 25 optimized WebP assets');
  assert.equal(manifest.assets.length, 25);
  for (const asset of manifest.assets) {
    assert.equal(asset.format, 'webp');
    assert.ok(fs.existsSync(path.join(process.cwd(), 'public', asset.public_path.replace(/^\/+/, ''))));
  }
  assert.ok(manifest.stock_api_research_note?.unsplash_napi, 'Must document stock API status honestly');

  // 2. Permanent Exclusions Guard
  const combinedText = JSON.stringify({ categories, products, images, variants });
  assert.ok(!combinedText.includes('L05'), 'L05 must never appear');
  assert.ok(!combinedText.includes('পাইনাদী ডরিক মাদানী টাওয়ার'), 'Excluded building name must never appear');

  // 3. Custom Tailoring Seed Integrity
  const countries = buildCtCountriesSeed();
  const fabrics = buildCtFabricsSeed();
  const fabricVariants = buildCtFabricVariantsSeed();
  const garments = buildCtGarmentTypesSeed();
  const compat = buildCtFabricGarmentCompatSeed();
  const { options, values } = buildCtDesignOptionsAndValuesSeed();
  const templates = buildCtMeasurementTemplatesSeed();
  const rules = buildCtConsumptionRulesSeed();
  const charges = buildCtTailoringChargesSeed();

  assert.equal(countries.length, 5);
  assert.equal(fabrics.length, 10);
  assert.equal(garments.length, 7);
  assert.ok(compat.length >= 20);
  assert.ok(options.length >= 20);
  assert.ok(values.length >= 45);
  assert.equal(templates.length, 7);
  assert.equal(rules.length, 7);
  assert.equal(charges.length, 7);
  for (const f of fabrics) {
    assert.ok(f.image_url.startsWith('/assets/'), `Fabric image must be local: ${f.image_url}`);
    assert.ok(!f.image_url.includes('http'), 'No external hotlinks');
  }

  // 4. Unit Conversions & Measurement Validation
  assert.equal(fromInches(40, 'cm'), 101.6);
  assert.equal(toInches(101.6, 'cm'), 40);
  const panjabiTpl = templates.find((t) => t.garment_type_id === 'CTG-PANJABI')!;
  const badMeas = validateMeasurementsAgainstTemplate(panjabiTpl, {
    length: 10,
    chest: 40,
    shoulder: 18,
    sleeve: 24,
    collar: 16,
  });
  assert.equal(badMeas.valid, false, 'Out-of-range length must fail validation');
  const goodMeas = validateMeasurementsAgainstTemplate(panjabiTpl, {
    length: 42,
    chest: 42,
    shoulder: 18,
    sleeve: 25,
    collar: 16,
  });
  assert.equal(goodMeas.valid, true);

  // 5. Consumption Rule Evaluation
  const panjabiRule = rules.find((r) => r.garment_type_id === 'CTG-PANJABI')!;
  const standardYards = calculateRequiredFabricYards(panjabiRule, 45, { length: 42, chest: 42 });
  const tallWideYards = calculateRequiredFabricYards(panjabiRule, 45, { length: 48, chest: 50 });
  assert.ok(tallWideYards > standardYards, 'Larger measurements must increase estimated fabric yards');
  const widerFabricYards = calculateRequiredFabricYards(panjabiRule, 60, { length: 42, chest: 42 });
  assert.ok(widerFabricYards <= standardYards, 'Wider fabric width should reduce or hold estimated yards');

  // 6. Server-side Compatibility & Pricing Engine
  const ctx = {
    countries,
    fabrics,
    fabricVariants,
    garments,
    compat,
    options,
    values,
    templates,
    rules,
    charges,
  };

  // Rejects mismatched country vs fabric
  const mismatchCountry = resolveAndPriceCustomConfig(
    {
      country_id: 'CTR-IT',
      fabric_id: 'CTF-BD-JAMDANI',
      fabric_variant_id: 'CTV-01',
      garment_type_id: 'CTG-PANJABI',
      option_selections: {},
      measurement_unit: 'in',
      measurements_in: { length: 42, chest: 42, shoulder: 18, sleeve: 25, collar: 16 },
    },
    ctx,
  );
  assert.equal(mismatchCountry.ok, false, 'Country/fabric mismatch must be rejected');

  // Rejects incompatible fabric vs garment (e.g., Bangladesh Jamdani -> Suit)
  const mismatchGarment = resolveAndPriceCustomConfig(
    {
      country_id: 'CTR-BD',
      fabric_id: 'CTF-BD-JAMDANI',
      fabric_variant_id: 'CTV-01',
      garment_type_id: 'CTG-SUIT',
      option_selections: {},
      measurement_unit: 'in',
      measurements_in: { length: 29.5, chest: 42, waist: 34, hip: 40, shoulder: 18, sleeve: 25, pant_length: 40 },
    },
    ctx,
  );
  assert.equal(mismatchGarment.ok, false, 'Incompatible fabric/garment must be rejected');

  // Valid custom Jamdani Panjabi pricing
  const validConfig = resolveAndPriceCustomConfig(
    {
      country_id: 'CTR-BD',
      fabric_id: 'CTF-BD-JAMDANI',
      fabric_variant_id: 'CTV-01',
      garment_type_id: 'CTG-PANJABI',
      option_selections: {},
      measurement_unit: 'in',
      measurements_in: { length: 42, chest: 42, shoulder: 18, sleeve: 25, collar: 16 },
    },
    ctx,
  );
  assert.equal(validConfig.ok, true);
  if (validConfig.ok) {
    assert.equal(
      validConfig.unit_price_bdt,
      validConfig.snapshot.fabric_cost_bdt +
        validConfig.snapshot.tailoring_charge_bdt +
        validConfig.snapshot.customization_cost_bdt,
      'Unit price must equal sum of fabric + tailoring + customization',
    );
    assert.equal(validConfig.snapshot.is_demo_formula, true);
  }

  // 7. Totals, Discounts & Delivery Fee
  const pickupTotals = calculateCommerceTotals({
    subtotalBdt: 5000,
    deliveryMethod: 'pickup',
    discountCode: 'HERITAGE5',
  });
  assert.equal(pickupTotals.delivery_fee_bdt, 0);
  assert.equal(pickupTotals.discount_bdt, 250);
  assert.equal(pickupTotals.total_bdt, 4750);

  const freeShipTotals = calculateCommerceTotals({
    subtotalBdt: 15000,
    deliveryMethod: 'courier_bd',
  });
  assert.equal(freeShipTotals.delivery_fee_bdt, 0, 'Orders >= 12000 qualify for free shipping');

  // 8. Buy Now preserves existing Readymade cart
  resetMemoryStorageForTests();
  addToReadymadeCart({
    variant_id: 'RMV-01-FOR-M',
    product_id: 'RMP-01',
    slug: 'royal-forest-cotton-panjabi',
    name_bn: 'পাঞ্জাবি',
    name_en: 'Panjabi',
    color_name_bn: 'ফরেস্ট',
    color_name_en: 'Forest',
    color_hex: '#0F3D2E',
    size_code: 'M',
    sku: 'SKU-1',
    image_url: '/assets/tailoring/panjabi-forest-cotton.jpg',
    unit_price_bdt: 2850,
    qty: 2,
  });
  setDirectCheckout({
    source: 'buy_now',
    created_at: new Date().toISOString(),
    readymade_items: [{ variant_id: 'RMV-02-FOR-L', qty: 1 }],
  });
  assert.equal(getReadymadeCart().length, 1, 'Buy Now must NOT clear existing cart');
  assert.equal(getReadymadeCart()[0].qty, 2, 'Existing cart quantity must stay unchanged');
  assert.equal(getDirectCheckout()?.source, 'buy_now');
  clearDirectCheckout();
  assert.equal(getReadymadeCart().length, 1, 'Clearing direct checkout must preserve cart');

  console.log('PHASE6_COMMERCE_TESTS_PASSED');
}

runPhase6Tests();
