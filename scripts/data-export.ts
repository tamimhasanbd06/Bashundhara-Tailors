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
    allowKeys: ['id', 'slug', 'name_bn', 'name_en', 'description_bn', 'description_en', 'image_url', 'sort_order', 'is_active'],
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
      'short_desc_bn', 'short_desc_en', 'description_bn', 'description_en',
      'fabric_note_bn', 'fabric_note_en', 'care_bn', 'care_en',
      'fit_bn', 'fit_en', 'base_price_bdt', 'badge_bn', 'badge_en',
      'featured', 'is_active', 'size_guide',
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
    allowKeys: ['id', 'code', 'name_bn', 'name_en', 'flag_label', 'heritage_bn', 'heritage_en', 'sort_order', 'is_active'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_fabrics.json',
    sourceSeed: buildCtFabricsSeed,
    allowKeys: [
      'id', 'country_id', 'slug', 'name_bn', 'name_en', 'fabric_type',
      'composition_bn', 'composition_en', 'weight_gsm', 'width_in', 'season_bn', 'season_en',
      'price_per_yard_bdt', 'description_bn', 'description_en', 'care_bn', 'care_en',
      'image_url', 'stock_yards', 'is_active',
    ],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_fabric_variants.json',
    sourceSeed: buildCtFabricVariantsSeed,
    allowKeys: ['id', 'fabric_id', 'color_name_bn', 'color_name_en', 'color_hex', 'pattern_bn', 'pattern_en', 'sku', 'price_per_yard_bdt', 'stock_yards', 'image_url', 'is_active'],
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
    allowKeys: ['fabric_id', 'garment_type_id', 'recommended', 'note_bn', 'note_en'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_design_options.json',
    sourceSeed: () => buildCtDesignOptionsAndValuesSeed().options,
    allowKeys: ['id', 'garment_type_id', 'key', 'label_bn', 'label_en', 'help_bn', 'help_en', 'required', 'sort_order', 'is_active'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_design_values.json',
    sourceSeed: () => buildCtDesignOptionsAndValuesSeed().values,
    allowKeys: ['id', 'option_id', 'code', 'label_bn', 'label_en', 'desc_bn', 'desc_en', 'illustration_key', 'surcharge_bdt', 'extra_yards', 'is_default', 'sort_order', 'is_active'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_design_compat_rules.json',
    sourceSeed: buildCtDesignCompatRulesSeed,
    allowKeys: ['id', 'garment_type_id', 'when_option_key', 'when_value_code', 'disable_option_key', 'disable_value_codes', 'reason_bn', 'reason_en', 'is_active'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_measurement_templates.json',
    sourceSeed: buildCtMeasurementTemplatesSeed,
    allowKeys: ['garment_type_id', 'title_bn', 'title_en', 'guide_note_bn', 'guide_note_en', 'fields'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_consumption_rules.json',
    sourceSeed: buildCtConsumptionRulesSeed,
    allowKeys: ['garment_type_id', 'base_yards', 'tall_extra_yards', 'tall_threshold_in', 'wide_chest_extra_yards', 'wide_chest_threshold_in', 'wide_waist_extra_yards', 'wide_waist_threshold_in', 'min_yards', 'max_yards'],
    requiredMinCount: 1,
    kind: 'array',
  },
  {
    filename: 'ct_tailoring_charges.json',
    sourceSeed: buildCtTailoringChargesSeed,
    allowKeys: ['garment_type_id', 'base_charge_bdt', 'rush_surcharge_bdt', 'lead_days', 'rush_lead_days', 'is_active'],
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

async function readLocalSource(entry: ExportEntry): Promise<{ data: unknown; source: 'server-data' | 'commerceSeed' }> {
  const localPath = path.resolve(SERVER_DATA_DIR, entry.filename);
  if (existsSync(localPath)) {
    const raw = await readFile(localPath, 'utf8');
    const parsed = JSON.parse(raw);
    return { data: parsed, source: 'server-data' };
  }
  return { data: entry.sourceSeed(), source: 'commerceSeed' };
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
