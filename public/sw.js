/* eslint-disable no-restricted-globals */
/**
 * Bashundhara Fabrics & Tailors — Service Worker (Phase 10C)
 *
 * Security & Caching Principles:
 * - Strict allowlist caching ONLY for public static assets, icons, public images, and public catalog GET endpoints.
 * - Strict network-only bypass for authentication, ERP/private APIs, orders, payments, measurements,
 *   invoices, admin/employee/desk/account/checkout/login routes, non-GET requests, RSC payloads,
 *   Range requests, and responses with Cache-Control: private / no-store.
 * - Offline navigation gracefully falls back to `/offline`.
 * - User-approved update activation via postMessage({ type: 'SKIP_WAITING' }).
 */

const BT_SW_VERSION = '1.1.1';
const CACHE_PREFIX = 'bt-pwa-';
const SHELL_CACHE = `${CACHE_PREFIX}shell-${BT_SW_VERSION}`;
const ASSET_CACHE = `${CACHE_PREFIX}assets-${BT_SW_VERSION}`;
const IMAGE_CACHE = `${CACHE_PREFIX}images-${BT_SW_VERSION}`;
const CATALOG_CACHE = `${CACHE_PREFIX}catalog-${BT_SW_VERSION}`;

const CURRENT_CACHES = new Set([SHELL_CACHE, ASSET_CACHE, IMAGE_CACHE, CATALOG_CACHE]);

const MAX_IMAGE_ENTRIES = 80;
const MAX_CATALOG_ENTRIES = 30;
const MAX_ASSET_ENTRIES = 100;

const PRECACHE_URLS = [
  '/offline',
  '/manifest.webmanifest',
  '/icon.svg',
  '/assets/brand/logo.svg',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/badge-96x96.png',
  '/icons/apple-touch-icon.png',
];

const PRIVATE_ROUTE_PREFIXES = [
  '/api/auth',
  '/api/erp',
  '/api/commerce/orders',
  '/api/commerce/payments',
  '/api/commerce/measurements',
  '/api/commerce/admin',
  '/api/health',
  '/api/me',
  '/login',
  '/account',
  '/admin',
  '/employee',
  '/desk',
  '/checkout',
  '/commerce-checkout',
  '/cart',
  '/custom-order',
  '/track-order',
];

const PUBLIC_CATALOG_API_PREFIXES = [
  '/api/commerce/readymade',
  '/api/commerce/custom-tailoring',
  '/api/public/',
];

const PUBLIC_NAV_FALLBACK_EXCLUDED = [
  '/login',
  '/account',
  '/admin',
  '/employee',
  '/desk',
  '/checkout',
  '/commerce-checkout',
];

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

function isRscOrNextData(request, url) {
  if (url.searchParams.has('_rsc')) return true;
  if (request.headers.get('RSC') === '1') return true;
  if (request.headers.get('Next-Router-State-Tree')) return true;
  if (request.headers.get('Next-Router-Prefetch') === '1') return true;
  if (url.pathname.startsWith('/_next/data/')) return true;
  return false;
}

function matchesPrefix(pathname, prefix) {
  if (prefix.endsWith('/')) return pathname.startsWith(prefix);
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function isPrivatePath(pathname) {
  return PRIVATE_ROUTE_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

function isPublicCatalogApi(pathname) {
  return PUBLIC_CATALOG_API_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

function isCacheableResponse(response, allowOpaque = false) {
  if (!response) return false;
  if (allowOpaque && response.type === 'opaque') return true;
  if (!response.ok || response.status !== 200) return false;
  if (response.type !== 'basic' && response.type !== 'cors') return false;
  const cacheControl = (response.headers.get('Cache-Control') || '').toLowerCase();
  if (cacheControl.includes('no-store') || cacheControl.includes('private')) return false;
  return true;
}

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const toDelete = keys.slice(0, keys.length - maxEntries);
    await Promise.all(toDelete.map((key) => cache.delete(key)));
  } catch {
    // Ignore storage quota cleanup errors safely
  }
}

async function putInCache(cacheName, request, response, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response);
    if (maxEntries) {
      await trimCache(cacheName, maxEntries);
    }
  } catch {
    // Ignore quota failures gracefully
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      await Promise.allSettled(
        PRECACHE_URLS.map(async (url) => {
          try {
            const response = await fetch(url, { cache: 'reload' });
            if (response && response.ok) {
              await cache.put(url, response);
            }
          } catch {
            // Allow install to proceed even if an optional asset temporarily fails
          }
        }),
      );
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && !CURRENT_CACHES.has(name))
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

async function handleNavigationRequest(request, url) {
  try {
    const networkResponse = await fetch(request);
    return networkResponse;
  } catch {
    // Always return the dedicated bilingual offline page for navigations
    const isExcluded = PUBLIC_NAV_FALLBACK_EXCLUDED.some(
      (prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`),
    );
    const cache = await caches.open(SHELL_CACHE);
    const offlinePage = await cache.match('/offline');
    if (offlinePage) {
      return offlinePage;
    }
    const label = isExcluded
      ? 'ইন্টারনেট সংযোগ ছাড়া লগইন বা চেকআউট করা যাবে না।'
      : 'ইন্টারনেট সংযোগ নেই। অনুগ্রহ করে পরে আবার চেষ্টা করুন।';
    return new Response(
      `<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>অফলাইন | বসুন্ধরা টেইলার্স</title><style>body{font-family:system-ui,sans-serif;background:#f5efe6;color:#141816;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;margin:0}main{max-width:420px;background:#fbf8f3;border:1px solid #d5cab6;border-radius:14px;padding:28px;text-align:center}h1{color:#0f3d2e;font-size:20px;margin:0 0 10px}p{font-size:14px;line-height:1.6;margin:0 0 18px}a{display:inline-block;background:#0f3d2e;color:#f5efe6;padding:10px 20px;border-radius:10px;text-decoration:none;font-size:14px;font-weight:600}</style></head><body><main><h1>বসুন্ধরা টেইলার্স</h1><p>${label}</p><a href="/">আবার চেষ্টা করুন</a></main></body></html>`,
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }
}

async function handlePublicCatalogApi(request) {
  const cache = await caches.open(CATALOG_CACHE);
  try {
    const networkResponse = await fetch(request);
    if (isCacheableResponse(networkResponse)) {
      await putInCache(CATALOG_CACHE, request, networkResponse.clone(), MAX_CATALOG_ENTRIES);
    }
    return networkResponse;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    return new Response(
      JSON.stringify({
        ok: false,
        offline: true,
        error: 'ইন্টারনেট সংযোগ না থাকায় এই তথ্যটি লোড করা যায়নি।',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8' } },
    );
  }
}

async function handleStaticAsset(request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const networkResponse = await fetch(request);
    if (isCacheableResponse(networkResponse)) {
      await putInCache(cacheName, request, networkResponse.clone(), maxEntries);
    }
    return networkResponse;
  } catch {
    return Response.error();
  }
}

async function handleStaleWhileRevalidate(request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const fetchPromise = fetch(request)
    .then(async (networkResponse) => {
      if (isCacheableResponse(networkResponse)) {
        await putInCache(cacheName, request, networkResponse.clone(), maxEntries);
      }
      return networkResponse;
    })
    .catch(() => null);

  if (cached) return cached;
  const fresh = await fetchPromise;
  return fresh || Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Never intercept non-GET mutations or byte-range media requests
  if (request.method !== 'GET') return;
  if (request.headers.has('range')) return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Only handle same-origin http(s) requests
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (!isSameOrigin(url)) return;

  // Never cache the service worker script itself
  if (url.pathname === '/sw.js') return;

  // Never intercept RSC payloads or Next.js router data
  if (isRscOrNextData(request, url)) return;

  // Navigation requests: network-first with /offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigationRequest(request, url));
    return;
  }

  // Strict network-only bypass for private/transactional/auth routes
  if (isPrivatePath(url.pathname)) return;

  // Public read-only catalog APIs: network-first with cached fallback
  if (isPublicCatalogApi(url.pathname)) {
    event.respondWith(handlePublicCatalogApi(request));
    return;
  }

  // All other API routes stay strictly network-only
  if (url.pathname.startsWith('/api/')) return;

  // Versioned immutable Next.js static bundles and same-origin fonts
  if (url.pathname.startsWith('/_next/static/') || request.destination === 'font') {
    event.respondWith(handleStaticAsset(request, ASSET_CACHE, MAX_ASSET_ENTRIES));
    return;
  }

  // App icons & manifest
  if (
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/icon.svg' ||
    url.pathname === '/apple-touch-icon.png' ||
    url.pathname === '/manifest.webmanifest'
  ) {
    event.respondWith(handleStaleWhileRevalidate(request, SHELL_CACHE, 40));
    return;
  }

  // Public product/fabric/gallery images
  if (
    request.destination === 'image' ||
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/uploads/public/')
  ) {
    event.respondWith(handleStaleWhileRevalidate(request, IMAGE_CACHE, MAX_IMAGE_ENTRIES));
    return;
  }
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: BT_SW_VERSION });
    return;
  }

  if (data.type === 'CLEAR_PUBLIC_CACHES') {
    event.waitUntil(
      (async () => {
        const names = await caches.keys();
        await Promise.all(
          names
            .filter((name) => name.startsWith(CACHE_PREFIX))
            .map((name) => caches.delete(name)),
        );
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage({ ok: true });
        }
      })(),
    );
  }
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'বসুন্ধরা টেইলার্স',
    body: 'আপনার জন্য একটি নতুন আপডেট রয়েছে।',
    url: '/account',
    tag: 'bt-update',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        payload = {
          title: typeof parsed.title === 'string' ? parsed.title.slice(0, 120) : payload.title,
          body: typeof parsed.body === 'string' ? parsed.body.slice(0, 260) : payload.body,
          url: typeof parsed.url === 'string' ? parsed.url : payload.url,
          tag: typeof parsed.tag === 'string' ? parsed.tag.slice(0, 64) : payload.tag,
        };
      }
    } catch {
      const text = event.data.text();
      if (text) payload.body = text.slice(0, 260);
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/badge-96x96.png',
      tag: payload.tag,
      data: { url: payload.url },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawTarget =
    event.notification.data && typeof event.notification.data.url === 'string'
      ? event.notification.data.url
      : '/';

  // Security: strictly restrict notification navigation to same-origin paths
  let safeUrl = '/';
  try {
    const resolved = new URL(rawTarget, self.location.origin);
    if (resolved.origin === self.location.origin) {
      safeUrl = `${resolved.pathname}${resolved.search}${resolved.hash}`;
    }
  } catch {
    safeUrl = '/';
  }

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of allClients) {
        try {
          if ('focus' in client && new URL(client.url).origin === self.location.origin) {
            await client.focus();
            if ('navigate' in client) {
              await client.navigate(safeUrl);
            }
            return;
          }
        } catch {
          // Fallback to openWindow
        }
      }
      if (self.clients.openWindow) {
        await self.clients.openWindow(safeUrl);
      }
    })(),
  );
});

// Safe background sync ONLY for refreshing public read-only catalog data (never orders/payments)
self.addEventListener('sync', (event) => {
  if (event.tag !== 'bt-refresh-public-catalog') return;
  event.waitUntil(
    (async () => {
      const endpoints = ['/api/commerce/readymade', '/api/commerce/custom-tailoring'];
      const cache = await caches.open(CATALOG_CACHE);
      await Promise.allSettled(
        endpoints.map(async (endpoint) => {
          const response = await fetch(endpoint, { cache: 'no-cache' });
          if (isCacheableResponse(response)) {
            await cache.put(endpoint, response);
          }
        }),
      );
    })(),
  );
});
