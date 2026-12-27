# বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স (`Bashundhara Fabrics & Tailors`)

A bilingual (`বাংলা / EN`) bespoke tailoring storefront, custom measurement & ordering workflow, customer portal, and JSON-backed ERP dashboard built with **Next.js 15**, **React 19**, **TypeScript**, and **Tailwind CSS 4**.

> **Demo Notice:** Payment gateways are simulated (`is_simulation: true`) — no live payment gateway is connected.

## Key Capabilities
- **Bilingual Storefront (`বাংলা / EN`):** Instant navbar toggle persisted via `src/services/localStorageStore.ts` without resetting cart, measurements, or unsaved forms (`Currency: BDT`, `Timezone: Asia/Dhaka`).
- **Responsive Shell (`320px–2560px`):** `max-w-[1400px]` approved `21:9` sand-ivory hero banner, `overflow-x-clip`, scrollable tables, and `44×44px+` touch targets.
- **Role-Based Auth & Dedicated Login Portals:** `/login`, `/login/admin`, `/login/employee`, `/login/customer` with Email/Phone + Password, Show/Hide toggle, `HttpOnly` cookie sessions, server-side revocation on logout, and sliding-window rate limiting (`429`).
- **Custom Order & Own-Fabric Flow:** Supports both shop fabrics (with stock deduction & ledger movement) and **Customer-Supplied Fabric** (`fabric_cost_bdt = 0`, zero shop stock deduction, custody stored in `customer_fabrics.json`).
- **Server-Backed JSON Persistence:** `src/server/jsonDb.ts` provides single-writer locking, validated atomic writes, `.wal.json` crash recovery, optimistic versioning, persistent idempotency, and fail-closed `CorruptedDataError`.
- **Normalized 42-Table Seed Blueprint (`database/seed/`):** 50 garments across 9 categories, 5 fabric categories, 15 fabrics, 75 color variants, 10 customers, 5 employees, 1 admin, 5 suppliers, 30 orders, and 20 sales invoices.

## Quick Commands
```bash
npm run lint                        # TypeScript check (tsc --noEmit)
NODE_ENV=production npx next build  # Production build (65 routes)
```

## Documentation
- `AGENTS.md` — AI agent & engineering handover guide
- `MASTER_PLAN.md` — Master task milestones (Parts 1/5 – 5/5)
- `PROJECT_STATUS.md` — Verified vs pending status matrix
- `CHANGELOG.md` — Delivery history across Parts 1–5
- `docs/database-migration-plan.md` — Future PostgreSQL migration roadmap (`PLANNED — NOT IMPLEMENTED`)
- `docs/asset-cleanup-report.md` — Non-destructive public asset audit
