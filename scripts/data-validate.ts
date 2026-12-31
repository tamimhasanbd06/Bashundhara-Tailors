/**
 * Validates exported database/deployment/*.json integrity, referential links,
 * image asset existence, public-safety exclusions, and manifest hashes.
 *
 * Usage: npm run data:validate
 */
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const ROOT = process.cwd();
const DEP_DIR = path.resolve(ROOT, 'database', 'deployment');
const PUBLIC_DIR = path.resolve(ROOT, 'public');

interface Manifest {
  schema_version: number;
  tables: Array<{
    filename: string;
    kind: 'array' | 'object';
    record_count: number;
    sha256: string;
  }>;
  excluded_private_tables: string[];
}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`Validation failed: ${msg}`);
}

async function readJson<T>(filename: string): Promise<T> {
  const full = path.resolve(DEP_DIR, filename);
  assert(existsSync(full), `Missing deployment file: database/deployment/${filename}`);
  const raw = await readFile(full, 'utf8');
  return JSON.parse(raw) as T;
}

async function main() {
  const manifest = await readJson<Manifest>('manifest.json');
  assert(manifest.schema_version === 1, 'Unexpected manifest schema_version');
  assert(manifest.tables.length === 18, `Expected 18 exported tables, found ${manifest.tables.length}`);

  const excludedSet = new Set(manifest.excluded_private_tables);

  for (const t of manifest.tables) {
    assert(!excludedSet.has(t.filename), `Private table leaked into deployment export: ${t.filename}`);
    const full = path.resolve(DEP_DIR, t.filename);
    const raw = await readFile(full, 'utf8');
    const sha = createHash('sha256').update(raw).digest('hex');
    assert(sha === t.sha256, `SHA-256 mismatch for ${t.filename}`);
    assert(!raw.includes('"password_hash"'), `password_hash found in ${t.filename}`);
    assert(!raw.includes('"salt"'), `salt found in ${t.filename}`);
    assert(!raw.includes('পাইনাদী ডরিক মাদানী টাওয়ার'), `Forbidden string found in ${t.filename}`);

    const parsed = JSON.parse(raw);
    if (t.kind === 'array') {
      assert(Array.isArray(parsed), `${t.filename} must be an array`);
      assert(parsed.length === t.record_count, `Count mismatch for ${t.filename}`);
      assert(parsed.length > 0, `${t.filename} must not be empty`);
    }
  }

  // Referential integrity: Readymade
  const categories = await readJson<Array<{ id: string; size_guide?: unknown[] }>>('rm_categories.json');
  const colors = await readJson<Array<{ id: string }>>('rm_colors.json');
  const sizes = await readJson<Array<{ id: string }>>('rm_sizes.json');
  const products = await readJson<Array<{ id: string; slug: string; category_id: string }>>('rm_products.json');
  const images = await readJson<Array<{ product_id: string; url: string }>>('rm_images.json');
  const variants = await readJson<Array<{ product_id: string; color_id: string; size_id: string; sku: string }>>('rm_variants.json');

  for (const cat of categories) {
    assert(Array.isArray(cat.size_guide) && cat.size_guide.length > 0, `Category ${cat.id} missing non-empty size_guide`);
  }

  const catIds = new Set(categories.map((c) => c.id));
  const colorIds = new Set(colors.map((c) => c.id));
  const sizeIds = new Set(sizes.map((s) => s.id));
  const prodIds = new Set(products.map((p) => p.id));
  const prodSlugs = new Set<string>();
  const skus = new Set<string>();

  for (const p of products) {
    assert(catIds.has(p.category_id), `Product ${p.id} references unknown category ${p.category_id}`);
    assert(!prodSlugs.has(p.slug), `Duplicate product slug: ${p.slug}`);
    prodSlugs.add(p.slug);
  }
  for (const v of variants) {
    assert(prodIds.has(v.product_id), `Variant ${v.sku} references unknown product ${v.product_id}`);
    assert(colorIds.has(v.color_id), `Variant ${v.sku} references unknown color ${v.color_id}`);
    assert(sizeIds.has(v.size_id), `Variant ${v.sku} references unknown size ${v.size_id}`);
    assert(!skus.has(v.sku), `Duplicate SKU: ${v.sku}`);
    skus.add(v.sku);
  }
  for (const img of images) {
    assert(prodIds.has(img.product_id), `Image references unknown product ${img.product_id}`);
    if (img.url.startsWith('/assets/')) {
      const diskPath = path.resolve(PUBLIC_DIR, img.url.replace(/^\/+/, ''));
      assert(existsSync(diskPath), `Missing public image asset: ${img.url}`);
    }
  }

  // Referential integrity: Custom Tailoring
  const countries = await readJson<Array<{ id: string; summary_bn?: string; origin_region_bn?: string }>>('ct_fabric_countries.json');
  for (const c of countries) {
    assert(Boolean(c.summary_bn && c.origin_region_bn), `Country ${c.id} missing origin_region_bn or summary_bn`);
  }
  const fabrics = await readJson<Array<{ id: string; country_id: string; image_url: string }>>('ct_fabrics.json');
  const fabVars = await readJson<Array<{ fabric_id: string; image_url?: string }>>('ct_fabric_variants.json');
  const garments = await readJson<Array<{ id: string; image_url: string }>>('ct_garment_types.json');
  const compat = await readJson<Array<{ fabric_id: string; garment_type_id: string }>>('ct_fabric_garment_compat.json');
  const options = await readJson<Array<{ id: string; garment_type_id: string }>>('ct_design_options.json');
  const values = await readJson<Array<{ option_id: string }>>('ct_design_values.json');

  const countryIds = new Set(countries.map((c) => c.id));
  const fabIds = new Set(fabrics.map((f) => f.id));
  const garmentIds = new Set(garments.map((g) => g.id));
  const optIds = new Set(options.map((o) => o.id));

  for (const f of fabrics) {
    assert(countryIds.has(f.country_id), `Fabric ${f.id} references unknown country ${f.country_id}`);
    if (f.image_url.startsWith('/assets/')) {
      assert(existsSync(path.resolve(PUBLIC_DIR, f.image_url.replace(/^\/+/, ''))), `Missing fabric image: ${f.image_url}`);
    }
  }
  for (const fv of fabVars) {
    assert(fabIds.has(fv.fabric_id), `Fabric variant references unknown fabric ${fv.fabric_id}`);
    if (fv.image_url?.startsWith('/assets/')) {
      assert(existsSync(path.resolve(PUBLIC_DIR, fv.image_url.replace(/^\/+/, ''))), `Missing fabric variant image: ${fv.image_url}`);
    }
  }
  for (const g of garments) {
    if (g.image_url.startsWith('/assets/')) {
      assert(existsSync(path.resolve(PUBLIC_DIR, g.image_url.replace(/^\/+/, ''))), `Missing garment image: ${g.image_url}`);
    }
  }
  for (const cm of compat) {
    assert(fabIds.has(cm.fabric_id), `Compat references unknown fabric ${cm.fabric_id}`);
    assert(garmentIds.has(cm.garment_type_id), `Compat references unknown garment ${cm.garment_type_id}`);
  }
  for (const o of options) {
    assert(garmentIds.has(o.garment_type_id), `Option ${o.id} references unknown garment ${o.garment_type_id}`);
  }
  for (const val of values) {
    assert(optIds.has(val.option_id), `Design value references unknown option ${val.option_id}`);
  }

  // Validate custom tailoring pricing & consumption rules (prevents NaN estimates)
  const rules = await readJson<Array<Record<string, unknown>>>('ct_consumption_rules.json');
  for (const r of rules) {
    for (const numKey of [
      'base_yards', 'reference_width_in', 'reference_length_in', 'per_extra_length_in_yards',
      'reference_chest_in', 'per_extra_chest_in_yards', 'rounding_step_yards', 'min_yards', 'max_yards',
    ]) {
      assert(typeof r[numKey] === 'number' && Number.isFinite(r[numKey] as number), `Consumption rule ${String(r.garment_type_id)} missing numeric ${numKey}`);
    }
    assert(typeof r.length_key === 'string' && r.length_key.length > 0, `Consumption rule ${String(r.garment_type_id)} missing length_key`);
    assert(typeof r.chest_key === 'string' && r.chest_key.length > 0, `Consumption rule ${String(r.garment_type_id)} missing chest_key`);
  }
  const charges = await readJson<Array<Record<string, unknown>>>('ct_tailoring_charges.json');
  for (const ch of charges) {
    for (const numKey of ['base_charge_bdt', 'express_surcharge_bdt', 'tax_rate']) {
      assert(typeof ch[numKey] === 'number' && Number.isFinite(ch[numKey] as number), `Tailoring charge ${String(ch.garment_type_id)} missing numeric ${numKey}`);
    }
  }

  // Ensure no private export slipped into public/
  for (const priv of manifest.excluded_private_tables) {
    assert(!existsSync(path.resolve(PUBLIC_DIR, priv)), `Private JSON leaked into public/: ${priv}`);
  }

  console.log(`Validated ${manifest.tables.length} deployment tables successfully.`);
  console.log(
    `  Readymade: ${categories.length} categories, ${products.length} products, ${variants.length} variants, ${images.length} images`,
  );
  console.log(
    `  Custom Tailoring: ${countries.length} countries, ${fabrics.length} fabrics, ${fabVars.length} variants, ${garments.length} garments, ${options.length} options, ${values.length} values`,
  );
}

main().catch((err) => {
  console.error('data:validate failed:', err);
  process.exit(1);
});
