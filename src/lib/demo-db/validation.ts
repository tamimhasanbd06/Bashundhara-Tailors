import type { DemoOrderStatus, DemoOrderType } from './types';

/**
 * Valid order state transitions strictly enforcing business logic:
 * - Readymade orders bypass tailoring stages (cutting, stitching, measurement_pending).
 * - Custom/mixed orders follow full tailoring lifecycle.
 * - Delivered/cancelled are terminal states.
 */
const READYMADE_TRANSITIONS: Record<DemoOrderStatus, DemoOrderStatus[]> = {
  measurement_pending: ['confirmed', 'cancelled'],
  pending_payment: ['confirmed', 'cancelled'],
  confirmed: ['quality_check', 'ready', 'shipped', 'cancelled'],
  cutting: ['quality_check', 'ready', 'cancelled'],
  stitching: ['quality_check', 'ready', 'cancelled'],
  quality_check: ['ready', 'shipped', 'cancelled'],
  ready: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

const CUSTOM_TRANSITIONS: Record<DemoOrderStatus, DemoOrderStatus[]> = {
  measurement_pending: ['pending_payment', 'confirmed', 'cancelled'],
  pending_payment: ['confirmed', 'cancelled'],
  confirmed: ['cutting', 'cancelled'],
  cutting: ['stitching', 'cancelled'],
  stitching: ['quality_check', 'cancelled'],
  quality_check: ['ready', 'stitching', 'cancelled'],
  ready: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export function isAllowedStatusTransition(
  orderType: DemoOrderType,
  from: DemoOrderStatus,
  to: DemoOrderStatus,
): boolean {
  if (from === to) return false;
  const table = orderType === 'READYMADE' ? READYMADE_TRANSITIONS : CUSTOM_TRANSITIONS;
  return (table[from] ?? []).includes(to);
}

export function getNextAllowedStatuses(
  orderType: DemoOrderType,
  from: DemoOrderStatus,
): DemoOrderStatus[] {
  const table = orderType === 'READYMADE' ? READYMADE_TRANSITIONS : CUSTOM_TRANSITIONS;
  return table[from] ?? [];
}

/**
 * Rejects forbidden sensitive keys from ever entering demo browser storage.
 */
const FORBIDDEN_KEY_PATTERN = /(password|passwd|secret|otp|pin_code|card_number|cvv|session_token|auth_token|private_key)/i;

export function assertNoSensitiveFields(obj: unknown, path = 'root'): void {
  if (!obj || typeof obj !== 'object') return;
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => assertNoSensitiveFields(item, `${path}[${idx}]`));
    return;
  }
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    if (FORBIDDEN_KEY_PATTERN.test(key)) {
      throw new Error(`Security policy violation: forbidden field "${key}" at ${path}`);
    }
    if (value && typeof value === 'object') {
      assertNoSensitiveFields(value, `${path}.${key}`);
    }
  }
}

export function sanitizeText(value: unknown, maxLen = 240): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, maxLen);
}

export function toPositiveInt(value: unknown, fallback = 0): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

export function toNonNegativeYards(value: unknown, fallback = 0): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.round(n * 100) / 100;
}

export function isValidImageBlob(file: Blob): boolean {
  const allowed = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowed.includes(file.type)) return false;
  // Cap temporary demo uploaded images at 2 MB
  return file.size > 0 && file.size <= 2 * 1024 * 1024;
}
