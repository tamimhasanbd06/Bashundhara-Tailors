# Bashundhara Fabrics & Tailors — 5-Part Implementation Plan

## Part 1/5 — Initial Audit, Baseline Docs, Approved Banner & Shared Design System *(Current)*
- Complete repository audit (framework versions, routes, assets, `localStorage` isolation, banner asset check).
- Create/update baseline documentation (`project-baseline.md`, `route-inventory.md`, `implementation-plan.md`, `data-model.md`, `permissions-matrix.md`, `planning/00-original-requirements/`, `planning/01-project-analysis/`).
- Preserve approved `21:9` sand-ivory single-image hero banner with `--container-max-width: 1400px` and responsive gutters.
- Establish shared design tokens (primary, secondary, accent, surface, typography scale with `Hind Siliguri` / `Noto Sans Bengali` + `Inter` / `Manrope`, spacing, focus/hover states, subtle section borders).
- Maintain verified brand details and exclusions (`L05`, `পাইনাদী ডরিক মাদানী টাওয়ার`).
- Verify `tsc --noEmit`, unit tests, and `next build`.

## Part 2/5 — Storefront, Localization & Customer Customization Flows
- Verify `bn`/`en` switching across storefront pages, catalog filters (54 garments, 9 categories), fabrics (15 fabrics, 75 color swatches), measurement guide, and cart/checkout.
- Add or refine visual polish only where needed without changing the approved banner.

## Part 3/5 — Auth, Customer Portal & RBAC Hardening
- Verify full Email/Phone + Password login flows, session revocation, production demo-seed guards, and `CustomerServerPanel` scoping across Customer C1 / C2 accounts.
- Add UI polish for inline validation and shared error boundaries (`403`, `404`, `500`).

## Part 4/5 — ERP Operations, Accounting & Edge Cases
- Complete remaining accounting/ledger workflows if requested: Refund, Order Cancellation, and Purchase Return API routes + UI forms with full stock/cash reversals.
- Reconcile bank ledger, P&L report breakdowns, and printable invoice/receipt views.

## Part 5/5 — Real Browser E2E, Visual QA & Delivery
- Run headless Playwright/Chromium browser tests across `360px`, `768px`, `1280px`, and `1440px` in both `bn` and `en`.
- Capture verified screenshots, run full regression suite, verify zero console/hydration errors, and deliver via GitHub repository sync.
