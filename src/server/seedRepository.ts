/**
 * Server-side repository layer for normalized database/seed/*.json tables.
 *
 * Guarantees:
 * - Idempotent seeding: NEVER overwrites existing files in database/seed/ or server-data/
 * - Fail-closed JSON reading: throws CorruptedDataError on invalid JSON
 * - Clean mapping adapters between normalized DB tables, active server-data/ tables, and legacy src/data/ files
 */
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { CorruptedDataError } from './jsonDb';
import {
  BaseEntityRecord,
  SEED_TABLE_NAMES,
  SeedTableName,
  buildAllSeedTables,
} from './seedCatalogBuilder';

const SEED_DIR = path.resolve(process.cwd(), 'database', 'seed');

export const LEGACY_TABLE_ADAPTER_MAP: Readonly<
  Record<
    string,
    {
      normalizedSeedTable: SeedTableName;
      runtimeTable: string | null;
      legacySrcDataFile: string | null;
      notes: string;
    }
  >
> = {
  garments: {
    normalizedSeedTable: 'garments',
    runtimeTable: 'server-data/garments.json',
    legacySrcDataFile: 'src/data/garments_catalog.json',
    notes: '50 normalized items in database/seed/garments.json; runtime server-data stays preserved.',
  },
  fabrics: {
    normalizedSeedTable: 'fabrics',
    runtimeTable: 'server-data/fabrics.json',
    legacySrcDataFile: 'src/data/fabric_categories.json',
    notes: '15 normalized fabrics + 75 color variants in fabric_variants.json.',
  },
  customers: {
    normalizedSeedTable: 'customers',
    runtimeTable: 'server-data/customers.json',
    legacySrcDataFile: 'src/data/customers.json',
    notes: '10 normalized customers linked to customer_addresses & measurement_profiles.',
  },
  employees: {
    normalizedSeedTable: 'employees',
    runtimeTable: 'server-data/employees.json',
    legacySrcDataFile: 'src/data/employees.json',
    notes: '5 employees + 1 admin user linked via users.json & roles.json.',
  },
  orders: {
    normalizedSeedTable: 'orders',
    runtimeTable: 'server-data/orders.json',
    legacySrcDataFile: 'src/data/orders.json',
    notes: '30 orders with order_items, order_status_history & work_orders.',
  },
  sales_invoices: {
    normalizedSeedTable: 'sales_invoices',
    runtimeTable: 'server-data/invoices.json',
    legacySrcDataFile: 'src/data/invoices.json',
    notes: '20 invoices with paid/partial/unpaid + overdue/upcoming due dates.',
  },
  work_orders: {
    normalizedSeedTable: 'work_orders',
    runtimeTable: 'server-data/production_jobs.json',
    legacySrcDataFile: null,
    notes: 'Production job board mapped directly to server-data/production_jobs.json.',
  },
  purchase_orders: {
    normalizedSeedTable: 'purchase_orders',
    runtimeTable: 'server-data/purchases.json',
    legacySrcDataFile: null,
    notes: 'Supplier POs linked with purchase_receipts & supplier_payments.',
  },
  stock_movements: {
    normalizedSeedTable: 'stock_movements',
    runtimeTable: 'server-data/inventory_movements.json',
    legacySrcDataFile: null,
    notes: 'Atomic stock in/out ledger aligned with inventory_movements.json.',
  },
  suppliers: {
    normalizedSeedTable: 'suppliers',
    runtimeTable: 'server-data/suppliers.json',
    legacySrcDataFile: 'src/data/suppliers.json',
    notes: '5 suppliers with billed/paid/due ledger.',
  },
  bank_accounts: {
    normalizedSeedTable: 'bank_accounts',
    runtimeTable: 'server-data/bank_accounts.json',
    legacySrcDataFile: 'src/data/bank_accounts.json',
    notes: 'Cash drawer, bank & simulated MFS accounts.',
  },
  bank_transactions: {
    normalizedSeedTable: 'bank_transactions',
    runtimeTable: 'server-data/bank_transactions.json',
    legacySrcDataFile: 'src/data/bank_transactions.json',
    notes: 'Credit/debit ledger with reconciliation flag.',
  },
  expenses: {
    normalizedSeedTable: 'expenses',
    runtimeTable: 'server-data/expenses.json',
    legacySrcDataFile: null,
    notes: 'Operating expenses posted to bank_accounts.',
  },
  login: {
    normalizedSeedTable: 'login',
    runtimeTable: 'server-data/login.json',
    legacySrcDataFile: null,
    notes: 'database/seed/login.json contains ONLY synthetic placeholder hashes; real auth stays in private server-data/login.json.',
  },
};

function resolveSeedPath(tableName: SeedTableName): string {
  const filePath = path.resolve(SEED_DIR, `${tableName}.json`);
  if (!filePath.startsWith(SEED_DIR + path.sep)) {
    throw new Error(`Unsafe seed table path rejected: ${tableName}`);
  }
  return filePath;
}

/**
 * Writes missing database/seed/*.json files atomically.
 * Existing files are NEVER overwritten (idempotent seeding).
 */
export async function ensureNormalizedSeedFiles(): Promise<{
  created: SeedTableName[];
  skipped: SeedTableName[];
  readOnly?: boolean;
}> {
  if (
    process.env.VERCEL === '1' ||
    Boolean(process.env.VERCEL_ENV) ||
    process.env.BT_STORAGE_MODE === 'memory'
  ) {
    return { created: [], skipped: [...SEED_TABLE_NAMES], readOnly: true };
  }
  try {
    if (!existsSync(SEED_DIR)) {
      await mkdir(SEED_DIR, { recursive: true });
    }
    const dataset = buildAllSeedTables();
    const created: SeedTableName[] = [];
    const skipped: SeedTableName[] = [];

    for (const name of SEED_TABLE_NAMES) {
      const target = resolveSeedPath(name);
      if (existsSync(target)) {
        skipped.push(name);
        continue;
      }
      const serialized = JSON.stringify(dataset[name], null, 2) + '\n';
      JSON.parse(serialized);
      const tmp = path.resolve(SEED_DIR, `.${name}.${Date.now()}.tmp`);
      await writeFile(tmp, serialized, 'utf8');
      await rename(tmp, target);
      created.push(name);
    }
    return { created, skipped };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === 'EROFS' || code === 'EACCES' || code === 'EPERM') {
      return { created: [], skipped: [...SEED_TABLE_NAMES], readOnly: true };
    }
    throw err;
  }
}

/**
 * Reads a normalized seed table from disk (fail-closed on corrupt JSON).
 */
export async function readSeedTable<T extends BaseEntityRecord = BaseEntityRecord>(
  tableName: SeedTableName,
): Promise<T[]> {
  const target = resolveSeedPath(tableName);
  const raw = await readFile(target, 'utf8');
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error(`Expected JSON array in ${tableName}.json`);
    }
    return parsed as T[];
  } catch (err) {
    throw new CorruptedDataError(`database/seed/${tableName}.json`, err);
  }
}

export async function getNormalizedSeedSummary(): Promise<Record<SeedTableName, number>> {
  const summary = {} as Record<SeedTableName, number>;
  for (const name of SEED_TABLE_NAMES) {
    const rows = await readSeedTable(name);
    summary[name] = rows.length;
  }
  return summary;
}
