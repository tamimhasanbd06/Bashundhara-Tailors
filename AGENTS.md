# AGENTS.md — Bashundhara Fabrics & Tailors Handover Guide

## Project Identity
- **Brand:** বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স (`Bashundhara Fabrics & Tailors`)
- **Verified Area:** মাদানী নগর, নারায়ণগঞ্জ সিটি কর্পোরেশনের ৩ নম্বর ওয়ার্ড, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ
- **Pending Verification:** বর্তমান মালিকানা (`মো. জসিম উদ্দিন` — ২০২১ সূত্র), পূর্ণ দোকান নম্বর, শাখা সংখ্যা ও Facebook ID (`61571978537828`)
- **Permanent Exclusions:** Zero `L05` (home measurement service) and zero `"পাইনাদী ডরিক মাদানী টাওয়ার"`.

## Architecture Rules
- **Stack:** Next.js `15.5.31` (App Router), React `19.0.1`, TypeScript `5.9.3`, Tailwind CSS `4.3.5`.
- **Approved Hero Banner:** Preserve `public/assets/aistudio/image_2e2ac560.png` (`21:9` sand-ivory) inside `max-w-[var(--container-max-width)]` (`1400px`).
- **UI Controls:** Never introduce native `<select>` or `<input type="date">`; use `CustomSelect` and `CustomDatePicker`.
- **Browser Storage:** Restrict `localStorage` access strictly to `src/services/localStorageStore.ts` (UI preferences/drafts only — never auth tokens or secrets).
- **Server JSON Engine:** Use `src/server/jsonDb.ts` (`withDbLock`, validated temp staging + atomic rename, `.wal.json` recovery, `CorruptedDataError` fail-closed reads, optimistic `_version` checks, persistent idempotency keys). Never overwrite corrupted runtime JSON files with seed data.
- **Seed Blueprint:** 42 normalized table JSON files live in `database/seed/` (`login.json` contains synthetic placeholder hashes only). Real authentication reads private `server-data/login.json`.
- **Auth & RBAC:** `HttpOnly; Secure; SameSite=None; Partitioned` cookie sessions, server-side `jti` revocation on logout, login rate limiting (`429`), strict `401`/`403` enforcement (`Employee` cannot create employees; `Customer` cannot view another customer's records).
- **Pricing & Own Fabric:** Always compute order prices server-side in `POST /api/erp/orders`; when `customer_supplied_fabric: true`, force `fabric_cost_bdt = 0`, leave shop stock untouched, and persist custody in `server-data/customer_fabrics.json`.

## Verification Commands
- Typecheck: `npm run lint` (`tsc --noEmit`)
- Unit & E2E tests: `find src -name '*.test.ts' -o -name '*.test.tsx' | sort | xargs -I{} npx tsx "{}"`
- Production build: `NODE_ENV=production npx next build`
