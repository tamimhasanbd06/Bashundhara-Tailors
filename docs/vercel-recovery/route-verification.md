# Phase 09A — Route Verification Matrix

## Automated Handler & Contract Verification
Executed via `src/services/__tests__/vercelParity.test.ts` under simulated Vercel read-only mode (`VERCEL=1`, `BT_STORAGE_MODE=memory`, `APP_MODE=demo`) plus the existing test suite.

| Route / Endpoint | Mode Tested | Status | Verified Result |
| --- | --- | --- | --- |
| `GET /api/health` | Simulated Vercel read-only | PASS | HTTP 200, `storage_mode=ephemeral_memory_demo`, `durable_storage=false`, full ERP + Commerce counts |
| `GET /api/commerce/readymade` | Simulated Vercel read-only | PASS | HTTP 200, 7 categories, 28 products, `X-BT-Storage-Mode: ephemeral_memory_demo` |
| `GET /api/commerce/readymade/[slug]` | Simulated Vercel read-only | PASS | HTTP 200, full variants & images for product slug |
| `GET /api/commerce/custom-tailoring` | Simulated Vercel read-only | PASS | HTTP 200, 5 countries, 10 fabrics, 7 garments, 31 options, 69 values |
| `GET /api/commerce/orders/[id]/invoice` | Simulated Vercel read-only | PASS | HTTP 401 when anonymous (RBAC enforced; previously 0-byte empty route) |
| `POST /api/commerce/orders` | Simulated Vercel read-only | PASS | HTTP 201, zero `EROFS` crash, `persistence_mode=ephemeral_memory_demo`, `durable_storage=false`, `is_payment_simulation=true` |
| `GET /api/erp/overview`, `POST /api/erp/*` | Local writable (`part4`/`part5`/`serverErp`) | PASS | Auth, RBAC, WAL recovery, stock/custody/accounting assertions all passed |
| `GET /api/customer/portal` | Local writable (`part4`/`part5`) | PASS | Ownership enforced (403 cross-customer), portal flow verified |

## Unverified in This Environment
- Live Vercel Preview / Production HTTP requests and Vercel dashboard runtime logs (no Vercel CLI credentials or deployment token available in this container).
- Multi-viewport Chromium/Playwright visual automation across `320px`–`1920px` (Playwright is not installed in `package.json` and the scope forbids adding unrequested packages).
