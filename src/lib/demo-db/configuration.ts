/**
 * Centralized Phase 11 Demo Mode & Local Database configuration.
 *
 * Security boundary:
 * - Browser-controlled demo flags NEVER grant real server-side authentication,
 *   authorization, or payment verification privileges.
 * - Demo mode is strictly for temporary browser-local demonstration and testing.
 */

export const DEMO_DB_NAME = 'bashundhara_demo_db';
export const DEMO_DB_SCHEMA_VERSION = 1;
export const DEMO_SEED_VERSION = '2026-12-30.v1';
export const DEFAULT_DEMO_RESET_HOURS = 24;
export const MS_PER_HOUR = 3_600_000;
export const DEFAULT_DEMO_RESET_MS = DEFAULT_DEMO_RESET_HOURS * MS_PER_HOUR; // 86,400,000 ms
export const DEMO_BUSINESS_TIMEZONE = 'Asia/Dhaka';

export type DemoStoragePreference = 'indexeddb' | 'memory';

export interface DemoDbConfig {
  appMode: 'demo' | 'production';
  enabled: boolean;
  storagePreference: DemoStoragePreference;
  resetHours: number;
  resetIntervalMs: number;
  syncTabs: boolean;
  dbName: string;
  schemaVersion: number;
  seedVersion: string;
  timezone: string;
}

function parsePositiveHours(raw: string | undefined): number {
  const num = Number(raw);
  if (Number.isFinite(num) && num > 0 && num <= 720) return num;
  return DEFAULT_DEMO_RESET_HOURS;
}

export function getDemoDbConfig(overrides?: Partial<DemoDbConfig>): DemoDbConfig {
  const rawMode = (process.env.NEXT_PUBLIC_APP_MODE || 'demo').trim().toLowerCase();
  const appMode: 'demo' | 'production' = rawMode === 'production' ? 'production' : 'demo';
  const rawStorage = (process.env.NEXT_PUBLIC_DEMO_STORAGE || 'indexeddb').trim().toLowerCase();
  const storagePreference: DemoStoragePreference =
    rawStorage === 'memory' ? 'memory' : 'indexeddb';
  const resetHours = parsePositiveHours(process.env.NEXT_PUBLIC_DEMO_RESET_HOURS);
  const syncTabs = (process.env.NEXT_PUBLIC_DEMO_SYNC_TABS || 'true').trim().toLowerCase() !== 'false';

  const base: DemoDbConfig = {
    appMode,
    enabled: appMode === 'demo',
    storagePreference,
    resetHours,
    resetIntervalMs: Math.round(resetHours * MS_PER_HOUR),
    syncTabs,
    dbName: DEMO_DB_NAME,
    schemaVersion: DEMO_DB_SCHEMA_VERSION,
    seedVersion: DEMO_SEED_VERSION,
    timezone: DEMO_BUSINESS_TIMEZONE,
  };

  if (!overrides) return base;
  const merged = { ...base, ...overrides };
  if (overrides.resetHours !== undefined && overrides.resetIntervalMs === undefined) {
    merged.resetIntervalMs = Math.round(overrides.resetHours * MS_PER_HOUR);
  }
  return merged;
}

export function createDemoId(prefix: string): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}
