# Future Advanced System Roadmap

> **STATUS: PLANNED — NOT IMPLEMENTED**

This folder tracks capabilities intentionally deferred beyond the Part 1–5 JSON-backed tailoring application:

1. **Managed Relational Database & ORM:** PostgreSQL + Drizzle/Prisma replacing `server-data/` JSON files (see `/docs/database-migration-plan.md`).
2. **Real Payment Gateways:** Live bKash / Nagad / SSLCommerz webhook verification with idempotent callback handling (currently **Simulated / Demo only**).
3. **Full Double-Entry Accounting Suite:** Fiscal periods, journal reversal workflows, bank statement CSV import, and statutory VAT/tax reporting.
4. **SMS / WhatsApp / Email Notifications:** Automated order-stage alerts (`cutting`, `qc`, `ready`, `delivered`) using verified provider credentials.
5. **Multi-Branch Stock & Cash Controls (J06):** Cross-branch warehouse transfers, branch-level P&L, and role-scoped branch visibility.
6. **Observability & Automated E2E CI:** Structured error tracking, PostgreSQL backup drills, and Playwright visual regression tests at 320px–2560px and 200% zoom.

**Permanent Business Rule Exclusions:** `L05` (home measurement service) and unverified `"পাইনাদী ডরিক মাদানী টাওয়ার"` address remain excluded unless explicitly approved.
