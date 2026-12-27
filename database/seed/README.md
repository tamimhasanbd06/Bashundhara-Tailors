# Database Seed Contract

Deterministic relational seed builders live in `src/server/seedData.ts`:
- `buildGarmentsSeed()` → 54 garments (9 categories × 6)
- `buildFabricsSeed()` → 15 fabrics (5 categories × 3, 5 color variants each = 75 variants)
- `buildCustomersSeed()` → 12 customers
- `buildEmployeesSeed()` → 6 employees
- `buildSuppliersSeed()` → 5 suppliers
- `buildInitialOrdersSeed()`, `buildPurchasesSeed()`, `buildExpensesSeed()`, `buildBankAccountsSeed()`, `buildBankTransactionsSeed()`

> **Security Rule:** Passwords and hashes are NEVER placed in `database/seed/` or `src/data/`. Runtime credentials live solely in git-ignored `server-data/login.json` using per-user salted `scrypt` hashes.
