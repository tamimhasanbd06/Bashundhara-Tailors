# Cache Policy

All caches use the app-owned prefix `bt-pwa-` so user-initiated cleanup (`Clear Cache` in App Settings) never touches third-party storage.

| Resource Type | Cache Name | Strategy | Max Entries |
| --- | --- | --- | --- |
| Offline shell, manifest, icons | `bt-pwa-shell-1.0.0` | Precache + Stale-While-Revalidate | 40 |
| `/_next/static/*` immutable bundles | `bt-pwa-assets-1.0.0` | Cache-First | 100 |
| `/assets/*`, `/uploads/public/*`, images | `bt-pwa-images-1.0.0` | Stale-While-Revalidate | 80 |
| Public catalog GETs (`/api/commerce/readymade`, `/api/commerce/custom-tailoring`, `/api/public/*`) | `bt-pwa-catalog-1.0.0` | Network-First with cached fallback | 30 |
| Navigation (`request.mode === 'navigate'`) | — | Network-First with `/offline` fallback | — |

## Strictly Network-Only (NEVER Cached)
- Non-GET requests (`POST`, `PUT`, `PATCH`, `DELETE`) and `Range` requests
- `/sw.js` itself
- RSC / Next.js router data (`_rsc`, `RSC: 1`, `Next-Router-State-Tree`, `Next-Router-Prefetch`, `/_next/data/*`)
- `/api/auth`, `/api/erp`, `/api/commerce/orders`, `/api/commerce/payments`, `/api/health`, `/api/me`, and all other `/api/*` routes
- `/login`, `/account`, `/admin`, `/employee`, `/desk`, `/checkout`, `/commerce-checkout`, `/cart`, `/custom-order`, `/track-order`
- Any response with `Cache-Control: private` or `no-store`, non-`200`, or cross-origin
