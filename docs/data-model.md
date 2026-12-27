# Bashundhara Fabrics & Tailors — Data Model & Storage Strategy

See also `docs/DATABASE_SCHEMA.md` for table-level primary/foreign key definitions.

## Dual Storage Layers
1. **Server Authoritative JSON Tables (`server-data/`, git-ignored):**
   - Managed by `src/server/jsonDb.ts` with per-key async mutex (`withDbLock`), atomic temp-file rename (`fs.rename`), persistent idempotency (`idempotency.json`), session revocation (`revoked_sessions.json`), and Write-Ahead Journal crash recovery (`.wal.json` via `writeAtomicMulti`).
   - Seeded deterministically from `src/server/seedData.ts`:
     - `garments.json`: **54** garments across 9 categories (`shirt`, `pant`, `pajama`, `blazer`, `blazer_pant`, `koti`, `panjabi`, `jubba`, `sherwani`)
     - `fabrics.json`: **15** fabrics across 5 categories (`cotton`, `linen`, `wool`, `silk`, `blended`), **75** color variants (5 per fabric), each with local image URL
     - `customers.json`: **12** customers (`C1`..`C12`)
     - `employees.json`: **6** employees (`EMP-01`..`EMP-06`)
     - `suppliers.json`: **5** suppliers (`SUP-01`..`SUP-05`)
     - Related transactional tables: `orders.json`, `production_jobs.json`, `invoices.json`, `purchases.json`, `inventory_movements.json`, `payments.json` (`is_simulation: true`), `expenses.json`, `bank_accounts.json`, `bank_transactions.json`
   - Private credentials: `server-data/login.json` storing per-user salted `scrypt` hashes (never exposed to browser or `.env`). In production (`NODE_ENV=production`), default demo accounts are not seeded unless `BT_ENABLE_DEMO_SEED=true`.

2. **Browser Preferences & Drafts (`src/services/localStorageStore.ts`):**
   - UI components never access `window.localStorage` directly.
   - Allowed client keys: `bt.ui.prefs.v1` (locale preference `bn`/`en`), `bt.draft.v1` (custom order form draft), and legacy mock adapter keys `bt.demo.v1` / `bt.erp.v1`.
   - Zero auth tokens or passwords are stored in `localStorage` or `sessionStorage`.

## Authoritative Server Calculation Rules (`src/server/calculations.ts`)
- `subtotal_bdt = max(unit_price * qty, fabric_cost + tailoring_charge)`
- `discount_bdt = min(discount_input, subtotal_bdt)`
- `total_bdt = (subtotal_bdt - discount_bdt) + tax_bdt`
- `due_bdt = max(0, total_bdt - paid_bdt)` (verified example: invoice `৳1,800`, paid `৳500` → due `৳1,300`, status `partial`)
- `COGS = sum(orders.fabric_cost_bdt) + round(sum(orders.tailoring_charge_bdt) * 0.55)`
- `Gross Profit = Revenue - COGS`
- `Net Profit = Gross Profit - sum(expenses.amount_bdt)`
