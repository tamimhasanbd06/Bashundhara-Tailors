/**
 * Bashundhara Fabrics & Tailors — PWA Manager Service (Phase 10B–10E)
 *
 * Strictly manages non-sensitive client PWA capabilities:
 * - Service worker registration (production only by default; avoids breaking dev HMR/preview caching)
 * - Update detection & user-approved activation (SKIP_WAITING)
 * - App-owned public cache inspection & cleanup (ONLY `bt-pwa-*` prefixes)
 * - Badging API synchronized with cart count
 * - Web Share API with Clipboard Copy Link fallback
 * - Push notification permission, VAPID readiness check & local demo subscription repository interface
 */

export const BT_PWA_CACHE_PREFIX = 'bt-pwa-';
export const BT_PWA_VERSION = '1.1.1';

export interface NotificationPrefs {
  orderUpdates: boolean;
  fittingReminders: boolean;
  promotions: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  orderUpdates: true,
  fittingReminders: true,
  promotions: false,
};

export interface PushSubscriptionRecord {
  endpoint: string;
  createdAt: string;
  prefs: NotificationPrefs;
  source: 'local-demo' | 'server';
}

/**
 * Repository contract for future durable server-side push subscription storage.
 * Current workspace has no external database; production deployment should implement
 * `/api/notifications/subscriptions` backed by a durable database.
 */
export interface PushSubscriptionRepository {
  readonly mode: 'local-demo' | 'server';
  save(record: PushSubscriptionRecord): Promise<{ ok: boolean; note: string }>;
  remove(endpoint: string): Promise<{ ok: boolean }>;
}

export function isVapidConfigured(): boolean {
  const pubKey =
    typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY : undefined;
  return Boolean(pubKey && pubKey.trim().length >= 20);
}

export function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia('(display-mode: standalone)').matches) return true;
    if (window.matchMedia('(display-mode: window-controls-overlay)').matches) return true;
    const nav = window.navigator as Navigator & { standalone?: boolean };
    return Boolean(nav.standalone);
  } catch {
    return false;
  }
}

export function isIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) && !('MSStream' in window);
}

export function isAndroidDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  return /Android/i.test(ua);
}

export function isSafariBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  return /Safari/i.test(ua) && !/Chrome|CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
}

export function shouldRegisterServiceWorker(): boolean {
  if (typeof window === 'undefined') return false;
  if (!('serviceWorker' in navigator)) return false;
  // Never register over insecure non-localhost HTTP
  const isLocalhost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (window.location.protocol !== 'https:' && !isLocalhost) return false;
  // Register only in production builds unless explicitly opted in for testing
  if (process.env.NODE_ENV === 'production') return true;
  return process.env.NEXT_PUBLIC_ENABLE_DEV_SW === 'true';
}

export async function registerAppServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!shouldRegisterServiceWorker()) return null;
  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    });
    return registration;
  } catch {
    return null;
  }
}

export async function getActiveSwVersion(
  registration: ServiceWorkerRegistration | null,
): Promise<string> {
  const worker = registration?.active;
  if (!worker || typeof MessageChannel === 'undefined') return BT_PWA_VERSION;
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = window.setTimeout(() => resolve(BT_PWA_VERSION), 1200);
    channel.port1.onmessage = (event) => {
      window.clearTimeout(timer);
      const version = event.data?.version;
      resolve(typeof version === 'string' && version ? version : BT_PWA_VERSION);
    };
    try {
      worker.postMessage({ type: 'GET_VERSION' }, [channel.port2]);
    } catch {
      window.clearTimeout(timer);
      resolve(BT_PWA_VERSION);
    }
  });
}

export async function checkServerReachable(timeoutMs = 4000): Promise<boolean> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return false;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('/api/health', {
      cache: 'no-store',
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function getPublicCacheSummary(): Promise<{
  cacheCount: number;
  entryCount: number;
}> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { cacheCount: 0, entryCount: 0 };
  }
  try {
    const names = await window.caches.keys();
    const owned = names.filter((n) => n.startsWith(BT_PWA_CACHE_PREFIX));
    let entryCount = 0;
    for (const name of owned) {
      const cache = await window.caches.open(name);
      const keys = await cache.keys();
      entryCount += keys.length;
    }
    return { cacheCount: owned.length, entryCount };
  } catch {
    return { cacheCount: 0, entryCount: 0 };
  }
}

export async function clearAppPublicCaches(): Promise<number> {
  if (typeof window === 'undefined' || !('caches' in window)) return 0;
  try {
    const names = await window.caches.keys();
    const owned = names.filter((n) => n.startsWith(BT_PWA_CACHE_PREFIX));
    await Promise.all(owned.map((name) => window.caches.delete(name)));
    return owned.length;
  } catch {
    return 0;
  }
}

export async function syncAppBadge(count: number): Promise<void> {
  if (typeof window === 'undefined') return;
  const nav = navigator as Navigator & {
    setAppBadge?: (contents?: number) => Promise<void>;
    clearAppBadge?: () => Promise<void>;
  };
  try {
    if (count > 0 && typeof nav.setAppBadge === 'function') {
      await nav.setAppBadge(Math.min(count, 999));
    } else if (typeof nav.clearAppBadge === 'function') {
      await nav.clearAppBadge();
    }
  } catch {
    // Badging API is optional and unsupported on several browsers
  }
}

export async function shareContent(input: {
  title: string;
  text: string;
  url: string;
}): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (typeof window === 'undefined') return 'failed';

  // Ensure URL is same-origin or valid http(s)
  let safeUrl = input.url;
  try {
    const parsed = new URL(input.url, window.location.origin);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      safeUrl = parsed.href;
    }
  } catch {
    safeUrl = window.location.href;
  }

  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: input.title,
        text: input.text,
        url: safeUrl,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to clipboard copy
    }
  }

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(safeUrl);
      return 'copied';
    } catch {
      return 'failed';
    }
  }

  return 'failed';
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission;
}

export async function triggerLocalDemoNotification(
  title: string,
  body: string,
  url = '/account',
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return false;
  if (Notification.permission !== 'granted') return false;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration('/');
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/icons/icon-192x192.png',
          badge: '/icons/badge-96x96.png',
          tag: 'bt-local-demo',
          data: { url },
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/icons/icon-192x192.png',
      tag: 'bt-local-demo',
    });
    return true;
  } catch {
    return false;
  }
}

export async function requestPublicCatalogSync(): Promise<boolean> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return false;
  try {
    const reg = (await navigator.serviceWorker.ready) as ServiceWorkerRegistration & {
      sync?: { register: (tag: string) => Promise<void> };
    };
    if (reg.sync && typeof reg.sync.register === 'function') {
      await reg.sync.register('bt-refresh-public-catalog');
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export const localDemoPushRepository: PushSubscriptionRepository = {
  mode: 'local-demo',
  async save() {
    return {
      ok: true,
      note: 'Demo mode only: no durable database or VAPID keys configured for server push delivery.',
    };
  },
  async remove() {
    return { ok: true };
  },
};
