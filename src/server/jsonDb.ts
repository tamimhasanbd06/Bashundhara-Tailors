import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  buildBankAccountsSeed,
  buildBankTransactionsSeed,
  buildCustomersSeed,
  buildEmployeesSeed,
  buildExpensesSeed,
  buildFabricsSeed,
  buildGarmentsSeed,
  buildInitialOrdersSeed,
  buildPurchasesSeed,
  buildSuppliersSeed,
  DbBankAccount,
  DbBankTransaction,
  DbCustomer,
  DbEmployee,
  DbExpense,
  DbFabric,
  DbGarment,
  DbInventoryMovement,
  DbInvoice,
  DbOrder,
  DbPayment,
  DbProductionJob,
  DbPurchase,
  DbSupplier,
} from './seedData';

const SERVER_DATA_DIR = path.resolve(process.cwd(), 'server-data');

export type StorageMode = 'local_json_fs' | 'ephemeral_memory_demo';

const globalForStorage = globalThis as typeof globalThis & {
  __btEphemeralTables?: Map<string, string>;
  __btForcedReadOnly?: boolean;
};

function getEphemeralTables(): Map<string, string> {
  if (!globalForStorage.__btEphemeralTables) {
    globalForStorage.__btEphemeralTables = new Map<string, string>();
  }
  return globalForStorage.__btEphemeralTables;
}

function isReadOnlyFsError(err: unknown): boolean {
  const code = (err as NodeJS.ErrnoException | undefined)?.code;
  return code === 'EROFS' || code === 'EACCES' || code === 'EPERM';
}

export function isReadOnlyRuntime(): boolean {
  return (
    globalForStorage.__btForcedReadOnly === true ||
    process.env.VERCEL === '1' ||
    Boolean(process.env.VERCEL_ENV) ||
    process.env.BT_STORAGE_MODE === 'memory'
  );
}

export function getStorageMode(): StorageMode {
  return isReadOnlyRuntime() ? 'ephemeral_memory_demo' : 'local_json_fs';
}

export function getAppMode(): 'demo' | 'standard' {
  if (process.env.APP_MODE === 'demo') return 'demo';
  if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') return 'demo';
  if (isReadOnlyRuntime()) return 'demo';
  return 'standard';
}

export function getPaymentMode(): 'simulation' {
  return 'simulation';
}

export function resetStorageModeForTests(): void {
  globalForStorage.__btForcedReadOnly = false;
  getEphemeralTables().clear();
}

const lockQueues = new Map<string, Promise<unknown>>();

function resolveSafeTablePath(filename: string): string {
  const safeBase = path.basename(filename);
  const resolved = path.resolve(SERVER_DATA_DIR, safeBase);
  if (!resolved.startsWith(SERVER_DATA_DIR + path.sep)) {
    throw new Error('Unsafe storage path rejected');
  }
  return resolved;
}

async function ensureDir(): Promise<boolean> {
  if (isReadOnlyRuntime()) return false;
  if (!existsSync(SERVER_DATA_DIR)) {
    try {
      await mkdir(SERVER_DATA_DIR, { recursive: true });
    } catch (err) {
      if (isReadOnlyFsError(err)) {
        globalForStorage.__btForcedReadOnly = true;
        return false;
      }
      throw err;
    }
  }
  return true;
}

export async function withDbLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = lockQueues.get(key) ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((res) => {
    release = res;
  });
  lockQueues.set(key, prev.then(() => next));
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

export class CorruptedDataError extends Error {
  constructor(
    public readonly filename: string,
    cause?: unknown,
  ) {
    super(`Corrupted JSON data detected in ${filename}; refusing to overwrite with seed data.`);
    this.name = 'CorruptedDataError';
    if (cause) (this as { cause?: unknown }).cause = cause;
  }
}

export class VersionConflictError extends Error {
  constructor(
    public readonly entity: string,
    public readonly expectedVersion: number,
    public readonly actualVersion: number,
  ) {
    super(
      `Version conflict on ${entity}: expected v${expectedVersion}, found v${actualVersion}.`,
    );
    this.name = 'VersionConflictError';
  }
}

export function assertRecordVersion(
  entity: string,
  currentVersion: number | undefined,
  expectedVersion: number | undefined,
): void {
  if (expectedVersion === undefined) return;
  const actual = currentVersion ?? 1;
  if (actual !== expectedVersion) {
    throw new VersionConflictError(entity, expectedVersion, actual);
  }
}

export function bumpRecordVersion<T extends { _version?: number }>(record: T): T {
  return { ...record, _version: (record._version ?? 1) + 1 };
}

function serializeValidated(data: unknown, label: string): string {
  const json = JSON.stringify(data, null, 2) + '\n';
  // Validate round-trip JSON integrity before writing staged temp file.
  JSON.parse(json);
  if (!json.length) throw new Error(`Serialized payload for ${label} is empty`);
  return json;
}

interface WalEntry {
  tx_id: string;
  created_at: string;
  files: Array<{ filename: string; content: string }>;
}

const WAL_FILENAME = '.wal.json';
let walRecovered = false;
let walRecovering = false;

async function ensureWalRecovered(): Promise<void> {
  if (walRecovered || walRecovering || isReadOnlyRuntime()) return;
  walRecovering = true;
  try {
    const writable = await ensureDir();
    if (!writable) {
      walRecovered = true;
      return;
    }
    const walPath = resolveSafeTablePath(WAL_FILENAME);
    if (existsSync(walPath)) {
      const raw = await readFile(walPath, 'utf8');
      let entry: WalEntry;
      try {
        entry = JSON.parse(raw) as WalEntry;
      } catch (err) {
        throw new CorruptedDataError(WAL_FILENAME, err);
      }
      if (entry && Array.isArray(entry.files)) {
        for (const f of entry.files) {
          // Validate staged recovery content before replacing target file
          JSON.parse(f.content);
          const target = resolveSafeTablePath(f.filename);
          const tmp = resolveSafeTablePath(`.${f.filename}.recover.${Date.now()}.tmp`);
          await writeFile(tmp, f.content, 'utf8');
          await rename(tmp, target);
        }
      }
      const { unlink } = await import('node:fs/promises');
      await unlink(walPath).catch(() => undefined);
    }
    walRecovered = true;
  } catch (err) {
    if (isReadOnlyFsError(err)) {
      globalForStorage.__btForcedReadOnly = true;
      walRecovered = true;
      return;
    }
    throw err;
  } finally {
    walRecovering = false;
  }
}

export function resetWalRecoveryFlagForTests(): void {
  walRecovered = false;
}

export async function writeAtomicMulti(
  txId: string,
  writes: Array<{ filename: string; data: unknown }>,
): Promise<void> {
  const serialized = writes.map((w) => ({
    filename: path.basename(w.filename),
    content: serializeValidated(w.data, w.filename),
  }));

  const writable = await ensureDir();
  if (!writable) {
    const mem = getEphemeralTables();
    for (const file of serialized) {
      mem.set(file.filename, file.content);
    }
    return;
  }

  try {
    const walPath = resolveSafeTablePath(WAL_FILENAME);
    const walTmp = resolveSafeTablePath(`${WAL_FILENAME}.${Date.now()}.tmp`);
    const walPayload: WalEntry = {
      tx_id: txId,
      created_at: new Date().toISOString(),
      files: serialized,
    };
    await writeFile(walTmp, serializeValidated(walPayload, WAL_FILENAME), 'utf8');
    await rename(walTmp, walPath);

    for (const file of serialized) {
      const target = resolveSafeTablePath(file.filename);
      const tmp = resolveSafeTablePath(`.${file.filename}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`);
      await writeFile(tmp, file.content, 'utf8');
      await rename(tmp, target);
    }

    const { unlink } = await import('node:fs/promises');
    await unlink(walPath).catch(() => undefined);
  } catch (err) {
    if (isReadOnlyFsError(err)) {
      globalForStorage.__btForcedReadOnly = true;
      const mem = getEphemeralTables();
      for (const file of serialized) {
        mem.set(file.filename, file.content);
      }
      return;
    }
    throw err;
  }
}

export async function recoverWalNow(): Promise<boolean> {
  if (isReadOnlyRuntime()) return false;
  walRecovered = false;
  const walPath = resolveSafeTablePath(WAL_FILENAME);
  const hadWal = existsSync(walPath);
  await ensureWalRecovered();
  return hadWal;
}

function readFromEphemeralOrSeed<T>(safeBase: string, seedFactory: () => T): T {
  const mem = getEphemeralTables();
  const cached = mem.get(safeBase);
  if (cached !== undefined) {
    try {
      return JSON.parse(cached) as T;
    } catch (err) {
      throw new CorruptedDataError(safeBase, err);
    }
  }
  const initial = seedFactory();
  const validated = serializeValidated(initial, safeBase);
  mem.set(safeBase, validated);
  return JSON.parse(validated) as T;
}

export async function readJsonTable<T>(filename: string, seedFactory: () => T): Promise<T> {
  const safeBase = path.basename(filename);
  if (isReadOnlyRuntime()) {
    return readFromEphemeralOrSeed(safeBase, seedFactory);
  }

  await ensureWalRecovered();
  const writable = await ensureDir();
  if (!writable) {
    return readFromEphemeralOrSeed(safeBase, seedFactory);
  }

  const target = resolveSafeTablePath(safeBase);
  let raw: string;
  try {
    raw = await readFile(target, 'utf8');
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    // Only seed when the runtime file truly does not exist yet; preserve existing data on errors.
    if (code === 'ENOENT') {
      const initial = seedFactory();
      await writeJsonTable(safeBase, initial);
      return initial;
    }
    if (isReadOnlyFsError(err)) {
      globalForStorage.__btForcedReadOnly = true;
      return readFromEphemeralOrSeed(safeBase, seedFactory);
    }
    throw err;
  }
  try {
    return JSON.parse(raw) as T;
  } catch (err) {
    // NEVER silently overwrite corrupted JSON with seed data.
    throw new CorruptedDataError(safeBase, err);
  }
}

export async function writeJsonTable<T>(filename: string, data: T): Promise<void> {
  const safeBase = path.basename(filename);
  const validated = serializeValidated(data, safeBase);

  const writable = await ensureDir();
  if (!writable) {
    getEphemeralTables().set(safeBase, validated);
    return;
  }

  try {
    const target = resolveSafeTablePath(safeBase);
    const tmp = resolveSafeTablePath(`.${safeBase}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`);
    await writeFile(tmp, validated, 'utf8');
    await rename(tmp, target);
  } catch (err) {
    if (isReadOnlyFsError(err)) {
      globalForStorage.__btForcedReadOnly = true;
      getEphemeralTables().set(safeBase, validated);
      return;
    }
    throw err;
  }
}

/**
 * Persistent idempotency ledger to guarantee zero duplicate payment/stock postings.
 */
type IdempotencyMap = Record<string, { created_at: string; result: unknown }>;

export async function checkIdempotency<T>(key: string | null | undefined): Promise<T | null> {
  const clean = key?.trim();
  if (!clean) return null;
  const map = await readJsonTable<IdempotencyMap>('idempotency.json', () => ({}));
  return map[clean] ? (map[clean].result as T) : null;
}

export async function recordIdempotency<T>(key: string | null | undefined, result: T): Promise<void> {
  const clean = key?.trim();
  if (!clean) return;
  const map = await readJsonTable<IdempotencyMap>('idempotency.json', () => ({}));
  map[clean] = { created_at: new Date().toISOString(), result };
  await writeJsonTable('idempotency.json', map);
}

export type RevokedSessionMap = Record<string, number>;
export const readRevokedSessions = () =>
  readJsonTable<RevokedSessionMap>('revoked_sessions.json', () => ({}));
export const writeRevokedSessions = (d: RevokedSessionMap) =>
  writeJsonTable('revoked_sessions.json', d);

export interface DbCustomerFabric {
  id: string;
  customer_id: string;
  order_id: string;
  order_no: string;
  note_bn: string;
  yards: number;
  received_date: string;
  status: 'in_custody' | 'used' | 'returned';
  created_at: string;
  updated_at: string;
  version: number;
}

export const readCustomerFabrics = () =>
  readJsonTable<DbCustomerFabric[]>('customer_fabrics.json', () => []);
export const writeCustomerFabrics = (d: DbCustomerFabric[]) =>
  writeJsonTable('customer_fabrics.json', d);

export const readGarments = () => readJsonTable<DbGarment[]>('garments.json', buildGarmentsSeed);
export const readFabrics = () => readJsonTable<DbFabric[]>('fabrics.json', buildFabricsSeed);
export const writeFabrics = (d: DbFabric[]) => writeJsonTable('fabrics.json', d);
export const readCustomers = () => readJsonTable<DbCustomer[]>('customers.json', buildCustomersSeed);
export const readEmployees = () => readJsonTable<DbEmployee[]>('employees.json', buildEmployeesSeed);
export const writeEmployees = (d: DbEmployee[]) => writeJsonTable('employees.json', d);
export const readSuppliers = () => readJsonTable<DbSupplier[]>('suppliers.json', buildSuppliersSeed);
export const writeSuppliers = (d: DbSupplier[]) => writeJsonTable('suppliers.json', d);
export const readOrders = () => readJsonTable<DbOrder[]>('orders.json', buildInitialOrdersSeed);
export const writeOrders = (d: DbOrder[]) => writeJsonTable('orders.json', d);

export const readProductionJobs = () =>
  readJsonTable<DbProductionJob[]>('production_jobs.json', () => {
    const orders = buildInitialOrdersSeed();
    const garments = new Map(buildGarmentsSeed().map((g) => [g.id, g.name_bn]));
    return orders.map((o, i) => ({
      id: `JOB-${4001 + i}`,
      order_id: o.id,
      order_no: o.order_no,
      customer_id: o.customer_id,
      garment_name_bn: garments.get(o.garment_id) ?? o.garment_id,
      assigned_employee_id: o.assigned_employee_id,
      stage: o.status,
      updated_at: o.created_at,
      note_bn: 'নিয়মিত কাজ চলমান',
    }));
  });
export const writeProductionJobs = (d: DbProductionJob[]) => writeJsonTable('production_jobs.json', d);

export const readInvoices = () =>
  readJsonTable<DbInvoice[]>('invoices.json', () =>
    buildInitialOrdersSeed().map((o, i) => ({
      id: `INV-${3001 + i}`,
      order_id: o.id,
      order_no: o.order_no,
      customer_id: o.customer_id,
      issued_date: o.created_at,
      subtotal_bdt: o.subtotal_bdt,
      discount_bdt: o.discount_bdt,
      tax_bdt: o.tax_bdt,
      total_bdt: o.total_bdt,
      paid_bdt: o.advance_bdt,
      due_bdt: o.due_bdt,
      payment_status: o.due_bdt === 0 ? 'paid' : o.advance_bdt > 0 ? 'partial' : 'unpaid',
    })),
  );
export const writeInvoices = (d: DbInvoice[]) => writeJsonTable('invoices.json', d);

export const readPurchases = () => readJsonTable<DbPurchase[]>('purchases.json', buildPurchasesSeed);
export const writePurchases = (d: DbPurchase[]) => writeJsonTable('purchases.json', d);

export const readInventoryMovements = () =>
  readJsonTable<DbInventoryMovement[]>('inventory_movements.json', () =>
    buildPurchasesSeed().map((p, i) => ({
      id: `MOV-${1001 + i}`,
      fabric_id: p.fabric_id,
      type: 'purchase_in',
      yards_delta: p.yards,
      ref_id: p.id,
      note_bn: `চালান ${p.challan_no} স্টকে গৃহীত`,
      created_at: p.date,
    })),
  );
export const writeInventoryMovements = (d: DbInventoryMovement[]) =>
  writeJsonTable('inventory_movements.json', d);

export const readPayments = () =>
  readJsonTable<DbPayment[]>('payments.json', () =>
    buildInitialOrdersSeed().map((o, i) => ({
      id: `PAY-${5001 + i}`,
      direction: 'in',
      party_type: 'customer',
      party_id: o.customer_id,
      invoice_id: `INV-${3001 + i}`,
      account_id: i % 3 === 0 ? 'BA-01' : i % 3 === 1 ? 'BA-02' : 'BA-04',
      method: i % 3 === 2 ? 'bkash_sim' : i % 3 === 1 ? 'bank' : 'cash',
      amount_bdt: o.advance_bdt,
      date: o.created_at,
      ref: `SIM-${o.order_no}`,
      is_simulation: true,
      note_bn: 'পেমেন্ট সিমুলেশন — বাস্তব গেটওয়ে সংযুক্ত নয়',
    })),
  );
export const writePayments = (d: DbPayment[]) => writeJsonTable('payments.json', d);

export const readExpenses = () => readJsonTable<DbExpense[]>('expenses.json', buildExpensesSeed);
export const writeExpenses = (d: DbExpense[]) => writeJsonTable('expenses.json', d);

export const readBankAccounts = () =>
  readJsonTable<DbBankAccount[]>('bank_accounts.json', buildBankAccountsSeed);
export const writeBankAccounts = (d: DbBankAccount[]) => writeJsonTable('bank_accounts.json', d);

export const readBankTransactions = () =>
  readJsonTable<DbBankTransaction[]>('bank_transactions.json', buildBankTransactionsSeed);
export const writeBankTransactions = (d: DbBankTransaction[]) =>
  writeJsonTable('bank_transactions.json', d);
