# Phase 09C — Final Deployment, Mobile UX & Functional Verification Report

**Project:** Bashundhara Fabrics & Tailors (বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স)  
**Framework:** Next.js `15.5.31` (App Router), React `19.0.1`, TypeScript `5.9.3`, Tailwind CSS `4.3.5`  
**Verification Date:** 2026-12-29

## Production Readiness Verdict
**READY FOR VERCEL PREVIEW DEPLOYMENT (DEMO / SIMULATION MODE ONLY)**  
**NOT READY FOR LIVE COMMERCIAL PRODUCTION** (requires durable external database, verified real payment gateway credentials, `BT_SESSION_SECRET`, and Git/Vercel CI access).

## 1. Deployment Source & Tooling Status
- **Git repository:** `.git` directory is **not present** in this workspace (`git` binary exists at `/usr/bin/git`). Per instructions, no new unrelated `.git` repo was initialized.
- **Vercel CLI / tokens:** Not available in this environment (`VERCEL*` and `BT_SESSION_SECRET` env vars absent). Live Vercel preview deployment and cold-start inspection were **not** performed and are not claimed.
- **Required source artifacts verified present:**
  - `database/deployment/` (18 allowlisted JSON tables + `manifest.json`)
  - `src/server/deploymentCatalog.ts`
  - `scripts/data-export.ts`, `scripts/data-validate.ts`, `scripts/data-compare.ts`
  - `vercel.json`, `next.config.mjs`, `package.json` (now includes `"prebuild": "npm run data:validate"`)
  - **27/27** API routes explicitly export `runtime = 'nodejs'` and `dynamic = 'force-dynamic'`
  - Asset case-sensitivity check: `35` checked references, `0` missing or mismatched cases
  - `bun.lock` removed in earlier checkpoint

## 2. Verified Catalog Parity (Local vs Deployment Snapshot)
Verified via `npm run data:validate`, `npm run data:compare` (**0 drift**), and live HTTP `/api/health`, `/api/commerce/readymade`, `/api/commerce/custom-tailoring`:
- Readymade: 7 categories, 10 colors, 5 sizes, 28 products, 86 images, 290 variants
- Custom Tailoring: 5 countries, 10 fabrics, 20 fabric variants, 7 garments, 24 compat rules, 31 design options, 69 design values, 4 design compat rules, 7 measurement templates, 7 consumption rules, 7 charges, 1 settings object

## 3. Defects Found & Fixed in Phase 09C
1. **Critical Mobile Bottom Navigation Stacking (`src/components/shell/MobileMenu.tsx`):** Fixed bottom `<nav>` rendered vertically (`265px` tall) because `.grid-cols-5` was missing from the stale dev Tailwind CSS cache. Switched to `flex flex-row items-stretch` with `flex-1 min-w-0` on all 5 buttons and cleared `.next` cache. Verified crisp `59px` horizontal row on `320px` and `390px`.
2. **320px Mobile Label Truncation (`src/services/i18n.ts`):** Shortened Bengali `mobileNav.tailoring` label from `পোশাক বানান` to `কাস্টম` so all 5 tabs render without ellipsis on `320px` screens.
3. **Broken Country Card Images on `/custom-tailoring` (`src/app/api/commerce/custom-tailoring/route.ts` & `src/components/commerce/CustomTailoringConfigurator.tsx`):** `ct_fabric_countries.json` omits `hero_image`, causing 5 broken `<img>` tags. API now populates `hero_image` from each country's first active fabric (`fab_bd_jamdani.webp`, `fab_eg_giza.webp`, `fab_it_wool120.webp`, `fab_jp_twill.webp`, `fab_in_brocade.webp`) with a matching client fallback. Verified `5/5` loaded, `0` broken.
4. **Mobile Configurator Bottom Bar Overlap (`src/components/commerce/CustomTailoringConfigurator.tsx`):** Docked the `<640px` step bar cleanly above the `59px` global bottom nav (`bottom-[59px] z-30`).
5. **Footer Directory Localization (`src/components/shell/SiteFooter.tsx`):** Added faithful English translations for the brand directory scope, ownership note, and alteration note while preserving verified Bengali street addresses.
6. **Automatic Build-Time Data Validation (`package.json`):** Added `"prebuild": "npm run data:validate"` so production builds fail closed if required deployment catalog datasets are missing, empty, or malformed.

## 4. Live HTTP Verification Evidence (Simulated Local Server)
- **All 7 simulated payment providers** (`sslcommerz`, `bank_transfer`, `bkash`, `nagad`, `rocket`, `upay`, `cash`): each returned `201 PAYMENT_PENDING` → `200 PROCESSING` → `200 SIMULATED_SUCCESS` (`payment_mode: "simulation"`, server-computed `amount_bdt: 2850`).
- **Mandatory server-side payment guards (`POST /api/commerce/orders`):**
  - No payment intent → `402`
  - Unpaid `PAYMENT_PENDING` intent → `402`
  - Failed payment intent → `402`
  - Cancelled payment intent → `402`
  - Tampered delivery method after payment → `402`
  - Valid `SIMULATED_SUCCESS` intent → `201` (`order_no: "BT-10001"`, `payment_status: "SIMULATED_SUCCESS"`, `is_payment_simulation: true`)
  - Idempotent retry (same key) → `200`
  - Reused payment intent (new key) → `409`
- **Showroom pending measurement quotation:** `201` (`price_confirmed: false`, `payment_status: "unpaid"`).
- **Auth smoke check:** guest `GET /api/auth/me` → `200` (`authenticated: false`); invalid credentials `POST /api/auth/login` → `401`.
- **Test cleanup:** Backed up and restored `server-data/commerce_*`, `idempotency.json`, and `rm_variants.json` after live tests.

## 5. Browser & Screenshot Verification
See `docs/phase-09c/browser-verification.md` and screenshots in `docs/phase-09c/screenshots/` (`home-mobile-320.png`, `home-mobile-390.png`, `home-en-mobile-390.png`, `readymade-mobile-390.png`, `readymade-detail-mobile-390.png`, `tailoring-mobile-390.png`, `checkout-mobile-390.png`, `payment-panel-mobile-390.png`, `payment-sim-mobile-390.png`, `payment-success-mobile-390.png`, `login-mobile-390.png`, `login-bn-mobile-390.png`, `home-tablet-768.png`, `home-desktop-1440.png`).

## 6. Remaining Explicit Blockers
1. No `.git` directory in workspace — Git remote push and Vercel deployment parity must be confirmed from the connected Git repository.
2. No Vercel CLI / credentials — actual Vercel preview URL, cold starts, and runtime logs were not verified.
3. Physical iOS/Android hardware testing not possible in headless Chromium.
4. `35` legacy `.tsx` screens (ERP, dashboards, classic order/cart/info pages) remain Bengali-only (see `docs/phase-09c/translation-audit.md`).
5. Serverless Vercel deployments use ephemeral in-memory fallback for writes (see `docs/phase-09c/storage-limitation-matrix.md`).
