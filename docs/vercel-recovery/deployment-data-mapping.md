# Phase 09A — Deployment Data Mapping

## Repeatable Export Pipeline
- `npm run data:export` (`scripts/data-export.ts`)
  - Reads `server-data/<tableName>.json` first when present, otherwise reads typed seed builders in `src/server/commerceSeed.ts`.
  - Applies explicit per-table public field allowlists.
  - Rejects legacy excluded address strings and any auth fields (`password_hash`, `salt`).
  - Writes deterministic JSON files + SHA-256 `manifest.json` atomically to `database/deployment/`.
- `npm run data:validate` (`scripts/data-validate.ts`)
  - Verifies manifest hashes, non-empty counts, referential integrity across Readymade & Custom Tailoring, public image asset existence, and ensures zero private files leaked into `public/`.
- `npm run data:compare` (`scripts/data-compare.ts`)
  - Reports side-by-side counts across `server-data/`, `database/deployment/`, and `commerceSeed.ts` without modifying any files. Current drift: **0**.

## Runtime Loading Order
1. **Writable Local Mode (`local_json_fs`)**: Reads `server-data/<tableName>.json` with full `.wal.json` recovery, atomic temp writes, `withDbLock`, optimistic `_version` checks, and `CorruptedDataError` fail-closed reads.
2. **Read-Only / Vercel Mode (`ephemeral_memory_demo`)**: Detected via `VERCEL=1`, `VERCEL_ENV`, `BT_STORAGE_MODE=memory`, or catching `EROFS`/`EACCES`/`EPERM`. Reads from per-process memory overlay (if mutated during the warm instance lifetime) or deep-cloned static imports from `src/server/deploymentCatalog.ts` (`database/deployment/*.json`). Never writes to read-only `process.cwd()/server-data`.
