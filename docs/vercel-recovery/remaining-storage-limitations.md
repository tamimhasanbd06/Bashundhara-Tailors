# Phase 09A — Remaining Storage Limitations

While all **immutable public catalog and configuration data** (Readymade, Custom Tailoring, fabrics, garments, design options, rules, pricing, templates, assets) now loads reliably on Vercel without filesystem writes, Vercel serverless instances are stateless and ephemeral.

## Features Requiring Shared Durable Storage Later
Until an external database is authorized and provisioned (Supabase remains suspended per project instructions), the following mutable features are **ephemeral per warm serverless instance** on Vercel:

1. **Orders & Stock Deductions** (`commerce_orders.json`, `orders.json`, `rm_variants.json`, `ct_fabrics.json`, `ct_fabric_variants.json`): Demo orders succeed cleanly without `EROFS` and are tagged `persistence_mode: 'ephemeral_memory_demo'`, `durable_storage: false`, and `is_payment_simulation: true`, but they do not persist across cold starts or separate instances.
2. **Saved Customer Measurement Profiles** (`ct_measurement_profiles.json`): Stored only in process memory on read-only runtimes.
3. **Admin / Staff Mutations** (creating employees, updating catalog prices/stock, advancing production stages, posting expenses/payments): Not durably shared across Vercel instances.
4. **Revoked Session JTI List & Idempotency Keys** (`revoked_sessions.json`, `idempotency.json`): Scoped to a single warm instance on Vercel.
5. **Login Rate Limiting**: In-memory per instance (not globally distributed).
6. **Customer-Supplied Fabric Custody Ledger** (`customer_fabrics.json`): Requires durable shared storage for real multi-session tracking.

## Operational Note
- Local writable JSON mode (`server-data/`) continues to provide full single-host atomic durability via `.wal.json` recovery and `withDbLock`.
- Set `BT_SESSION_SECRET` in Vercel environment variables so signed cookies remain valid across serverless cold starts and instances.
