/**
 * Compares local server-data/ counts against exported database/deployment/ counts
 * and typed seed builders. Highlights drift without modifying any files.
 *
 * Usage: npm run data:compare
 */
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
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
const DEP_DIR = path.resolve(ROOT, 'database', 'deployment');

const TABLES: Array<{ filename: string; seedCount: () => number }> = [
  { filename: 'rm_categories.json', seedCount: () => buildRmCategoriesSeed().length },
  { filename: 'rm_colors.json', seedCount: () => buildRmColorsSeed().length },
  { filename: 'rm_sizes.json', seedCount: () => buildRmSizesSeed().length },
  { filename: 'rm_products.json', seedCount: () => buildRmProductsSeed().length },
  { filename: 'rm_images.json', seedCount: () => buildRmImagesSeed().length },
  { filename: 'rm_variants.json', seedCount: () => buildRmVariantsSeed().length },
  { filename: 'ct_fabric_countries.json', seedCount: () => buildCtCountriesSeed().length },
  { filename: 'ct_fabrics.json', seedCount: () => buildCtFabricsSeed().length },
  { filename: 'ct_fabric_variants.json', seedCount: () => buildCtFabricVariantsSeed().length },
  { filename: 'ct_garment_types.json', seedCount: () => buildCtGarmentTypesSeed().length },
  { filename: 'ct_fabric_garment_compat.json', seedCount: () => buildCtFabricGarmentCompatSeed().length },
  { filename: 'ct_design_options.json', seedCount: () => buildCtDesignOptionsAndValuesSeed().options.length },
  { filename: 'ct_design_values.json', seedCount: () => buildCtDesignOptionsAndValuesSeed().values.length },
  { filename: 'ct_design_compat_rules.json', seedCount: () => buildCtDesignCompatRulesSeed().length },
  { filename: 'ct_measurement_templates.json', seedCount: () => buildCtMeasurementTemplatesSeed().length },
  { filename: 'ct_consumption_rules.json', seedCount: () => buildCtConsumptionRulesSeed().length },
  { filename: 'ct_tailoring_charges.json', seedCount: () => buildCtTailoringChargesSeed().length },
  { filename: 'ct_settings.json', seedCount: () => (buildCtSettingsSeed() ? 1 : 0) },
];

async function countJson(filePath: string): Promise<string> {
  if (!existsSync(filePath)) return 'MISSING';
  const raw = await readFile(filePath, 'utf8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? String(parsed.length) : '1 (obj)';
}

async function main() {
  console.log('Table                              | server-data | deployment | seed');
  console.log('-----------------------------------+-------------+------------+------');
  let driftCount = 0;

  for (const t of TABLES) {
    const localCount = await countJson(path.resolve(SERVER_DATA_DIR, t.filename));
    const depCount = await countJson(path.resolve(DEP_DIR, t.filename));
    const seed = String(t.seedCount());
    const localNorm = localCount === '1 (obj)' ? '1' : localCount;
    const depNorm = depCount === '1 (obj)' ? '1' : depCount;

    if (depCount === 'MISSING' || depNorm !== seed || (localCount !== 'MISSING' && localNorm !== depNorm)) {
      driftCount++;
    }
    console.log(
      `${t.filename.padEnd(34)} | ${localCount.padEnd(11)} | ${depCount.padEnd(10)} | ${seed}`,
    );
  }

  console.log(`\nDrift / missing entries: ${driftCount}`);
}

main().catch((err) => {
  console.error('data:compare failed:', err);
  process.exit(1);
});
