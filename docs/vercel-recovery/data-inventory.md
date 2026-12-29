# Phase 09A — Data Inventory

## A. Immutable Public Deployment Catalog (`database/deployment/`)
Exported deterministically via `npm run data:export`, validated via `npm run data:validate`, and statically imported via `src/server/deploymentCatalog.ts` (never placed in `public/`).

| Table | `server-data` (Local) | `database/deployment` | `commerceSeed` | Read Mechanism |
| --- | ---: | ---: | ---: | --- |
| `rm_categories.json` | 7 | 7 | 7 | `readRmCategories()` |
| `rm_colors.json` | 10 | 10 | 10 | `readRmColors()` |
| `rm_sizes.json` | 5 | 5 | 5 | `readRmSizes()` |
| `rm_products.json` | 28 | 28 | 28 | `readRmProducts()` |
| `rm_images.json` | 86 | 86 | 86 | `readRmImages()` |
| `rm_variants.json` | 290 | 290 | 290 | `readRmVariants()` |
| `ct_fabric_countries.json` | not seeded locally | 5 | 5 | `readCtCountries()` |
| `ct_fabrics.json` | not seeded locally | 10 | 10 | `readCtFabrics()` |
| `ct_fabric_variants.json` | not seeded locally | 20 | 20 | `readCtFabricVariants()` |
| `ct_garment_types.json` | not seeded locally | 7 | 7 | `readCtGarmentTypes()` |
| `ct_fabric_garment_compat.json` | not seeded locally | 24 | 24 | `readCtFabricGarmentCompat()` |
| `ct_design_options.json` | not seeded locally | 31 | 31 | `readCtDesignOptions()` |
| `ct_design_values.json` | not seeded locally | 69 | 69 | `readCtDesignValues()` |
| `ct_design_compat_rules.json` | not seeded locally | 4 | 4 | `readCtDesignCompatRules()` |
| `ct_measurement_templates.json` | not seeded locally | 7 | 7 | `readCtMeasurementTemplates()` |
| `ct_consumption_rules.json` | not seeded locally | 7 | 7 | `readCtConsumptionRules()` |
| `ct_tailoring_charges.json` | not seeded locally | 7 | 7 | `readCtTailoringCharges()` |
| `ct_settings.json` | not seeded locally | 1 (object) | 1 (object) | `readCtSettings()` |

## B. ERP Seed Data (`src/server/seedData.ts` & `database/seed/`)
- `database/seed/` contains 42 normalized table JSON files + `README.md` (43 files total).
- `src/server/seedData.ts` supplies runtime fallback counts:
  - 54 garments, 15 fabrics, 12 customers, 6 employees, 5 suppliers, 8 orders, 5 purchases, 4 expenses, 4 bank accounts, 5 bank transactions.
- `src/data/` contains 21 legacy/static reference JSON/TS files (including `brandDirectory.ts`).

## C. Excluded Private / Mutable Operational Tables
Never exported to `database/deployment/` and never placed inside `public/`:
`login.json`, `users.json`, `customers.json`, `employees.json`, `orders.json`, `commerce_orders.json`, `commerce_order_items.json`, `commerce_order_status_history.json`, `commerce_stock_movements.json`, `ct_measurement_profiles.json`, `measurement_profiles.json`, `customer_fabrics.json`, `payments.json`, `invoices.json`, `bank_accounts.json`, `bank_transactions.json`, `revoked_sessions.json`, `idempotency.json`.

## D. Static Media Assets (`public/assets/`)
- Verified all code-referenced paths under `/assets/commerce/`, `/assets/tailoring/`, and `/assets/fabrics/` exist on disk.
- `database/deployment/` validation confirmed zero broken image references across `rm_images.json`, `ct_fabrics.json`, `ct_fabric_variants.json`, and `ct_garment_types.json`.
