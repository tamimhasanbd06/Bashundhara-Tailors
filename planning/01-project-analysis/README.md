# 01 — Project Analysis (Part 1/5)

## Current Architecture Snapshot
- **Stack:** Next.js 15.5.31 (App Router) + React 19.0.1 + Tailwind CSS v4.3.5 + TypeScript 5.9.3
- **Public Assets:** 470 files under `public/` (24 unique seed image URLs verified present on disk, 0 missing).
- **Approved Banner Status:** Found and active at `public/assets/aistudio/image_2e2ac560.png` (`21:9` sand-ivory layout in `src/views/HomePage.tsx`). No missing banner reference.
- **State & Storage Hygiene:**
  - Server-side truth resides in `server-data/*.json` via `src/server/jsonDb.ts` (WAL + mutex + idempotency + revocation).
  - Browser `localStorage` is isolated inside `src/services/localStorageStore.ts`.
  - Auth cookies are `HttpOnly`; no JS-readable token copy is returned from `/api/auth/login`.

## Key Strengths Verified
- `npx tsc --noEmit` passes with 0 errors.
- 18/18 unit & integration test suites pass (including `serverErp.test.ts`).
- 62/62 Next.js routes build cleanly under `NODE_ENV=production npx next build`.
- Negative RBAC, concurrent duplicate payment protection, logout session revocation, and WAL crash recovery verified.

## Known Gaps / Backlog for Parts 2–5
1. `.git` metadata is not present in this container snapshot — push requires the AI Studio GitHub action.
2. Playwright / Chromium is absent in this container — visual screenshots and click-based browser E2E remain **Not Run**.
3. Dedicated API routes for Refund, Cancellation, and Purchase Return are queued for Part 4/5.
4. Legacy `src/services/erpStore.ts` still retains `bt.erp.v1` helper code; remove/deprecate once all legacy tests migrate to server APIs.
