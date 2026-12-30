import {
  readStorageJson,
  STORAGE_KEYS,
  writeStorageJson,
} from '../../services/localStorageStore';
import { createDemoId, getDemoDbConfig } from './configuration';
import { getDemoAdapter } from './database';
import { DEMO_STORES, RESETTABLE_STORES } from './schema';
import { CatalogSeedPayload, seedBaselineIntoDemoDb } from './seed';
import { publishDemoEvent } from './synchronization';
import type { DemoCycleMeta, DemoResetReason } from './types';

/**
 * 24-hour automatic demo database reset lifecycle.
 *
 * Guarantees:
 * - Uses an ABSOLUTE expiration timestamp (`expires_at_ms`).
 * - Refresh, page navigation, orders, or browser restart do NOT extend the 24h cycle.
 * - Cross-tab coordination prevents duplicate simultaneous resets.
 * - Clears ONLY Category B operational stores inside `bashundhara_demo_db`.
 * - NEVER calls `localStorage.clear()` or `sessionStorage.clear()`.
 * - NEVER removes language preference, PWA install state, service worker, or auth cookies.
 */

let inFlightLifecycle: Promise<DemoCycleMeta> | null = null;
let testClockMs: (() => number) | null = null;
let testResetIntervalMs: number | null = null;

export function setDemoClockForTests(fn: (() => number) | null): void {
  testClockMs = fn;
}

export function setDemoResetIntervalForTests(ms: number | null): void {
  testResetIntervalMs = ms;
}

export function nowMs(): number {
  return testClockMs ? testClockMs() : Date.now();
}

function getResetIntervalMs(): number {
  if (testResetIntervalMs && testResetIntervalMs > 0) return testResetIntervalMs;
  return getDemoDbConfig().resetIntervalMs;
}

function buildNewCycleMeta(
  reason: DemoResetReason,
  prev?: DemoCycleMeta | null,
): DemoCycleMeta {
  const cfg = getDemoDbConfig();
  const current = nowMs();
  const iso = new Date(current).toISOString();
  const expiresAtMs = current + getResetIntervalMs();
  return {
    id: 'active_cycle',
    workspace_id: prev?.workspace_id || createDemoId('WS'),
    schema_version: cfg.schemaVersion,
    seed_version: cfg.seedVersion,
    cycle_id: createDemoId('CYC'),
    initialized_at: iso,
    expires_at: new Date(expiresAtMs).toISOString(),
    expires_at_ms: expiresAtMs,
    last_reset_at: iso,
    reset_reason: reason,
    reset_count: (prev?.reset_count ?? 0) + (prev ? 1 : 0),
    seeded: true,
  };
}

function persistMetaHint(meta: DemoCycleMeta): void {
  writeStorageJson(STORAGE_KEYS.demoCycleMeta, {
    workspace_id: meta.workspace_id,
    cycle_id: meta.cycle_id,
    expires_at: meta.expires_at,
    expires_at_ms: meta.expires_at_ms,
    last_reset_at: meta.last_reset_at,
    reset_reason: meta.reset_reason,
    reset_count: meta.reset_count,
  });
}

export function readCachedCycleMetaHint(): Partial<DemoCycleMeta> | null {
  return readStorageJson<Partial<DemoCycleMeta> | null>(STORAGE_KEYS.demoCycleMeta, null);
}

export class DemoCycleExpiredError extends Error {
  readonly code = 'DEMO_CYCLE_EXPIRED';
  constructor(expectedCycleId: string, activeCycleId: string) {
    super(
      `Demo cycle expired (expected ${expectedCycleId}, active ${activeCycleId}). Please refresh and retry.`,
    );
    this.name = 'DemoCycleExpiredError';
  }
}

export function assertCycleMatches(
  expectedCycleId: string | undefined,
  activeCycleId: string,
): void {
  if (expectedCycleId && expectedCycleId !== activeCycleId) {
    throw new DemoCycleExpiredError(expectedCycleId, activeCycleId);
  }
}

let mutationQueue: Promise<unknown> = Promise.resolve();

/**
 * Serializes read-check-write demo transactions both within the current tab
 * (FIFO promise mutex) and across simultaneous browser tabs (Web Locks API).
 * Prevents double-selling the last unit during concurrent purchases.
 */
export async function withDemoMutationLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = async (): Promise<T> => {
    if (
      typeof navigator !== 'undefined' &&
      'locks' in navigator &&
      typeof navigator.locks?.request === 'function'
    ) {
      return navigator.locks.request('bt-demo-db-mutation-lock', { mode: 'exclusive' }, async () =>
        fn(),
      );
    }
    return fn();
  };

  const next = mutationQueue.then(run, run);
  mutationQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function withCrossTabResetLock<T>(fn: () => Promise<T>): Promise<T> {
  if (
    typeof navigator !== 'undefined' &&
    'locks' in navigator &&
    typeof navigator.locks?.request === 'function'
  ) {
    return navigator.locks.request('bt-demo-db-reset-lock', { mode: 'exclusive' }, async () => fn());
  }
  return fn();
}

export async function getActiveCycleMeta(): Promise<DemoCycleMeta | null> {
  const adapter = getDemoAdapter();
  return adapter.get<DemoCycleMeta>(DEMO_STORES.META, 'active_cycle');
}

export async function executeDemoReset(
  reason: DemoResetReason,
  options?: { preloadCatalog?: CatalogSeedPayload; skipBroadcast?: boolean },
): Promise<DemoCycleMeta> {
  return withCrossTabResetLock(async () => {
    const adapter = getDemoAdapter();
    const prev = await adapter.get<DemoCycleMeta>(DEMO_STORES.META, 'active_cycle');

    // If another tab just reset seconds ago during an expiry race, reuse its fresh cycle
    if (reason === 'expired_24h' && prev && prev.expires_at_ms > nowMs() && prev.seeded) {
      persistMetaHint(prev);
      return prev;
    }

    const nextMeta = buildNewCycleMeta(reason, prev);

    // Atomic clear of ONLY Category B temporary operational stores
    await adapter.clearStores(RESETTABLE_STORES);

    // Seed fresh baseline records belonging to the new cycle
    await seedBaselineIntoDemoDb({
      workspaceId: nextMeta.workspace_id,
      cycleId: nextMeta.cycle_id,
      nowIso: nextMeta.initialized_at,
      preloadCatalog: options?.preloadCatalog,
    });

    await adapter.put(DEMO_STORES.META, nextMeta);
    persistMetaHint(nextMeta);

    if (!options?.skipBroadcast) {
      publishDemoEvent('DEMO_RESET', nextMeta.cycle_id);
    }
    return nextMeta;
  });
}

/**
 * Ensures the demo database is initialized and NOT expired before reads/writes.
 * Safe to invoke repeatedly across routes, window focus, visibility change, and PWA launches.
 */
export async function ensureDemoCycleReady(options?: {
  preloadCatalog?: CatalogSeedPayload;
}): Promise<{ meta: DemoCycleMeta; wasReset: boolean; reason: DemoResetReason | null }> {
  if (inFlightLifecycle) {
    const meta = await inFlightLifecycle;
    return { meta, wasReset: false, reason: null };
  }

  let wasReset = false;
  let resetReason: DemoResetReason | null = null;

  inFlightLifecycle = (async () => {
    const cfg = getDemoDbConfig();
    const existing = await getActiveCycleMeta();
    const current = nowMs();

    if (!existing || !existing.seeded) {
      wasReset = true;
      resetReason = 'initial';
      return executeDemoReset('initial', { preloadCatalog: options?.preloadCatalog });
    }

    if (existing.schema_version !== cfg.schemaVersion) {
      wasReset = true;
      resetReason = 'schema_upgrade';
      return executeDemoReset('schema_upgrade', { preloadCatalog: options?.preloadCatalog });
    }

    if (!Number.isFinite(existing.expires_at_ms) || current >= existing.expires_at_ms) {
      wasReset = true;
      resetReason = 'expired_24h';
      return executeDemoReset('expired_24h', { preloadCatalog: options?.preloadCatalog });
    }

    persistMetaHint(existing);
    return existing;
  })();

  try {
    const meta = await inFlightLifecycle;
    return { meta, wasReset, reason: resetReason };
  } finally {
    inFlightLifecycle = null;
  }
}

export function getRemainingCycleTime(meta: DemoCycleMeta | null): {
  expired: boolean;
  remainingMs: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  if (!meta || !Number.isFinite(meta.expires_at_ms)) {
    return { expired: true, remainingMs: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const diff = Math.max(0, meta.expires_at_ms - nowMs());
  const totalSeconds = Math.floor(diff / 1000);
  return {
    expired: diff <= 0,
    remainingMs: diff,
    hours: Math.floor(totalSeconds / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}
