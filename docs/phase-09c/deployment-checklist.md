# Phase 09C — Vercel Deployment Checklist

## Required Environment Variables
| Variable | Required on Vercel | Recommended Value / Rule | Notes |
| --- | --- | --- | --- |
| `BT_SESSION_SECRET` | **Yes** | Cryptographically random string, `>= 16` chars (32+ bytes recommended) | Inspected in `src/server/auth.ts`: falls back to random per-process secret if missing, breaking sessions across serverless invocations. |
| `APP_MODE` | Optional | `standard` or `demo` | Returned by `/api/health`. |
| `PAYMENT_MODE` | Yes (simulation) | `simulation` | Keeps checkout explicitly labeled as simulation; live adapter fails closed. |
| `ENABLE_LIVE_PAYMENTS` | Yes (safety) | `false` | Never enable without signed merchant gateway integration and server webhooks. |
| `NEXT_PUBLIC_SITE_URL` | Recommended | `https://<your-vercel-domain>` | Used for canonical metadata, OpenGraph URLs, and sitemap. |
| `BT_ENABLE_DEMO_SEED` | Optional | `false` on public preview unless demo accounts desired | Controls optional demo seeding behavior. |

## Pre-Deploy Build Validation
- `package.json` now executes `"prebuild": "npm run data:validate"` automatically before `next build`.
- Fails closed if any of the 18 deployment tables in `database/deployment/` are missing, empty, malformed, or fail checksum validation.
- Never overwrites `database/deployment/` from empty runtime directories.
- Keeps `npm run data:export`, `npm run data:validate`, and `npm run data:compare` available for manual parity checks.

## Verification Steps After Pushing to Vercel
1. Confirm Git repository tracks `database/deployment/*.json`, `src/server/deploymentCatalog.ts`, `scripts/data-*.ts`, `public/assets/**`, and all 27 API routes.
2. Confirm `BT_SESSION_SECRET`, `PAYMENT_MODE=simulation`, and `ENABLE_LIVE_PAYMENTS=false` are configured in Vercel Project Settings.
3. Deploy an isolated Preview deployment first.
4. Check `GET /api/health` (`ok: true`, `payment_mode: "simulation"`, expected `counts`).
5. Check `GET /api/commerce/readymade` (28 products) and `GET /api/commerce/custom-tailoring` (5 countries, 10 fabrics, 7 garments).
6. Test direct navigation and hard refresh on `/readymade`, `/readymade/royal-forest-cotton-panjabi`, `/custom-tailoring`, `/commerce-checkout`, and `/login`.
7. Test 3-role login and confirm `HttpOnly; Secure; SameSite=None; Partitioned` cookie persists across requests (requires `BT_SESSION_SECRET`).
8. Inspect Vercel Function runtime logs for `500` errors or missing asset `404`s.
