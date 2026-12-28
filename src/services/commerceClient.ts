import type {
  CustomTailoringDraft,
  DirectCheckoutPayload,
  ReadymadeCartItem,
} from '../domain/commerce';
import {
  readSessionJson,
  readStorageJson,
  removeSessionKey,
  removeStorageKey,
  STORAGE_KEYS,
  writeSessionJson,
  writeStorageJson,
} from './localStorageStore';

/**
 * Centralized browser-draft helpers for Phase 06 commerce flows.
 * Strictly delegates all persistence to src/services/localStorageStore.ts.
 */

export function getReadymadeCart(): ReadymadeCartItem[] {
  const list = readStorageJson<ReadymadeCartItem[]>(STORAGE_KEYS.readymadeCart, []);
  return Array.isArray(list) ? list : [];
}

export function addToReadymadeCart(item: ReadymadeCartItem): ReadymadeCartItem[] {
  const current = getReadymadeCart();
  const existingIdx = current.findIndex((c) => c.variant_id === item.variant_id);
  let next: ReadymadeCartItem[];
  if (existingIdx >= 0) {
    next = current.map((c, idx) =>
      idx === existingIdx
        ? { ...c, qty: Math.min(20, c.qty + Math.max(1, item.qty)) }
        : c,
    );
  } else {
    next = [{ ...item, qty: Math.max(1, Math.min(20, item.qty)) }, ...current];
  }
  writeStorageJson(STORAGE_KEYS.readymadeCart, next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('bt-rm-cart-updated', { detail: next }));
  }
  return next;
}

export function updateReadymadeCartQty(variantId: string, qty: number): ReadymadeCartItem[] {
  const next = getReadymadeCart()
    .map((item) =>
      item.variant_id === variantId
        ? { ...item, qty: Math.max(0, Math.min(20, Math.floor(qty))) }
        : item,
    )
    .filter((item) => item.qty > 0);
  writeStorageJson(STORAGE_KEYS.readymadeCart, next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('bt-rm-cart-updated', { detail: next }));
  }
  return next;
}

export function clearReadymadeCart(): void {
  removeStorageKey(STORAGE_KEYS.readymadeCart);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('bt-rm-cart-updated', { detail: [] }));
  }
}

export function getReadymadeCartCount(): number {
  return getReadymadeCart().reduce((sum, item) => sum + (item.qty || 0), 0);
}

export function setDirectCheckout(payload: DirectCheckoutPayload): void {
  writeStorageJson(STORAGE_KEYS.directCheckout, payload);
}

export function getDirectCheckout(): DirectCheckoutPayload | null {
  return readStorageJson<DirectCheckoutPayload | null>(STORAGE_KEYS.directCheckout, null);
}

export function clearDirectCheckout(): void {
  removeStorageKey(STORAGE_KEYS.directCheckout);
}

export function getCustomTailoringDraft(): CustomTailoringDraft | null {
  const base = readStorageJson<CustomTailoringDraft | null>(STORAGE_KEYS.tailoringDraft, null);
  if (!base) return null;
  const meas = readSessionJson<Record<string, number>>(STORAGE_KEYS.tailoringMeasurementsSession, {});
  return {
    ...base,
    measurements_in: meas && typeof meas === 'object' ? meas : {},
  };
}

export function saveCustomTailoringDraft(draft: CustomTailoringDraft): void {
  // Never store customer body measurements in persistent localStorage
  const { measurements_in, ...nonSensitiveDraft } = draft;
  writeStorageJson(STORAGE_KEYS.tailoringDraft, { ...nonSensitiveDraft, measurements_in: {} });
  if (measurements_in && Object.keys(measurements_in).length > 0) {
    writeSessionJson(STORAGE_KEYS.tailoringMeasurementsSession, measurements_in);
  } else {
    removeSessionKey(STORAGE_KEYS.tailoringMeasurementsSession);
  }
}

export function clearCustomTailoringDraft(): void {
  removeStorageKey(STORAGE_KEYS.tailoringDraft);
  removeSessionKey(STORAGE_KEYS.tailoringMeasurementsSession);
}
