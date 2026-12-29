# Phase 09B — Future Live Payment Integration Guide

This document defines how to attach real Bangladeshi payment gateways later without changing checkout UI contracts or compromising security.

## Environment Flags (`.env.example`)
Keep all secrets strictly server-side (never prefix with `NEXT_PUBLIC_`):
- `PAYMENT_MODE=simulation` (set to `live` only when real adapters are implemented and verified)
- `ENABLE_LIVE_PAYMENTS=false` (set to `true` only after sandbox & production UAT pass)
- `SSLCOMMERZ_STORE_ID=`
- `SSLCOMMERZ_STORE_PASSWD=`
- `BKASH_APP_KEY=`
- `BKASH_APP_SECRET=`
- `NAGAD_MERCHANT_ID=`
- `ROCKET_MERCHANT_ID=`
- `UPAY_MERCHANT_ID=`
- `BANK_TRANSFER_ACCOUNT_LABEL=`

## Required Adapter Implementation Checklist
Each live provider adapter in `src/server/paymentProviders.ts` must implement `PaymentProviderAdapter`:
1. **`createPaymentIntent`**: Persist server-computed `amount_bdt`, `payload_fingerprint`, and unique `idempotency_key` inside `withDbLock` before calling any gateway.
2. **`initiatePayment`**: Call the provider's server-side session creation API and return a redirect/session URL without embedding merchant secrets in the client.
3. **`verifyPayment`**: Re-verify transaction status and exact `amount_bdt` + `currency` (`BDT`) directly against the provider's server-to-server validation API. Only set `VERIFIED_PAID` after independent verification succeeds.
4. **`handleCallback` / `handleWebhook` (IPN)**: Validate HMAC/signature headers and transaction reference idempotently. Never trust browser redirect query parameters alone.
5. **`cancelPayment` / `refundPayment`**: Record audited state transitions with `_version` bumps and idempotency keys.
6. **Direct Bank Transfer & Cash**: Require an authorized staff role (`owner`, `manager`, or `cashier`) to mark receipts as `VERIFIED_PAID` after checking deposit slips or cash ledger entries.

## Durable Database Prerequisite
Before enabling live payments in production on Vercel, migrate `commerce_payments.json`, `commerce_orders.json`, and inventory tables off ephemeral serverless memory onto a durable transactional database (e.g., PostgreSQL with row-level locking).
