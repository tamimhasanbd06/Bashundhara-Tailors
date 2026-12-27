# Database Migration Plan (`PLANNED — NOT IMPLEMENTED`)

**Current Production/Preview Engine:** File-backed JSON server repository (`src/server/jsonDb.ts` → `server-data/`) with normalized 42-table blueprint (`database/seed/*.json` & `database/schemas/tables.schema.json`).

> **Status:** All items below are **PLANNED — NOT IMPLEMENTED** future phases.

## Phase 1: PostgreSQL Schema Migration
- Convert each of the 42 JSON tables in `database/seed/*.json` into PostgreSQL tables preserving `id` (UUID/TEXT PK), `created_at` (`TIMESTAMPTZ`), `updated_at` (`TIMESTAMPTZ`), `status`, and `version` (`INTEGER` optimistic lock).
- Enforce foreign keys (`customer_id`, `garment_id`, `fabric_id`, `fabric_variant_id`, `supplier_id`, `order_id`, `invoice_id`, `account_id`).
- Add unique constraints on `orders.order_no`, `sales_invoices.invoice_no`, `garments.sku`, `fabric_variants.sku`, and `users.email`/`users.phone`.

## Phase 2: ACID Transaction Engine
- Replace `withDbLock()` + `.wal.json` staging with native PostgreSQL `BEGIN ... COMMIT / ROLLBACK` transactions.
- Keep persistent `idempotency_keys` table with TTL index for order, payment, purchase, and bank-transfer postings.

## Phase 3: Double-Entry General Ledger
- Enforce DB-level check constraints and trigger validation ensuring every `journal_entries` batch satisfies `SUM(debit_bdt) = SUM(credit_bdt)`.
- Build automated Trial Balance, Income Statement (P&L), Balance Sheet, and Cash Flow reports directly from posted ledger lines.

## Phase 4: Production Security & Deployment
- Replace file-based `server-data/login.json` with managed Auth or DB-backed Argon2id password hashes + server-side session revocation table (Redis/PostgreSQL).
- Store signing keys, DB URL, and gateway secrets solely in platform secret manager (`process.env`).
- Disable demo seed routes (`BT_ENABLE_DEMO_SEED=false`) in production builds.
