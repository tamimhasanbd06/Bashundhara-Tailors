# Phase 11 — IndexedDB Entity Inventory (`bashundhara_demo_db`)

Schema Version: `1` | Total Object Stores: **`23`** (`1` metadata + `22` resettable Category B stores).

| # | Store Name | Category | Primary Key | Reset on 24h? | Purpose |
|---|---|---|---|---|---|
| 1 | `meta` | Metadata | `id` (`active_cycle`) | Rewritten | Tracks `cycle_id`, `expires_at_ms`, `reset_count`, `reset_reason` |
| 2 | `customers` | Category B | `id` | Yes | Synthetic baseline & checkout-created demo customers |
| 3 | `profiles` | Category B | `id` | Yes | Non-sensitive demo profile preferences |
| 4 | `addresses` | Category B | `id` | Yes | Demo delivery addresses |
| 5 | `employees` | Category B | `id` | Yes (reseeded) | 4 baseline synthetic employees (`DEMO-EMP-001..004`) |
| 6 | `assignments` | Category B | `id` | Yes | Employee-to-order task assignments & workload status |
| 7 | `orders` | Category B | `id` | Yes | Readymade, Custom, and Mixed demo orders |
| 8 | `order_items` | Category B | `id` | Yes | Order line items with pricing & yardage snapshots |
| 9 | `order_status_history` | Category B | `id` | Yes | Audit trail of valid stage transitions |
| 10 | `payments` | Category B | `id` | Yes | Simulated payment attempts (`SIMULATED_SUCCESS`, `FAILED`, `CANCELLED`) |
| 11 | `invoices` | Category B | `id` | Yes | Printable invoices marked `DEMO — NOT A REAL TRANSACTION` |
| 12 | `measurement_quotations` | Category B | `id` | Yes | Showroom measurement pending quotation records |
| 13 | `variant_stock` | Category B | `id` | Yes (reseeded) | Readymade SKU stock balances & thresholds |
| 14 | `stock_movements` | Category B | `id` | Yes | Append-only deduction, reversal, and manual adjustment ledger |
| 15 | `fabric_stock` | Category B | `id` | Yes (reseeded) | Fabric variant yardage stock balances |
| 16 | `fabric_movements` | Category B | `id` | Yes | Custom tailoring fabric consumption ledger |
| 17 | `product_overrides` | Category B | `id` | Yes | Temporary admin overrides for existing catalog products |
| 18 | `custom_products` | Category B | `id` | Yes | Temporary admin-created catalog products |
| 19 | `fabric_overrides` | Category B | `id` | Yes | Temporary admin overrides for fabrics |
| 20 | `custom_fabrics` | Category B | `id` | Yes | Temporary admin-created fabrics |
| 21 | `media_blobs` | Category B | `id` | Yes | Validated demo image uploads (`<=2MB`, PNG/JPEG/WebP) |
| 22 | `notifications` | Category B | `id` | Yes | Customer/admin/employee in-app notifications |
| 23 | `activity_logs` | Category B | `id` | Yes | Non-sensitive operational activity log |
