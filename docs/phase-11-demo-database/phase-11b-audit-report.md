# Phase 11B — Complete Business Logic, Data Relationship & Transaction Verification Report

**Project:** Bashundhara Fabrics & Tailors (`বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স`)  
**Database:** Browser-local IndexedDB `bashundhara_demo_db` (23 object stores, 24-hour automatic cycle reset)  
**Scope:** Audit & repair confirmed defects across Phase 11 without rebuilding the architecture, introducing external databases, or activating live payments.

---

## 1. Executive Summary

| Metric | Result |
|---|---|
| Object stores verified (`bashundhara_demo_db`) | **23 / 23** |
| Readymade variants hydrated in live Chromium | **290 / 290** (previously `0` — Defect #1a fixed) |
| Custom tailoring fabric variants hydrated in live Chromium | **20 / 20** (previously `0` — Defect #1b fixed) |
| Live Admin low-stock / out-of-stock / fabric yards | **23 low / 21 out / 495 yd** |
| Defects discovered & resolved | **8 / 8** (including `cycle_id: 'seed'` mismatch caught by expanded integrity validator) |
| Phase 11 unit test suite (`phase11DemoDb.test.ts`) | **10 / 10 PASS** |
| Phase 11B regression suite (`phase11bRegression.test.ts`) | **8 / 8 PASS** |
| Deployment catalog parity (`data:validate` & `data:compare`) | **18 / 18 tables, 0 drift** |
| TypeScript (`tsc --noEmit`) & Production Next.js build | **PASS** |
| Real Chromium console errors (excluding intentional offline test) | **0** |
| Sensitive URLs found in Service Worker cache | **0** |

---

## 2. Confirmed Defects Found & Fixed

| # | Severity | Area | Root Cause | Fix Applied | Verification |
|---|---|---|---|---|---|
| 1a | Critical | `readymade/route.ts`, `seed.ts` | `/api/commerce/readymade` omitted product variants, leaving `variant_stock` empty (`0` rows) in live browser sessions. | Added optional `?include_variants=1` returning public active variants from `readRmVariants()`; updated `seed.ts` to hydrate all 290 variants. | Live Chromium IndexedDB: `variantCount: 290`; Admin UI shows `23 / 21`. |
| 1b | Critical | `seed.ts` | `seed.ts` looked for top-level `fabric_variants` instead of nested `fabrics[i].variants`, leaving `fabric_stock` empty (`0` rows). | Flattened `ctData.fabrics[i].variants` in `fetchBaselineCatalogBalances()`. | Live Chromium IndexedDB: `fabricCount: 20`; Admin UI shows `495 গজ`. |
| 2 | Critical | `calculations.ts` | `net_sales_bdt` subtracted total `refunds` (including cancelled orders) from `grossSales` (which already excluded cancelled orders), artificially reducing active net sales. | Tracked `activeRefunds` separately and computed `net_sales_bdt = Math.max(0, grossSales - activeRefunds)`. | `PASS 11B-04`: active sales `৳18,420`, cancelled refund `৳7,500`, `net_sales_bdt === ৳18,420`. |
| 3 | Critical | `reset.ts`, `demoCommerceService.ts` | No `expected_cycle_id` guard on mutations, allowing stale in-flight transactions from an expired cycle to mutate a newly reset cycle. | Exported `DemoCycleExpiredError` (`DEMO_CYCLE_EXPIRED`) and `assertCycleMatches()`; wired `expected_cycle_id` / `expectedCycleId` checks into all mutating services. | `PASS 11B-07`: stale order & stock adjustments rejected without polluting the new cycle. |
| 4 | Critical | `reset.ts`, `demoCommerceService.ts` | Read-check-write mutations lacked serialization, allowing concurrent purchases of the last unit to double-sell. | Added `withDemoMutationLock()` (intra-tab FIFO promise mutex + cross-tab Web Locks API `bt-demo-db-mutation-lock`) around order creation, payment recording, cancellation, assignment, stage transition, quotation approval, and stock adjustment; deduplicated touched variant/fabric maps. | `PASS 11B-05`: `Promise.allSettled` on stock `1` yields exactly 1 fulfilled, 1 rejected, final stock `0`, and 1 `sale_deduction`. |
| 5 | High | `demoCommerceService.ts` | `cancelDemoOrder` checked per-item presence rather than net unreversed `sale_deduction` per `variant_id`, risking partial reversal for duplicate order lines, and did not sync the `invoices` store or emit customer notification/activity log. | Reversed exact `sum(|sale_deduction|) - sum(|cancel_reversal|)` per `variant_id`; updated matching `DemoInvoice` (`payment_status`, `due_bdt: 0`); emitted customer `DemoNotification` and `DemoActivityLog`. | `PASS 11B-04`: duplicate lines (1+2) restore exact 3 units; invoice `refunded`, due `0`; duplicate cancel blocked. |
| 6 | High | `demoCommerceService.ts` | `updateDemoProductionStage`, `assignDemoEmployee`, `recordSimulatedPaymentAttempt`, and `approveDemoMeasurementQuotation` lacked complete invoice/notification/activity synchronization. | Emitted customer notifications & activity logs on transitions; reconciled order and invoice pricing breakdown (`subtotal_bdt - discount_bdt + delivery_charge_bdt + tax_bdt === total_bdt`) on quotation approval. | `PASS 11B-02` & `PASS 11B-03`. |
| 7 | High | `demoCommerceService.ts` | `validateDemoIntegrity()` missed duplicates, orphan secondary records, cross-cycle checks, and formula/invoice reconciliation. | Expanded checks for duplicate `order_no`/`idempotency_key`/`tx_ref`, orphan `invoices`/`assignments`/`stock_movements`/`fabric_movements`/`order_status_history`/`measurement_quotations`, `cycle_id !== active_cycle_id`, order total formula, and invoice alignment. | `PASS 11B-06`: detected 6 injected faults cleanly. |
| 8 | High | `seed.ts`, `synchronization.ts` | Preloaded `variantStock`/`fabricStock` retained `cycle_id: 'seed'` instead of active `cycle_id`; `BroadcastChannel.onmessage` lacked explicit `originTabId` filter. | Stamped `cycle_id: input.cycleId` & `updated_at: input.nowIso` during `seedBaselineIntoDemoDb()`; added `if (incoming?.originTabId === getTabId()) return;` guard in `synchronization.ts`. | Live Chromium: `0` cycle mismatches across 290 variants & 20 fabrics; `PASS 11B-08`. |

---

## 3. End-to-End Transaction Before / After Evidence

### A. Readymade Order (`BT-11B-RM-001`, 2 × ৳2,500 − ৳200 discount + ৳100 delivery = ৳4,900)

| Field | Before | After |
|---|---|---|
| `VAR-RM-1` stock (`BT-RM-001-M`) | `10` | **`8`** |
| `gross_sales_bdt` | `৳0` | **`৳4,900`** |
| `net_sales_bdt` | `৳0` | **`৳4,900`** |
| `simulated_collected_bdt` | `৳0` | **`৳4,900`** |
| `total_discounts_bdt` / `total_delivery_bdt` | `৳0` / `৳0` | **`৳200` / `৳100`** |
| Invoice total / status / due | — | **`৳4,900` / `SIMULATED_SUCCESS` / `৳0`** |
| Order status history | `0` | **`1`** (`confirmed`) |

### B. Custom Tailoring Order (`BT-11B-CT-001`, 2.75 yd fabric `৳2,750` + tailoring `৳1,200` + design `৳350` − `৳100` discount + `৳120` delivery = `৳4,320`)

| Field | Before | After Full Lifecycle (`delivered`) |
|---|---|---|
| `FV-CT-1` available yards | `30.00 yd` | **`27.25 yd`** (`-2.75 yd` consumed) |
| `fabric_consumed_yards` | `0.00 yd` | **`2.75 yd`** |
| `delivered_orders` | `0` | **`1`** |
| Production status history entries | `0` | **`6`** (`confirmed` → `cutting` → `stitching` → `quality_check` → `ready` → `delivered`) |
| Customer notification (`Order Delivered`) | Absent | **Present** |
| Activity log (`ORDER_DELIVERED`) | Absent | **Present** |

### C. Financial Reconciliation After Cancellation & Refund (`BT-11B-DUP-001`, ৳7,500 refunded)

| Metric | Before Cancel (4 active) | After Cancel (3 active, 1 cancelled) |
|---|---|---|
| `VAR-RM-1` stock (dup lines qty `1 + 2 = 3`) | `5` | **`8`** (exact reversal) |
| `gross_sales_bdt` | `৳25,920` | **`৳18,420`** (`4,900 + 4,320 + 9,200`) |
| `net_sales_bdt` | `৳25,920` | **`৳18,420`** (Defect #2 fixed!) |
| `refunds_total_bdt` | `৳0` | **`৳7,500`** |
| `simulated_collected_bdt` | `৳25,920` | **`৳18,420`** |
| Cancelled invoice status / due | `SIMULATED_SUCCESS` / `৳0` | **`refunded` / `৳0`** |
| Duplicate cancel attempt | — | **Blocked** |

---

## 4. 24-Hour Automatic Reset & Cycle Isolation Evidence

- **`expires_at_ms - 1` ms:** `wasReset: false`, `cycle_id` unchanged.
- **Exact `expires_at_ms`:** `wasReset: true`, `reason: 'expired_24h'`, fresh `cycle_id` created, baseline re-seeded cleanly with active `cycle_id` on all variants and fabrics.
- **Stale transaction replay:** `placeDemoOrderFromConfirmation` and `adjustDemoVariantStock` passing the expired `cycle_id` both throw `DemoCycleExpiredError` (`DEMO_CYCLE_EXPIRED`); `orders.length` in the new cycle remains `0` and stock remains `10`.
- **Same-tab & remote `BroadcastChannel` sync:** Self-originated events and duplicate nonces dropped; remote event delivered exactly once.

---

## 5. Service Worker, Offline & Real Chromium Verification

- **Real Chromium IndexedDB (`bashundhara_demo_db`):**
  - `storeCount: 23`, `variantCount: 290`, `fabricCount: 20`, `customerCount: 3`, `employeeCount: 4`
  - `lowStock: 23`, `outOfStock: 21`, `totalFabricYards: 495`
  - `variantCycleMismatches: 0`, `fabricCycleMismatches: 0`
- **Service Worker & CacheStorage audit (`public/sw.js`):**
  - Strictly bypasses `/api/auth`, `/api/erp`, `/api/commerce/orders`, `/api/commerce/payments`, `/login`, `/account`, `/admin`, `/employee`, `/desk`, `/commerce-checkout`, non-GET requests, RSC payloads, and `Cache-Control: private/no-store`.
  - Live `sensitiveHits: []` (`0` private/transactional entries cached).
- **Offline resilience:** Setting Chromium offline caused `/api/commerce/orders` fetch to fail cleanly without corrupting IndexedDB (`variantCount: 290`, `fabricCount: 20` intact).
- **Visual Artifact:** `docs/phase-11-demo-database/screenshots/phase11b-live-panel.png` confirms real hydrated KPIs (`লো / শূন্য স্টক: 23 / 21`, `মজুত: 495 গজ`) rendered cleanly in the Admin Live Overview panel.

---

## 6. Remaining Limitations (Honest Disclosure)

- **Physical devices & live external Vercel URL:** Verification ran on local headless Chromium (`127.0.0.1:3000`); physical iOS/Android PWA installs and an external live Vercel deployment were not tested in this environment.
- **Top static Admin summary cards:** The upper `AdminDashboardSection` KPI cards intentionally continue displaying the read-only sample baseline (`মোট বিক্রি (নমুনা)`), clearly separated from the live IndexedDB section (`লাইভ লোকাল ডেমো ডাটাবেজ সংযুক্ত / রিয়েল-টাইম অর্ডার, হিসাব ও স্টক সারাংশ`) underneath so existing Phase 08C/09B layouts remain intact.
- **Browser-local scope:** Demo transactions live exclusively in the user's browser (`bashundhara_demo_db`) and reset every 24 hours; no external database or real payment gateway is enabled.
