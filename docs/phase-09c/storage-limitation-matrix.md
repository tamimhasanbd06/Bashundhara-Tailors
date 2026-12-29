# Phase 09C — Feature-by-Feature Storage Limitation Matrix

No external database (Supabase/Postgres/etc.) is active in this phase.

| Feature | Local (`local_json_fs`) | Vercel Serverless (`ephemeral_memory_demo`) | Durable Across Redeploy / Cold Start? | Requires External DB for Production? |
| --- | --- | --- | --- | --- |
| Readymade catalog (28 products, 290 variants) | Disk JSON + deployment snapshot | Read-only bundled `database/deployment/` | Yes (static snapshot) | Only for live admin editing |
| Custom tailoring catalog (5 countries, 10 fabrics, 7 garments) | Disk JSON + deployment snapshot | Read-only bundled `database/deployment/` | Yes (static snapshot) | Only for live admin editing |
| User registration | Writes `server-data/login.json` & `customers.json` | Ephemeral in-memory only | **No** on Vercel | **Yes** |
| Login sessions & logout revocation | Signed cookie + `revoked_sessions.json` | Signed cookie (requires `BT_SESSION_SECRET`); revocation in-memory | Partial (cookie yes, revocation no) | **Yes** (shared revocation store) |
| Customer profiles & addresses | Writes `server-data/customers.json` | Ephemeral in-memory only | **No** on Vercel | **Yes** |
| Admin product creation / updates | Writes `server-data/rm_*.json` | Ephemeral in-memory only | **No** on Vercel | **Yes** |
| Shopping cart | `localStorage` (`bt.ui.prefs.v1` / demo store) | Browser `localStorage` | Browser-only (single device) | **Yes** (for cross-device sync) |
| Saved measurements | Writes `server-data/*.json` / local draft | Ephemeral in-memory / browser draft | **No** on Vercel | **Yes** |
| Orders & invoices | Writes `server-data/commerce_orders*.json` | Ephemeral in-memory only | **No** on Vercel | **Yes** |
| Payment intents (simulation) | Writes `server-data/commerce_payments.json` | Ephemeral in-memory only | **No** on Vercel | **Yes** (+ real gateway webhooks) |
| Inventory stock deduction | Atomic write to `rm_variants.json` / `ct_fabric_variants.json` | Ephemeral in-memory only | **No** on Vercel | **Yes** (transactional locking) |
| Production / order tracking | Reads `server-data/commerce_order_status_history.json` | Ephemeral in-memory only | **No** on Vercel | **Yes** |
| Locale preference (`bn`/`en`) | `localStorage` + `bt_locale` cookie | `localStorage` + `bt_locale` cookie | Yes (per browser) | No |

**Summary:** Catalog browsing, customization, simulated checkout flow, and UI preferences work reliably on Vercel Preview from the bundled deployment snapshot. Persistent multi-user writes (orders, accounts, inventory, payments, ERP records) require connecting a durable database before commercial launch.
