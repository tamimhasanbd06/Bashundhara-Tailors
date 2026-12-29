# Phase 09A — Production Compatibility

## Filesystem Handling
- `src/server/jsonDb.ts` cleanly separates:
  - **Writable Local FS (`local_json_fs`)**: Preserves full `.wal.json` recovery, validated temp staging, atomic rename, `withDbLock`, `_version` checks, and `CorruptedDataError` fail-closed reads.
  - **Read-Only Serverless FS (`ephemeral_memory_demo`)**: Activated automatically when `VERCEL=1`, `VERCEL_ENV` is set, `BT_STORAGE_MODE=memory`, or when `mkdir`/`readFile`/`writeFile`/`rename` throws `EROFS`/`EACCES`/`EPERM`. Uses a per-process `Map<string, string>` overlay backed by static imports from `src/server/deploymentCatalog.ts`.
- `src/server/seedRepository.ts` guards `ensureNormalizedSeedFiles()` against read-only errors and never overwrites existing files.
- No `/tmp` persistence hacks are used.
- No private JSON files are placed in `public/`.

## Next.js Configuration
- `next.config.mjs`:
  - `output: 'standalone'` preserved for container compatibility.
  - `images: { unoptimized: true }`.
  - `outputFileTracingIncludes: { '/api/**': ['./database/deployment/**/*', './database/seed/**/*'] }`.
- Runtime: Explicit `export const runtime = 'nodejs'` on commerce and health routes; zero Edge runtime routes.

## Caching Policy
- Private/auth/mutation routes (`/api/commerce/orders`, `/api/commerce/orders/[id]/invoice`, `/api/commerce/admin`, `/api/commerce/measurements`, `/api/health`): `Cache-Control: private, no-store` (or `no-store` on health).
- Public catalog GET routes (`/api/commerce/readymade`, `/api/commerce/readymade/[slug]`, `/api/commerce/custom-tailoring`): `public, max-age=0, s-maxage=30, stale-while-revalidate=60` in read-only demo mode; `no-store` locally so live admin edits reflect immediately.
- Every repaired endpoint exposes `X-BT-Storage-Mode` (`local_json_fs` or `ephemeral_memory_demo`).

## Security Safeguards Preserved
- Server-side price computation on all quotes and orders; client-supplied totals are ignored.
- Strict `401`/`403` authentication and ownership checks preserved on `/api/commerce/orders/[id]/invoice`, `/api/commerce/orders`, `/api/commerce/measurements`, `/api/commerce/admin`, and `/api/erp/*`.
- Salted `scrypt` password hashing, rate limiting (`429`), and `HttpOnly; Secure; SameSite=None; Partitioned` cookies unchanged.
- All payments remain explicitly marked `is_payment_simulation: true`.
