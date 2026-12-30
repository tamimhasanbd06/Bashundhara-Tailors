# Phase 11 — Verification & Testing Results

## 1. Automated Unit & Integration Tests (`src/tests/phase11DemoDb.test.ts` — `MemoryDemoAdapter` + controlled clock)
Command: `npx tsx src/tests/phase11DemoDb.test.ts` -> **Exit 0 — `ALL 10 TEST SUITES PASSED`**
- **TEST 01:** Readymade order + simulated payment (`5580 BDT`) + stock deduction (`10 -> 8`) + `DEMO — NOT A REAL TRANSACTION` invoice + accounting reconciliation — **PASS**
- **TEST 02:** Custom tailoring order + fabric consumption (`40 -> 36.5 yd`) + tailoring price breakdown — **PASS**
- **TEST 03:** Employee assignment + valid stage transition (`cutting`) + mutually exclusive workload counts (`in_progress_count === 1`) — **PASS**
- **TEST 04:** Duplicate order idempotency + failed payment retry + duplicate `SIMULATED_SUCCESS` blocked — **PASS**
- **TEST 05:** Unpaid cancel leaves stock intact; paid readymade cancel reverses stock once (`8 -> 10`); second cancel rejected — **PASS**
- **TEST 06:** Product price override + custom temporary demo product + manual stock adjustment — **PASS**
- **TEST 07:** Persistence & preserved absolute `expires_at_ms` inside 24h window (`+2h`) — **PASS**
- **TEST 08:** Domain event bus propagation (`PRODUCT_UPDATED`) — **PASS**
- **TEST 09:** Controlled clock `+24h 1s` triggers `expired_24h` auto-reset, rotates `cycle_id`, bumps `reset_count === 1`, wipes orders/overrides/custom products, restores baseline stock (`10` units / `40 yd`), passes `validateDemoIntegrity()`, verifies sanitized export & 22 `RESETTABLE_STORES` — **PASS**
- **TEST 10:** Security checks reject `password`/`cvv`/`auth_token`, forbid `READYMADE -> cutting/stitching`, and static scan confirms zero direct `localStorage`/`sessionStorage.clear()` calls in `src/lib/demo-db/` and `src/components/demo/` — **PASS**

## 2. Deployment Data Validation & Type/Build Verification
- `npm run data:validate` — **PASS** (`18` tables; `7` categories, `28` products, `290` variants, `86` images; `5` countries, `10` fabrics, `20` variants, `7` garments, `31` options, `69` values)
- `compile_applet` (`next build`) — **PASS** (zero errors)
- `lint_applet` (`tsc --noEmit`) — **PASS** (zero errors)

## 3. Real Headless Chromium Verification (Actual IndexedDB + 2 Tabs)
- **IndexedDB Inspection (`/`):** `bashundhara_demo_db` created (`version: 1`), **`23` object stores**, active cycle with `remainingHours: 24`, `4` synthetic employees, `3` synthetic customers.
- **Responsive Overflow Sweep (`/readymade`):** `0px` horizontal overflow across all 11 viewports (`320, 360, 375, 390, 414, 430, 768, 1024, 1366, 1440, 1920`).
- **Admin E2E (`http://127.0.0.1:3000`):**
  - Real login cookie (`POST /api/auth/login` -> `200`), Admin Dashboard unlocked.
  - Added `"লাইভ টেস্ট পাঞ্জাবি"` from Admin Overview -> **appeared LIVE in Tab 2 (`/readymade`) without reload** (`crossTabSync: true`, `সকল (29)` / `পাঞ্জাবি (5)`).
  - Reloaded Tab 2 -> temporary product persisted (`productStillVisible: true`, valid `expires_at_ms`).
  - Clicked **Validate Demo Data** -> displayed `অখণ্ডতা যাচাই সফল (০টি ত্রুটি)`.
  - Clicked **Reset Demo Data Now → Confirm Reset** -> wiped temporary product from Tab 2 automatically (`manualResetWipedTemp: true`).
  - Console / page errors: **`0`**.
- **Visual Fix Applied During Review:** Replaced `grid-cols-[120px_1fr_32px]` in `DemoLiveOverviewPanel.tsx` Order Status Distribution rows with `flex items-center gap-3` after inspecting `admin-demo-overview-desktop.png`.

## 4. Not Verified Here (Honestly Disclosed)
- Physical mobile devices (real iOS Safari / Android Chrome hardware).
- Live external Vercel deployment environment.
