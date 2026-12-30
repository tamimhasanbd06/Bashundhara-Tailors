# Phase 11 — Simulated Payment Integration

- **Server Authority Preserved:** `CommerceCheckoutSection.tsx` continues to run the mandatory server-side payment lifecycle against `/api/commerce/payments` and `/api/commerce/orders` (`402` missing/failed/cancelled, `409` payment reuse, `price_is_estimate` showroom quotation bypass).
- **Non-Fatal Mirror:** Only after `POST /api/commerce/orders` returns `2xx` does the client mirror the confirmed order into `bashundhara_demo_db` via `placeDemoOrderFromConfirmation()` inside a non-fatal `try/catch` block.
- **Provider Alias Normalization:** Legacy server labels (`cash_on_delivery`, `bkash_sim`, `nagad_sim`, `bank_sim`) are normalized cleanly to `PaymentProviderId` (`cash`, `bkash`, `nagad`, `bank_transfer`).
- **Retry & Duplicate Safety:** `recordSimulatedPaymentAttempt()` enforces idempotency keys (`idempotency_key`), blocks a second `SIMULATED_SUCCESS` on an already-paid order, and logs failed/cancelled attempts separately without affecting gross sales.
- **Zero Live Payments:** All payment records have `is_simulated: true` and `label_notice: 'DEMO — NOT A REAL TRANSACTION'`.
