# Security & Privacy Review (Phase 10F)

## Service Worker & Caching Boundaries
- Allowlist-only caching (`bt-pwa-shell`, `bt-pwa-assets`, `bt-pwa-images`, `bt-pwa-catalog`).
- Auth (`/api/auth/*`, `/login`), ERP (`/api/erp/*`), orders (`/api/commerce/orders`), payments (`/api/commerce/payments`), `/account`, `/admin`, `/employee`, `/desk`, `/checkout`, `/commerce-checkout`, RSC payloads, non-GET mutations, `Range` requests, and `private`/`no-store` responses are strictly bypassed (network-only).
- `/sw.js` itself is served with `Cache-Control: no-store, no-cache, must-revalidate, max-age=0`.

## Client Storage Hygiene
- Direct `localStorage` usage prohibited outside `src/services/localStorageStore.ts` (verified by `src/tests/phase10Pwa.test.ts`).
- Only non-sensitive UI preferences added: `bt.pwa.install.dismissedUntil.v1` and `bt.pwa.notif.prefs.v1`.
- Zero secrets, auth tokens, or VAPID private keys exist in client code or `.env.example`.

## Notification & Share Safety
- `notificationclick` strictly validates target URLs against `self.location.origin` before navigating or opening a window.
- `shareContent()` validates URL protocol (`http:`/`https:`) before invoking Web Share API or clipboard fallback.
- Permanent brand exclusions (`L05`, `"পাইনাদী ডরিক মাদানী টাওয়ার"`) verified absent from all new PWA files.
- Phase 09B payment gating (`402`/`409`) and RBAC remain completely untouched.
