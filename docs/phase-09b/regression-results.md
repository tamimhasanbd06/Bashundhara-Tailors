# Phase 09B — Regression Results

## Executed Verification Commands & Results
| Command / Suite | Result | Details |
| --- | --- | --- |
| `npm run data:validate` | PASS | 18 deployment tables validated (7 rm categories, 28 products, 290 variants, 86 images; 5 ct countries, 10 fabrics, 20 variants, 7 garments, 31 options, 69 values) |
| `npm run data:compare` | PASS | `Drift / missing entries: 0` |
| `npx tsx src/services/__tests__/phase09b.test.ts` | PASS | 7 providers, `402` missing/failed/cancelled/tampered, `200` idempotent retry, `409` reuse, showroom unpaid quotation, fail-closed live mode, 173 balanced i18n keys, `localizeApiError` |
| `npx tsx src/services/__tests__/vercelParity.test.ts` | PASS | Ephemeral memory demo mode, full catalog counts, `401` invoice RBAC, `402` unpaid order block, simulated payment → `201` order, zero leaked private JSONs in `public/` |
| `src/components/shell/__tests__/layoutShell.test.ts` | PASS | All 6 layout shell tests passed |
| Remaining `src/**/*.test.ts` suites | PASS | Field security (6), Homepage (7), Info pages (6), ERP system (5), Part 2 (5), Part 3 seed (3), Part 4 auth/workflow (5), Part 5 E2E (3), Phase 6 commerce, Phase 8 tailoring, Role dashboard (5), Server ERP (8) |
| `compile_applet` | PASS | Next.js production build succeeded |
| `lint_applet` (`tsc --noEmit`) | PASS | Zero TypeScript errors |
| Live HTTP smoke (`127.0.0.1:3000`) | PASS | `200` on `/`, `/readymade`, `/custom-tailoring`, `/commerce-checkout`, `/login*`, `/api/health`, `/api/commerce/readymade`, `/api/commerce/custom-tailoring`, `/api/commerce/payments`; `402` on unpaid `POST /api/commerce/orders` |
| API route runtime & dynamic flags | PASS | **27/27** routes export `runtime = 'nodejs'` and `dynamic = 'force-dynamic'` (`bun.lock` removed) |

## Note on Initial Test Run Fix
During the first test run, `phase09b.test.ts` failed on its showroom measurement test fixture because it passed `garment_id` / `measurement_mode` instead of the exact `DirectCheckoutPayload['custom_config']` fields (`garment_type_id`, `country_id`, `option_selections`, `measurement_method: 'showroom'`, `measurement_unit: 'in'`, `measurements_in: {}`). Updating the test fixture resolved the assertion and the full `phase09b.test.ts` suite passed cleanly.
