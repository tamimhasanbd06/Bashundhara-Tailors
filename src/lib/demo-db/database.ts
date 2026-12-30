import { DEMO_DB_NAME, DEMO_DB_SCHEMA_VERSION, getDemoDbConfig } from './configuration';
import { DEMO_STORE_SCHEMAS } from './schema';
import type { DemoRepositoryAdapter, DemoStorageKind } from './types';

/**
 * In-memory fallback adapter used ONLY when IndexedDB is unavailable
 * (e.g., SSR, restricted private browsing, or Node unit tests).
 * Explicitly exposes `storageKind = 'memory-fallback'` so UI never falsely
 * claims durable browser persistence.
 */
export class MemoryDemoAdapter implements DemoRepositoryAdapter {
  readonly storageKind: DemoStorageKind = 'memory-fallback';
  private stores = new Map<string, Map<string, unknown>>();

  private ensureStore(name: string): Map<string, unknown> {
    let map = this.stores.get(name);
    if (!map) {
      map = new Map<string, unknown>();
      this.stores.set(name, map);
    }
    return map;
  }

  async get<T>(storeName: string, key: string): Promise<T | null> {
    const val = this.ensureStore(storeName).get(key);
    return val !== undefined ? (structuredClone(val) as T) : null;
  }

  async getAll<T>(storeName: string): Promise<T[]> {
    return [...this.ensureStore(storeName).values()].map((v) => structuredClone(v) as T);
  }

  async put<T extends { id: string }>(storeName: string, record: T): Promise<void> {
    this.ensureStore(storeName).set(record.id, structuredClone(record));
  }

  async putMany<T extends { id: string }>(storeName: string, records: T[]): Promise<void> {
    const map = this.ensureStore(storeName);
    for (const r of records) {
      map.set(r.id, structuredClone(r));
    }
  }

  async delete(storeName: string, key: string): Promise<void> {
    this.ensureStore(storeName).delete(key);
  }

  async clearStores(storeNames: string[]): Promise<void> {
    for (const name of storeNames) {
      this.ensureStore(name).clear();
    }
  }

  async estimateUsageBytes(): Promise<number> {
    let bytes = 0;
    for (const map of this.stores.values()) {
      for (const value of map.values()) {
        try {
          bytes += JSON.stringify(value).length * 2;
        } catch {
          // skip blobs
        }
      }
    }
    return bytes;
  }
}

/**
 * Primary browser-local transactional IndexedDB adapter (`bashundhara_demo_db`).
 */
export class IndexedDbDemoAdapter implements DemoRepositoryAdapter {
  readonly storageKind: DemoStorageKind = 'indexeddb';
  private dbPromise: Promise<IDBDatabase> | null = null;
  private readonly dbName: string;
  private readonly schemaVersion: number;

  constructor(dbName = DEMO_DB_NAME, schemaVersion = DEMO_DB_SCHEMA_VERSION) {
    this.dbName = dbName;
    this.schemaVersion = schemaVersion;
  }

  private open(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      try {
        const req = window.indexedDB.open(this.dbName, this.schemaVersion);
        req.onupgradeneeded = () => {
          const db = req.result;
          for (const spec of DEMO_STORE_SCHEMAS) {
            let store: IDBObjectStore;
            if (!db.objectStoreNames.contains(spec.name)) {
              store = db.createObjectStore(spec.name, { keyPath: spec.keyPath });
            } else {
              store = req.transaction!.objectStore(spec.name);
            }
            for (const idx of spec.indexes) {
              if (!store.indexNames.contains(idx.name)) {
                store.createIndex(idx.name, idx.keyPath, { unique: Boolean(idx.unique) });
              }
            }
          }
        };
        req.onsuccess = () => {
          const db = req.result;
          db.onversionchange = () => {
            db.close();
            this.dbPromise = null;
          };
          resolve(db);
        };
        req.onerror = () => {
          this.dbPromise = null;
          reject(req.error ?? new Error('Failed to open IndexedDB'));
        };
        req.onblocked = () => {
          this.dbPromise = null;
          reject(new Error('IndexedDB upgrade blocked by another open tab'));
        };
      } catch (err) {
        this.dbPromise = null;
        reject(err);
      }
    });
    return this.dbPromise;
  }

  async get<T>(storeName: string, key: string): Promise<T | null> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  }

  async getAll<T>(storeName: string): Promise<T[]> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  }

  async put<T extends { id: string }>(storeName: string, record: T): Promise<void> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB write aborted'));
    });
  }

  async putMany<T extends { id: string }>(storeName: string, records: T[]): Promise<void> {
    if (records.length === 0) return;
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const rec of records) {
        store.put(rec);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB batch write failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB batch write aborted'));
    });
  }

  async delete(storeName: string, key: string): Promise<void> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async clearStores(storeNames: string[]): Promise<void> {
    if (storeNames.length === 0) return;
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeNames, 'readwrite');
      for (const name of storeNames) {
        tx.objectStore(name).clear();
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB clear failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB clear aborted'));
    });
  }

  /**
   * Executes multiple store puts inside a single atomic IndexedDB transaction.
   */
  async runAtomicWrites(
    writes: Array<{ storeName: string; records: Array<{ id: string }> }>,
  ): Promise<void> {
    const storeNames = [...new Set(writes.map((w) => w.storeName))];
    if (storeNames.length === 0) return;
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeNames, 'readwrite');
      for (const w of writes) {
        const store = tx.objectStore(w.storeName);
        for (const rec of w.records) {
          store.put(rec);
        }
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB atomic transaction failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB atomic transaction aborted'));
    });
  }

  async estimateUsageBytes(): Promise<number> {
    try {
      if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
        const est = await navigator.storage.estimate();
        if (typeof est.usage === 'number') return est.usage;
      }
    } catch {
      // ignore
    }
    return 0;
  }
}

let activeAdapter: DemoRepositoryAdapter | null = null;

export function isIndexedDbAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return typeof window.indexedDB !== 'undefined' && window.indexedDB !== null;
  } catch {
    return false;
  }
}

export function getDemoAdapter(): DemoRepositoryAdapter {
  if (activeAdapter) return activeAdapter;
  const cfg = getDemoDbConfig();
  if (cfg.storagePreference === 'indexeddb' && isIndexedDbAvailable()) {
    activeAdapter = new IndexedDbDemoAdapter(cfg.dbName, cfg.schemaVersion);
  } else {
    activeAdapter = new MemoryDemoAdapter();
  }
  return activeAdapter;
}

/**
 * Allows unit tests to inject a fresh isolated adapter without touching real IndexedDB.
 */
export function setDemoAdapterForTests(adapter: DemoRepositoryAdapter | null): void {
  activeAdapter = adapter;
}

export async function runAtomicBatch(
  writes: Array<{ storeName: string; records: Array<{ id: string }> }>,
): Promise<void> {
  const adapter = getDemoAdapter();
  if (adapter instanceof IndexedDbDemoAdapter) {
    await adapter.runAtomicWrites(writes);
    return;
  }
  for (const w of writes) {
    await adapter.putMany(w.storeName, w.records);
  }
}
