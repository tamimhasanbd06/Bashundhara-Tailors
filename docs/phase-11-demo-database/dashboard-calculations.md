# Phase 11 — Dashboard Calculation Definitions

All KPIs in `DemoLiveOverviewPanel` are computed deterministically by `computeDemoFinancialSummary()` in `src/lib/demo-db/calculations.ts` using integer BDT arithmetic (no floating-point currency drift):

- **Total Orders:** Count of all records in `orders` within optional date range (`Asia/Dhaka` business date).
- **Active Orders:** Count of orders where `status !== 'cancelled'`.
- **Gross Sales (`gross_sales_bdt`):** Sum of `order.total_bdt` across non-cancelled orders.
- **Net Sales (`net_sales_bdt`):** `max(0, gross_sales_bdt - refunds_total_bdt)`.
- **Simulated Collected (`simulated_collected_bdt`):** Deduplicated sum (by `tx_ref`) of `payments.amount_bdt` where `status === 'SIMULATED_SUCCESS'` and parent order is active.
- **Outstanding Balance (`outstanding_balance_bdt`):** Sum of `order.due_bdt` across active orders.
- **Failed Attempts (`failed_payment_attempts`):** Deduplicated count of `SIMULATED_FAILED` / `CANCELLED` attempts.
- **Low / Out-of-Stock Variants:** Active `variant_stock` rows where `avail = max(0, stock_qty - reserved_qty)` satisfies `0 < avail <= low_stock_threshold` or `avail === 0`.
- **Fabric Consumed Yards:** Sum of `abs(yards_delta)` across `fabric_movements` with `movement_type === 'consumption'`.
- **Employee Workload:** Mutually exclusive per-employee counts across `assignments` (`assigned`, `in_progress`, `completed`).
