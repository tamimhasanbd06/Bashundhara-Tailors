# Phase 09B — Payment Architecture

## Core Design Principles
- **Simulation Only by Default:** `PAYMENT_MODE=simulation` and `ENABLE_LIVE_PAYMENTS=false`. Zero external HTTP calls are made to any payment gateway.
- **Fail-Closed Live Guard:** When `PAYMENT_MODE=live` and `ENABLE_LIVE_PAYMENTS=true` are set without a configured adapter, `getPaymentAdapter()` returns `createDisabledLiveAdapter()`, which throws an error and returns `live_provider_not_configured` — **never silently falling back to simulation**.
- **No Sensitive Inputs:** No card number, CVV, PIN, OTP, or bank account password fields exist anywhere in the UI or API.
- **Server-Authoritative Totals & Fingerprinting:** Payment intents compute totals exclusively on the server (`calculateCommerceTotals` + `resolveAndPriceCustomConfig`) and store a SHA-256 `payload_fingerprint` covering sorted readymade items, custom config, delivery method, and coupon code.

## Provider Directory (`PAYMENT_PROVIDERS`)
| ID | Group | Bengali Label | English Label |
| --- | --- | --- | --- |
| `sslcommerz` | `gateway` | SSLCOMMERZ | SSLCOMMERZ |
| `bank_transfer` | `bank` | সরাসরি ব্যাংক ট্রান্সফার | Direct Bank Transfer |
| `bkash` | `mfs` | বিকাশ (bKash) | bKash |
| `nagad` | `mfs` | নগদ (Nagad) | Nagad |
| `rocket` | `mfs` | রকেট (Rocket) | Rocket |
| `upay` | `mfs` | উপায় (Upay) | Upay |
| `cash` | `cash` | নগদ অর্থ (সরাসরি) | Cash Payment (Direct) |

## Lifecycle States
- `PAYMENT_PENDING` → `PROCESSING` → `SIMULATED_SUCCESS` (simulation) or `VERIFIED_PAID` (future verified live payment)
- Terminal failure/cancel states: `FAILED`, `CANCELLED`, `EXPIRED`, `REFUNDED`
- Already-completed payments (`SIMULATED_SUCCESS` / `VERIFIED_PAID`) cannot be downgraded back to pending or failed via duplicate calls.

## Server-Side Order Gate (`POST /api/commerce/orders`)
1. If any item is a custom tailoring order with `measurement_method === 'showroom'`, it bypasses payment and is recorded as `stage: 'measurement_pending'`, `measurement_pending: true`, `price_confirmed: false`, `payment_status: 'unpaid'`.
2. For all other orders:
   - Missing `payment_intent_id` → **`402 Payment Required`**
   - Unknown payment intent → **`402 Payment Required`**
   - Status not in `{SIMULATED_SUCCESS, VERIFIED_PAID}` → **`402 Payment Required`**
   - `amount_bdt` or `payload_fingerprint` mismatch → **`402 Payment Required`**
   - `payment_intent_id` already linked to another `order_ref` → **`409 Conflict`**
   - Matching idempotency key → **`200 OK`** replaying the original order (no duplicate write or double deduction)
