# Phase 09A — Root Cause Analysis

## Executive Summary
The application worked locally because local development has a writable `server-data/` directory, whereas Vercel serverless functions run on a read-only filesystem (`/var/task`) and omit gitignored `server-data/` files.

## Confirmed Root Causes
1. **Unconditional filesystem writes on read (`src/server/jsonDb.ts`)**
   - `server-data/` is listed in `.gitignore` and therefore absent from clean deployments.
   - `readJsonTable()` previously called `ensureWalRecovered()` → `ensureDir()` (`mkdir('server-data')`), and on `ENOENT` called `writeJsonTable()` (`writeFile` + `rename`).
   - On Vercel's read-only serverless filesystem, every read of Readymade, Custom Tailoring, Auth, Orders, Measurements, Customer Portal, or ERP tables threw `EROFS` and returned HTTP 500.
2. **No bundled immutable catalog snapshot (`src/server/commerceDb.ts`)**
   - Phase 06–08 Readymade (7 categories, 28 products, 86 images, 290 variants) and Custom Tailoring (5 countries, 10 fabrics, 20 fabric variants, 7 garment types, 31 design options, 69 design values) lived only in typed seed builders materialized lazily into gitignored `server-data/`.
   - Fixed by adding allowlisted, deterministic exports in `database/deployment/` (`npm run data:export`) and statically importing them via `src/server/deploymentCatalog.ts`.
3. **Production demo auth guard blocked login when env flags were unset (`src/server/auth.ts`)**
   - `seedPrivateLoginFile()` returned `[]` whenever `NODE_ENV=production` and `BT_ENABLE_DEMO_SEED !== 'true'`.
   - Updated to also respect `APP_MODE === 'demo'` while keeping production fail-closed when neither flag is enabled.
4. **Empty invoice route handler (`src/app/api/commerce/orders/[id]/invoice/route.ts`)**
   - The file was 0 bytes. Replaced with an authenticated, ownership-checked `GET` handler returning honest simulation and storage-mode metadata.
5. **Missing `runtime = 'nodejs'` and `outputFileTracingIncludes`**
   - Added explicit `export const runtime = 'nodejs'` on commerce and health API routes.
   - Added `outputFileTracingIncludes` in `next.config.mjs` for `./database/deployment/**/*` and `./database/seed/**/*`.
6. **Hardcoded canonical URL fallback (`src/lib/seo.ts`)**
   - Updated to fall back to `https://${process.env.VERCEL_URL}` when `NEXT_PUBLIC_SITE_URL` is unset.
7. **Unprotected write calls in `src/server/seedRepository.ts`**
   - Guarded `ensureNormalizedSeedFiles()` against read-only environments (`VERCEL`, `EROFS`, `EACCES`, `EPERM`).

## Verified Non-Issues
- All `/assets/commerce/*`, `/assets/tailoring/*`, and `/assets/fabrics/*` image references resolved cleanly on disk under `public/`.
- Zero Edge runtime declarations existed in `src/`.
- No hardcoded `localhost` or `127.0.0.1` fetch URLs existed in frontend components (all frontend requests use same-origin relative `/api/...` paths).
