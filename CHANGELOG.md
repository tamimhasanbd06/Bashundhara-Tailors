# CHANGELOG.md — Bashundhara Fabrics & Tailors

## Part 5/5 (2026-12-27)
- Hardened `src/app/error.tsx` and `src/app/global-error.tsx` with guaranteed safe Reference IDs and zero leaked stack traces.
- Sanitized `.env.example` (removed demo PIN literals).
- Added non-destructive asset audit (`docs/asset-cleanup-report.md`), future migration plan (`docs/database-migration-plan.md`), and `planning/08-future-advanced-system/README.md` (`PLANNED — NOT IMPLEMENTED`).
- Added root handover documentation: `AGENTS.md`, `MASTER_PLAN.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`, updated `README.md`.
- Added automated full E2E lifecycle tests (`src/services/__tests__/part5E2e.test.ts`) covering Order → Production → Invoice → Partial Payment → Due → Full Payment → Delivery AND Purchase → Goods Receipt → Stock Update → Supplier Payment.

## Part 4/5 (2026-12-27)
- Added dedicated `/login/admin`, `/login/employee`, `/login/customer` routes, Show/Hide Password toggle, and quick portal links.
- Added sliding-window login rate limiter (`src/server/rateLimit.ts`, HTTP `429` + `Retry-After`).
- Added `customer_supplied_fabric` support in `POST /api/erp/orders` (`fabric_cost_bdt = 0`, zero stock deduction, persisted in `customer_fabrics.json`).
- Added `src/services/__tests__/part4AuthWorkflow.test.ts` (5/5 passed).

## Part 3/5 (2026-12-27)
- Created `src/server/seedCatalogBuilder.ts` and `src/server/seedRepository.ts` with idempotent seeding.
- Generated 42 normalized DB-table-named JSON files under `database/seed/` with exact counts (50 garments, 5 fabric categories, 15 fabrics, 75 variants, 10 customers, 5 employees, 1 admin, 5 suppliers, 30 orders, 20 invoices) and zero broken local images.
- Updated `database/schemas/tables.schema.json` and `database/seed/README.md`.
- Added `src/services/__tests__/part3Seed.test.ts` (3/3 passed).

## Part 2/5 (2026-12-27)
- Expanded bilingual dictionary (`src/services/i18n.ts`) with `BDT` & `Asia/Dhaka` defaults.
- Hardened `src/server/jsonDb.ts` with fail-closed `CorruptedDataError`, `VersionConflictError`, and round-trip JSON staging.
- Refined responsive shell (`overflow-x-clip`, `1400px` max width, `44×44px` touch targets) and created `database/` layout.
- Added `src/services/__tests__/part2Verification.test.ts` (5/5 passed).

## Part 1/5
- Restored approved `1400px` `21:9` sand-ivory hero banner, loaded bilingual typography, established semantic tokens, and created baseline docs under `docs/` and `planning/`.
