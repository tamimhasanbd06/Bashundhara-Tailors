# Bashundhara Fabrics & Tailors — Database Directory Layout

This directory defines the canonical layout for future database migration while remaining fully aligned with the active runtime engine (`src/server/jsonDb.ts` → `server-data/`).

## Subdirectories
- `database/schemas/` — JSON Schema definitions for relational validation (`tables.schema.json`).
- `database/seed/` — Documentation & seed contract (deterministic seed generator lives in `src/server/seedData.ts`; zero credentials are stored in seed files).
- `database/runtime/` — Reserved runtime mount path (ignored in `.gitignore`; active server writes live inside git-ignored `server-data/`).

## Safety & Integrity Guarantees
1. **Single-writer lock queue:** `withDbLock()` serializes concurrent mutations.
2. **Validated temp-file staging:** Every write round-trip validates serialized JSON before atomic `fs.rename`.
3. **Fail-closed corruption handling:** `CorruptedDataError` is thrown on invalid JSON; existing runtime files are **never** silently overwritten with seed data.
4. **Optimistic record versioning:** `assertRecordVersion()` / `bumpRecordVersion()` protect against stale overwrites.
5. **WAL crash recovery:** `writeAtomicMulti()` stages all multi-file snapshots inside `.wal.json` before replacing targets and replays unfinished journals on startup.
6. **Persistent idempotency:** `idempotency.json` prevents duplicate order, purchase, payment, expense, and transfer postings.
