# Phase 11 — Accounting Rules (Simulated Integer-BDT Ledger)

1. **Integer BDT Only:** All monetary totals, discounts, delivery fees, taxes, payments, refunds, and dues are rounded to safe non-negative integers via `safeBdt()`.
2. **Line Total Formula:** `line_total_bdt = qty * unit_price_bdt`.
3. **Order Grand Total:** `total_bdt = max(0, subtotal_bdt - discount_bdt + delivery_charge_bdt + tax_bdt)`.
4. **Payment Balance:** `paid_bdt` sums unique `SIMULATED_SUCCESS` payment records (deduplicated by `tx_ref`); `due_bdt = max(0, total_bdt - (paid_bdt - refunded_bdt))`.
5. **Cancellation Impact:** Cancelled orders remain visible in history with `status: 'cancelled'`, are excluded from `gross_sales_bdt`, `simulated_collected_bdt`, and `outstanding_balance_bdt`, and cannot be cancelled twice.
6. **Mandatory Demo Labeling:** Every invoice and payment record is explicitly marked `DEMO — NOT A REAL TRANSACTION` / `ডেমো — এটি কোনো বাস্তব আর্থিক লেনদেন নয়`.
7. **Zero Real Money Movement:** No live payment gateway API keys or real financial settlements exist anywhere in this implementation.
