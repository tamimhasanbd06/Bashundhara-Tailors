/**
 * বসুন্ধরা টেইলার্স — কেন্দ্রীয় ব্রাউজার স্টোরেজ সহায়ক
 *
 * আর্কিটেকচার নীতি:
 * - UI পেজ বা সাধারণ কম্পোনেন্ট থেকে সরাসরি window.localStorage ব্যবহার করা হবে না।
 * - কেবল MockTailorAdapter ও AppContext-এর ডেমো ড্রাফট/পছন্দ এই কেন্দ্রীয় মডিউল দিয়ে রিড/রাইট করবে।
 * - ব্রাউজার স্টোরেজ অনুপলব্ধ হলে (SSR / টেস্ট / প্রাইভেট মোড) স্বয়ংক্রিয়ভাবে মেমোরি ফলব্যাক চালু হয়।
 * - ভবিষ্যতে FrappeTailorAdapter/বাস্তব ডাটাবেজ যুক্ত হলে কেবল অ্যাডাপ্টার স্তর বদলালেই চলবে।
 */

export const STORAGE_KEYS = {
  demoState: 'bt.demo.v1',
  customDraft: 'bt.draft.v1',
  uiPrefs: 'bt.ui.prefs.v1',
  erpState: 'bt.erp.v1',
  readymadeCart: 'bt.rm.cart.v1',
  tailoringDraft: 'bt.ct.draft.v1',
  tailoringMeasurementsSession: 'bt.ct.meas.session.v1',
  directCheckout: 'bt.direct.checkout.v1',
  pwaInstallDismissedUntil: 'bt.pwa.install.dismissedUntil.v1',
  pwaNotifPrefs: 'bt.pwa.notif.prefs.v1',
  demoCycleMeta: 'bt.demo.cycle.meta.v1',
  demoSyncPing: 'bt.demo.sync.ping.v1',
  dailyWelcomeDismissedDate: 'bt.welcome.dismissed.date.v1',
  tabletRailExpanded: 'bt.tablet.rail.expanded.v1',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

const memoryStore = new Map<string, string>();
let storageUnavailable = false;

export function isBrowserStorageAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  if (storageUnavailable) return false;
  try {
    return typeof window.localStorage !== 'undefined';
  } catch {
    storageUnavailable = true;
    return false;
  }
}

export function getStorageWarningBn(): string | null {
  if (typeof window === 'undefined') return null;
  return storageUnavailable
    ? 'ব্রাউজারের স্থায়ী স্টোরেজ পাওয়া যায়নি; পরিবর্তনগুলো কেবল এই সেশনে সংরক্ষিত থাকবে।'
    : null;
}

export function readStorageJson<T>(key: StorageKey, fallback: T): T {
  let raw: string | null = null;
  if (isBrowserStorageAvailable()) {
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      storageUnavailable = true;
      raw = memoryStore.get(key) ?? null;
    }
  } else {
    raw = memoryStore.get(key) ?? null;
  }

  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStorageJson<T>(key: StorageKey, value: T): boolean {
  let serialized: string;
  try {
    serialized = JSON.stringify(value);
  } catch {
    return false;
  }
  memoryStore.set(key, serialized);

  if (!isBrowserStorageAvailable()) return false;
  try {
    window.localStorage.setItem(key, serialized);
    return true;
  } catch {
    storageUnavailable = true;
    return false;
  }
}

export function removeStorageKey(key: StorageKey): void {
  memoryStore.delete(key);
  if (!isBrowserStorageAvailable()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    storageUnavailable = true;
  }
}

export function resetMemoryStorageForTests(): void {
  memoryStore.clear();
  storageUnavailable = false;
}

const sessionMemoryStore = new Map<string, string>();

export function readSessionJson<T>(key: StorageKey, fallback: T): T {
  let raw: string | null = null;
  if (typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined') {
    try {
      raw = window.sessionStorage.getItem(key);
    } catch {
      raw = sessionMemoryStore.get(key) ?? null;
    }
  } else {
    raw = sessionMemoryStore.get(key) ?? null;
  }
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeSessionJson<T>(key: StorageKey, value: T): boolean {
  let serialized: string;
  try {
    serialized = JSON.stringify(value);
  } catch {
    return false;
  }
  sessionMemoryStore.set(key, serialized);
  if (typeof window === 'undefined' || typeof window.sessionStorage === 'undefined') return false;
  try {
    window.sessionStorage.setItem(key, serialized);
    return true;
  } catch {
    return false;
  }
}

export function removeSessionKey(key: StorageKey): void {
  sessionMemoryStore.delete(key);
  if (typeof window === 'undefined' || typeof window.sessionStorage === 'undefined') return;
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}
