# Phase 09A — Final Report

## 1. Actual Root Causes
1. `src/server/jsonDb.ts` unconditionally called `mkdir`/`writeFile`/`rename` under gitignored `server-data/` during read operations, triggering `EROFS` HTTP 500 errors on Vercel's read-only serverless filesystem.
2. Phase 06–08 Readymade and Custom Tailoring catalog tables had no statically bundled deployment snapshot; they were lazily materialized into `server-data/`.
3. `src/server/auth.ts` returned no demo accounts in `NODE_ENV=production` unless `BT_ENABLE_DEMO_SEED=true` was set (updated to also honor `APP_MODE=demo`).
4. `src/app/api/commerce/orders/[id]/invoice/route.ts` was an empty (0-byte) file.
5. Commerce/health API routes lacked explicit `runtime = 'nodejs'`, `next.config.mjs` lacked `outputFileTracingIncludes`, and `src/lib/seo.ts` lacked a `VERCEL_URL` fallback.

## 2. Files Changed / Added
- Added: `scripts/data-export.ts`, `scripts/data-validate.ts`, `scripts/data-compare.ts`
- Added: `database/deployment/` (18 allowlisted public JSON files + SHA-256 `manifest.json`, server-only)
- Added: `src/server/deploymentCatalog.ts`
- Added: `src/services/__tests__/vercelParity.test.ts`
- Added: `docs/vercel-recovery/*.md` (8 deliverables)
- Updated: `src/server/jsonDb.ts`, `src/server/commerceDb.ts`, `src/server/seedRepository.ts`, `src/server/auth.ts`
- Updated: `src/app/api/health/route.ts`, `src/app/api/commerce/readymade/route.ts`, `src/app/api/commerce/readymade/[slug]/route.ts`, `src/app/api/commerce/custom-tailoring/route.ts`, `src/app/api/commerce/orders/route.ts`, `src/app/api/commerce/orders/[id]/invoice/route.ts`, `src/app/api/commerce/admin/route.ts`, `src/app/api/commerce/measurements/route.ts`
- Updated: `src/lib/seo.ts`, `next.config.mjs`, `package.json`, `.env.example`

## 3. Data Counts (Local vs Exported Deployment vs Seed)
All 18 public commerce tables match with **0 drift** (`npm run data:compare` & `npm run data:validate`):
- Readymade: 7 categories, 10 colors, 5 sizes, 28 products, 86 images, 290 variants
- Custom Tailoring: 5 countries, 10 fabrics, 20 fabric variants, 7 garment types, 24 compat rules, 31 design options, 69 design values, 4 design compat rules, 7 measurement templates, 7 consumption rules, 7 tailoring charges, 1 settings object

## 4. Verification Status
- `bun.lock`: Removed cleanly so deployments use npm without lockfile conflict
- API route declarations: **27/27** routes explicitly export `runtime = 'nodejs'` and `dynamic = 'force-dynamic'`
- `npm run data:validate`: PASS (all hashes, refs, image assets, and exclusions verified)
- `npm run data:compare`: PASS (0 drift)
- Unit, E2E, Seed, Auth, Commerce, Tailoring, Phase 09B, and Vercel Parity tests: **ALL PASSED** (exit code `0`)
- Live HTTP checks against dev server (`127.0.0.1:3000`): `200` on `/`, `/readymade`, `/custom-tailoring`, `/commerce-checkout`, `/login`, `/login/admin`, `/login/employee`, `/login/customer`, `/api/health`, `/api/commerce/readymade`, `/api/commerce/custom-tailoring`, `/api/commerce/payments`; `402` on unpaid `POST /api/commerce/orders`
- Production build & TypeScript (`compile_applet` + `lint_applet`): **PASS** (`Build succeeded`, `tsc --noEmit` 0 errors)
- Vercel Preview live check & Chromium multi-viewport sweep: **Unverified** (no Vercel CLI auth token or Playwright installed in this container)
- Git branch/SHA: **Unavailable** (no `.git` directory present in workspace)

## 5. Remaining Blockers
- Shared durable persistence for mutable orders, measurements, admin edits, stock deductions, and session revocation still requires an external database when authorized in a future phase.
- `BT_SESSION_SECRET` must be configured in Vercel project settings for consistent cookie signing across instances.
