# MASTER_PLAN.md — Bashundhara Fabrics & Tailors

| Part | Scope | Status |
| --- | --- | --- |
| Part 1/5 | Initial audit, baseline docs, `1400px` approved `21:9` banner restore, design tokens & typography | Completed & Verified |
| Part 2/5 | Complete bilingual dictionary (`বাংলা / EN`), responsive shell (`320px–2560px`), fail-closed `CorruptedDataError`, versioning & `database/` layout | Completed & Verified |
| Part 3/5 | 42 normalized DB-table-named JSON seed files (50 garments, 15 fabrics / 75 variants, 10 customers, 5 employees, 1 admin, 5 suppliers, 30 orders, 20 invoices) + idempotent repository | Completed & Verified |
| Part 4/5 | Dedicated `/login/admin`, `/login/employee`, `/login/customer` routes, Show/Hide password, rate limiting (`429`), strict RBAC (`401`/`403`), customer-supplied fabric (`0` charge) & server-side pricing | Completed & Verified |
| Part 5/5 | Global bilingual error recovery (`error.tsx`, `global-error.tsx`, `not-found.tsx`), asset audit report, PostgreSQL migration plan (`PLANNED — NOT IMPLEMENTED`), handover docs & full E2E workflow tests | Completed & Verified |

## Future Phases (`PLANNED — NOT IMPLEMENTED`)
See `planning/08-future-advanced-system/README.md` and `docs/database-migration-plan.md`.
