# Phase 11 — Local Demo Database Architecture

## Overview
Phase 11 introduces a browser-local temporary persistence engine (**`bashundhara_demo_db`**) powered by **IndexedDB** (with an explicitly labeled `MemoryDemoAdapter` fallback for non-browser tests or restricted contexts). It connects Customer Checkout, Customer Account/Invoices, Catalog Overlays, Admin Dashboard, and Employee Work Queue into one synchronized transactional workspace with an automatic **24-hour absolute-timestamp reset**.

## Data Classification
- **Category A — Immutable Original Deployment Data:** `database/deployment/` (18 allowlisted JSON tables), `database/seed/` (42 normalized seed tables), static commerce images, and translations. Never mutated by browser demo operations.
- **Category B — Temporary Mutable Demo Data (IndexedDB, reset every 24h):** 22 resettable object stores inside `bashundhara_demo_db` (`orders`, `order_items`, `order_status_history`, `payments`, `invoices`, `stock_movements`, `fabric_movements`, `variant_stock`, `fabric_stock`, `customers`, `profiles`, `addresses`, `employees`, `assignments`, `measurement_quotations`, `notifications`, `activity_logs`, `product_overrides`, `custom_products`, `fabric_overrides`, `custom_fabrics`, `media_blobs`).
- **Category C — Persistent Non-Business Preferences:** Language selection (`bn`/`en`), PWA install state, service worker registration, and real server-side `HttpOnly` auth cookies. Never cleared by the 24-hour demo reset.

## Key Modules (`src/lib/demo-db/`)
- `configuration.ts` — Environment config (`NEXT_PUBLIC_APP_MODE`, `NEXT_PUBLIC_DEMO_STORAGE`, `NEXT_PUBLIC_DEMO_RESET_HOURS`, `NEXT_PUBLIC_DEMO_SYNC_TABS`).
- `schema.ts` — Schema v1 defining 23 object stores (`meta` + 22 resettable Category B stores) and indexes.
- `database.ts` — `IndexedDbDemoAdapter` (atomic multi-store batches, `onversionchange`, storage estimator) and `MemoryDemoAdapter`.
- `types.ts` — Strict TypeScript interfaces and `DemoRepositoryAdapter` future-database migration contract.
- `validation.ts` — Order state machine (`READYMADE` bypasses cutting/stitching), `assertNoSensitiveFields()`, sanitization, image blob check (`<=2MB` PNG/JPEG/WebP).
- `calculations.ts` — Pure integer-BDT financial, inventory, fabric consumption, and dashboard aggregation engine.
- `events.ts` — 16 typed domain events and local subscriber bus.
- `synchronization.ts` — `BroadcastChannel('bt-demo-db-sync-v1')` + `localStorage` ping fallback via `localStorageStore.ts` with nonce loop guard.
- `seed.ts` — Synthetic employees/customers (`DEMO-EMP-001..004`, `DEMO-CUS-001..003`) and read-only catalog stock hydrator.
- `reset.ts` — 24-hour absolute-expiry lifecycle, Web Locks cross-tab reset coordination, test clock hooks.
- `services/demoCommerceService.ts` — Transactional services for orders, simulated payments, cancellations, assignments, production stages, quotations, products, stock, validation, and sanitized export.

## Authoritative Boundaries
- Server-side RBAC (`401`/`403`) and mandatory `402`/`409` payment gating in `POST /api/commerce/orders` remain unchanged and authoritative.
- `localStorage` access remains strictly restricted to `src/services/localStorageStore.ts` (holding only lightweight metadata hints `bt.demo.cycle.meta.v1` and sync nonce `bt.demo.sync.ping.v1`).
- No external database, Supabase, Firebase, MongoDB, PostgreSQL, or real payment gateway was introduced.
