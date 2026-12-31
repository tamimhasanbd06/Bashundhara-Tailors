/**
 * Deterministic, allowlisted export of approved public catalog & non-sensitive
 * configuration data into database/deployment/ (server-bundled, NEVER inside public/).
 *
 * Usage: npm run data:export
 */
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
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
  buildRmCategoriesSeed,
  buildRmColorsSeed,
  buildRmImagesSeed,
  buildRmProductsSeed,
  buildRmSizesSeed,
  buildRmVariantsSeed,
} from '../src/server/commerceSeed';

const ROOT = process.cwd();
const SERVER_DATA_DIR = path.resolve(ROOT, 'server-data');
const OUT_DIR = path.resolve(ROOT, 'database', 'deployment');

type ExportEntry = {
  filename: string;
  sourceSeed: () => unknown;
  allowKeys?: string[];
  requiredMinCount?: number;
  kind: 'array' | 'object';
};

// Explicit public-only allowlist. Private/PII/auth/order tables are strictly excluded.
const PUBLIC_EXPORT_TABLES: ExportEntry[] = [
  {
    filename: 'rm_categories.json',
    sourceSeed: buildRmCategoriesSeed,
    allowKeys: ['id', 'slug', 'name_bn', 'name_en', 'description_bn', 'description_en', 'image_url', 'sort_order', 'size_guide', 'is_active'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'rm_colors.json',
    sourceSeed: buildRmColorsSeed,
    allowKeys: ['id', 'code', 'name_bn', 'name_en', 'hex', 'is_active'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'rm_sizes.json',
    sourceSeed: buildRmSizesSeed,
    allowKeys: ['id', 'code', 'label_bn', 'label_en', 'chest_in', 'length_in', 'sort_order', 'is_active'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'rm_products.json',
    sourceSeed: buildRmProductsSeed,
    allowKeys: [
      'id', 'slug', 'category_id', 'category_slug', 'name_bn', 'name_en',
      'short_desc_bn', 'short_desc_en', 'details_bn', 'details_en',
      'description_bn', 'description_en', 'fabric_summary_bn', 'fabric_summary_en',
      'fabric_note_bn', 'fabric_note_en', 'care_bn', 'care_en',
      'fit_bn', 'fit_en', 'base_price_bdt', 'badge_bn', 'badge_en',
      'featured', 'is_active',
    ],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'rm_images.json',
    sourceSeed: buildRmImagesSeed,
    allowKeys: ['id', 'product_id', 'color_id', 'url', 'alt_bn', 'alt_en', 'sort_order'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'rm_variants.json',
    sourceSeed: buildRmVariantsSeed,
    allowKeys: ['id', 'product_id', 'color_id', 'size_id', 'sku', 'price_bdt', 'stock_qty', 'low_stock_threshold', 'is_active'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_fabric_countries.json',
    sourceSeed: buildCtCountriesSeed,
    allowKeys: [
      'id', 'code', 'name_bn', 'name_en', 'origin_region_bn', 'origin_region_en',
      'summary_bn', 'summary_en', 'specialty_bn', 'specialty_en', 'hero_image',
      'flag_label', 'heritage_bn', 'heritage_en', 'sort_order', 'is_active',
    ],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_fabrics.json',
    sourceSeed: buildCtFabricsSeed,
    allowKeys: [
      'id', 'country_id', 'code', 'slug', 'name_bn', 'name_en', 'fabric_type',
      'composition_bn', 'composition_en', 'weave_bn', 'weave_en', 'gsm', 'weight_gsm',
      'width_in', 'unit', 'price_per_unit_bdt', 'price_per_yard_bdt', 'season_bn', 'season_en',
      'description_bn', 'description_en', 'texture_note_bn', 'texture_note_en',
      'care_bn', 'care_en', 'source_note', 'image_url', 'stock_yards', 'is_active',
    ],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_fabric_variants.json',
    sourceSeed: buildCtFabricVariantsSeed,
    allowKeys: [
      'id', 'fabric_id', 'color_name_bn', 'color_name_en', 'hex', 'color_hex',
      'pattern_bn', 'pattern_en', 'sku', 'price_per_yard_bdt', 'stock_yards',
      'image_url', 'is_active',
    ],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_garment_types.json',
    sourceSeed: buildCtGarmentTypesSeed,
    allowKeys: [
      'id', 'slug', 'name_bn', 'name_en', 'subtitle_bn', 'subtitle_en',
      'description_bn', 'description_en', 'base_tailoring_bdt', 'base_yards',
      'lead_days', 'image_url', 'visual_type', 'sort_order', 'is_active',
    ],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_fabric_garment_compat.json',
    sourceSeed: buildCtFabricGarmentCompatSeed,
    allowKeys: ['id', 'fabric_id', 'garment_type_id', 'is_recommended', 'recommended', 'note_bn', 'note_en'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_design_options.json',
    sourceSeed: () => buildCtDesignOptionsAndValuesSeed().options,
    allowKeys: ['id', 'garment_type_id', 'group_key', 'key', 'label_bn', 'label_en', 'help_bn', 'help_en', 'required', 'sort_order', 'is_active'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_design_values.json',
    sourceSeed: () => buildCtDesignOptionsAndValuesSeed().values,
    allowKeys: [
      'id', 'option_id', 'code', 'label_bn', 'label_en', 'description_bn', 'description_en',
      'desc_bn', 'desc_en', 'extra_price_bdt', 'surcharge_bdt', 'extra_yards',
      'preview_swatch_hex', 'illustration_key', 'is_default', 'sort_order', 'is_active',
    ],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_design_compat_rules.json',
    sourceSeed: buildCtDesignCompatRulesSeed,
    allowKeys: [
      'id', 'garment_type_id', 'source_value_id', 'incompatible_value_id',
      'when_option_key', 'when_value_code', 'disable_option_key', 'disable_value_codes',
      'reason_bn', 'reason_en', 'is_active',
    ],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_measurement_templates.json',
    sourceSeed: buildCtMeasurementTemplatesSeed,
    allowKeys: ['id', 'garment_type_id', 'title_bn', 'title_en', 'guide_note_bn', 'guide_note_en', 'fields'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_consumption_rules.json',
    sourceSeed: buildCtConsumptionRulesSeed,
    allowKeys: [
      'id', 'garment_type_id', 'base_yards', 'reference_width_in',
      'length_key', 'reference_length_in', 'per_extra_length_in_yards',
      'chest_key', 'reference_chest_in', 'per_extra_chest_in_yards',
      'rounding_step_yards', 'note_bn', 'note_en', 'is_demo_rule',
      'tall_extra_yards', 'tall_threshold_in', 'wide_chest_extra_yards', 'wide_chest_threshold_in',
      'wide_waist_extra_yards', 'wide_waist_threshold_in', 'min_yards', 'max_yards',
    ],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_tailoring_charges.json',
    sourceSeed: buildCtTailoringChargesSeed,
    allowKeys: [
      'id', 'garment_type_id', 'base_charge_bdt', 'express_surcharge_bdt',
      'rush_surcharge_bdt', 'tax_rate', 'lead_days', 'rush_lead_days', 'is_active',
    ],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_settings.json',
    sourceSeed: buildCtSettingsSeed,
    kind: 'object',
  },
];

const EXCLUDED_PRIVATE_TABLES = [
  'login.json',
  'users.json',
  'customers.json',
  'employees.json',
  'orders.json',
  'commerce_orders.json',
  'commerce_order_items.json',
  'commerce_order_status_history.json',
  'commerce_stock_movements.json',
  'ct_measurement_profiles.json',
  'measurement_profiles.json',
  'customer_fabrics.json',
  'payments.json',
  'invoices.json',
  'bank_accounts.json',
  'bank_transactions.json',
  'revoked_sessions.json',
  'idempotency.json',
];

function sanitizeRecord(record: unknown, allowKeys?: string[]): unknown {
  if (!allowKeys || !record || typeof record !== 'object' || Array.isArray(record)) {
    return record;
  }
  const src = record as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of allowKeys) {
    if (key in src && src[key] !== undefined) {
      out[key] = src[key];
    }
  }
  return out;
}

function recordMatchKeys(row: Record<string, unknown>): string[] {
  const keys: string[] = [];
  if (typeof row.id === 'string' && row.id) keys.push(`id:${row.id}`);
  if (typeof row.fabric_id === 'string' && typeof row.garment_type_id === 'string') {
    keys.push(`fg:${row.fabric_id}:${row.garment_type_id}`);
  }
  if (typeof row.option_id === 'string' && typeof row.code === 'string') {
    keys.push(`oc:${row.option_id}:${row.code}`);
  }
  if (typeof row.garment_type_id === 'string' && row.garment_type_id) {
    keys.push(`gt:${row.garment_type_id}`);
  }
  return keys;
}

function mergeMissingFromSeed(localData: unknown, seedData: unknown): unknown {
  if (!Array.isArray(localData) || !Array.isArray(seedData)) return localData;
  const byKey = new Map<string, Record<string, unknown>>();
  for (const row of seedData) {
    if (row && typeof row === 'object' && !Array.isArray(row)) {
      const rec = row as Record<string, unknown>;
      for (const key of recordMatchKeys(rec)) {
        if (!byKey.has(key)) byKey.set(key, rec);
      }
    }
  }
  return localData.map((row) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return row;
    const rec = row as Record<string, unknown>;
    let seedRow: Record<string, unknown> | undefined;
    for (const key of recordMatchKeys(rec)) {
      seedRow = byKey.get(key);
      if (seedRow) break;
    }
    if (!seedRow) return rec;
    const merged: Record<string, unknown> = { ...rec };
    for (const [k, v] of Object.entries(seedRow)) {
      if (merged[k] === undefined && v !== undefined) {
        merged[k] = v;
      }
    }
    return merged;
  });
}

async function readLocalSource(entry: ExportEntry): Promise<{ data: unknown; source: 'server-data' | 'commerceSeed' }> {
  const localPath = path.resolve(SERVER_DATA_DIR, entry.filename);
  const seedData = entry.sourceSeed();
  if (existsSync(localPath)) {
    const raw = await readFile(localPath, 'utf8');
    const parsed = JSON.parse(raw);
    return { data: mergeMissingFromSeed(parsed, seedData), source: 'server-data' };
  }
  return { data: seedData, source: 'commerceSeed' };
}

function stableStringify(data: unknown): string {
  return JSON.stringify(data, null, 2) + '\n';
}

function assertNoForbiddenStrings(serialized: string, filename: string): void {
  if (serialized.includes('পাইনাদী ডরিক মাদানী টাওয়ার')) {
    throw new Error(`Forbidden legacy address string detected in ${filename}`);
  }
  if (serialized.includes('"password_hash"') || serialized.includes('"salt"')) {
    throw new Error(`Sensitive auth field detected in public export ${filename}`);
  }
}

async function writeAtomic(target: string, content: string): Promise<void> {
  JSON.parse(content);
  const tmp = `${target}.${process.pid}.tmp`;
  await writeFile(tmp, content, 'utf8');
  await rename(tmp, target);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const manifestTables: Array<{
    filename: string;
    source: 'server-data' | 'commerceSeed';
    kind: 'array' | 'object';
    record_count: number;
    sha256: string;
    bytes: number;
  }> = [];

  for (const entry of PUBLIC_EXPORT_TABLES) {
    const { data, source } = await readLocalSource(entry);
    let sanitized: unknown;
    let count = 1;

    if (entry.kind === 'array') {
      if (!Array.isArray(data)) {
        throw new Error(`Expected array for ${entry.filename}`);
      }
      if (entry.requiredMinCount && data.length < entry.requiredMinCount) {
        throw new Error(`Export aborted: ${entry.filename} has ${data.length} records (min ${entry.requiredMinCount})`);
      }
      sanitized = data.map((row) => sanitizeRecord(row, entry.allowKeys));
      count = (sanitized as unknown[]).length;
    } else {
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error(`Expected object for ${entry.filename}`);
      }
      sanitized = data;
      count = 1;
    }

    const content = stableStringify(sanitized);
    assertNoForbiddenStrings(content, entry.filename);
    const outPath = path.resolve(OUT_DIR, entry.filename);
    if (!outPath.startsWith(OUT_DIR + path.sep)) {
      throw new Error(`Unsafe export path rejected: ${entry.filename}`);
    }
    await writeAtomic(outPath, content);

    const sha256 = createHash('sha256').update(content).digest('hex');
    manifestTables.push({
      filename: entry.filename,
      source,
      kind: entry.kind,
      record_count: count,
      sha256,
      bytes: Buffer.byteLength(content, 'utf8'),
    });
  }

  const manifest = {
    schema_version: 1,
    scope: 'public_catalog_and_non_sensitive_config_only',
    placement_policy: 'server_bundled_only_never_in_public_dir',
    excluded_private_tables: EXCLUDED_PRIVATE_TABLES,
    tables: manifestTables,
  };

  await writeAtomic(path.resolve(OUT_DIR, 'manifest.json'), stableStringify(manifest));

  console.log(`Exported ${manifestTables.length} approved public tables to database/deployment/`);
  for (const t of manifestTables) {
    console.log(`  - ${t.filename}: ${t.record_count} (${t.source})`);
  }
}

main().catch((err) => {
  console.error('data:export failed:', err);
  process.exit(1);
});
