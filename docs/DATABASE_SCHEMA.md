# Bashundhara Fabrics & Tailors — Database & JSON Table Schema

This document describes the relational JSON tables managed atomically by `src/server/jsonDb.ts` inside `server-data/`. Each JSON file maps 1:1 to a future PostgreSQL / relational database table.

> **Security Note:** Runtime credentials live exclusively in private `server-data/login.json` using per-user salted `scrypt` password hashes. `server-data/` is listed in `.gitignore` and must never be committed or imported into client bundles.

## Core Tables & Relationships

| Table / File | Primary Key | Foreign Keys | Description |
| :--- | :--- | :--- | :--- |
| `login.json` *(private)* | `id` | `customer_id?`, `employee_id?` | Server-only authentication records (`role`, `role_group`, `email`, `phone`, `salt`, `password_hash`, `status`). |
| `customers.json` | `id` (`C1`..`C12`) | — | Customer master records (12 seeded). |
| `employees.json` | `id` (`EMP-01`..) | — | Staff directory with designation, role, branch, salary, and `active`/`inactive` status (6 seeded). |
| `suppliers.json` | `id` (`SUP-01`..`SUP-05`) | — | Fabric supplier directory with billed, paid, and payable balances (5 seeded). |
| `fabrics.json` | `id` (`FAB-01`..`FAB-15`) | `supplier_id → suppliers.id` | 15 fabrics across 5 categories (`cotton`, `linen`, `wool`, `silk`, `blended`), each with `image_url`, stock yards, cost/sell rates, and **5+ color variants**. |
| `garments.json` | `id` (`GRM-01`..`GRM-54`) | `default_fabric_id → fabrics.id` | 54 garments covering 9 categories (`shirt`, `pant`, `pajama`, `blazer`, `blazer_pant`, `koti`, `panjabi`, `jubba`, `sherwani`) with pricing and `measurement_options`. |
| `orders.json` | `id` (`ORD-...`) | `customer_id → customers.id`, `garment_id → garments.id`, `fabric_id → fabrics.id`, `assigned_employee_id → employees.id` | Custom tailoring orders with server-computed fabric cost, tailoring charge, discount, total, advance, and due. |
| `production_jobs.json` | `id` (`JOB-...`) | `order_id → orders.id`, `assigned_employee_id → employees.id` | Shop-floor workflow stage (`pending_measure`, `cutting`, `stitching`, `qc`, `ready`, `delivered`). |
| `invoices.json` | `id` (`INV-...`) | `order_id → orders.id`, `customer_id → customers.id` | Financial invoices linked to orders, tracking paid/due/status (`unpaid`, `partial`, `paid`). |
| `purchases.json` | `id` (`PUR-...`) | `supplier_id → suppliers.id`, `fabric_id → fabrics.id` | Fabric purchase challans from suppliers. Receiving a purchase atomically increments fabric stock and supplier payable. |
| `inventory_movements.json` | `id` (`MOV-...`) | `fabric_id → fabrics.id` | Append-only stock ledger (`purchase_in`, `order_out`, `adjustment`). |
| `payments.json` | `id` (`PAY-...`) | `account_id → bank_accounts.id`, `invoice_id?`, `supplier_id?` | Customer receipts & supplier payouts. Explicitly flagged `is_simulation: true` when no real payment gateway is attached. |
| `expenses.json` | `id` (`EXP-...`) | `account_id → bank_accounts.id` | Operating expenses (rent, utilities, trims, salaries) debited from cash/bank accounts. |
| `bank_accounts.json` | `id` (`BA-01`..) | — | Cash drawer, business bank accounts, and MFS merchant wallet. |
| `bank_transactions.json` | `id` (`TX-...`) | `account_id → bank_accounts.id` | Double-checkable debit/credit ledger with reconciliation flag. |
| `idempotency.json` | `key` | — | Persistent idempotency map preventing duplicate stock, purchase, payment, or expense postings. |

## Concurrency & Integrity Guarantees
- **Per-file async lock queue:** All mutations execute sequentially through `withDbLock()` so concurrent requests cannot overwrite each other.
- **Atomic file writes:** Data is written to a temp file and atomically renamed over the target file (`fs.rename`).
- **Idempotency keys:** Financial & stock-mutating endpoints (`orders`, `purchases`, `payments`, `expenses`, `bank/transfer`) require or accept an `idempotencyKey` and replay the cached result on duplicate submissions.
