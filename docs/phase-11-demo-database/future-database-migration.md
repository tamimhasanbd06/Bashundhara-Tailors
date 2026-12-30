# Phase 11 — Future Production Database Migration Path

`src/lib/demo-db/types.ts` defines the repository adapter contract (`DemoRepositoryAdapter`):
- `get(storeName, id)`
- `getAll(storeName)`
- `put(storeName, record)`
- `delete(storeName, id)`
- `clearStores(storeNames)`
- `runAtomicWrites(batches)`
- `estimateUsageBytes()`

To migrate from browser-local IndexedDB to a production backend (e.g., PostgreSQL / Drizzle / Supabase / Firestore) in a future phase:
1. Implement a server-API or ORM-backed `DemoRepositoryAdapter` (preserving the same 22 logical entities mapped in `relationship-map.md`).
2. Keep `calculations.ts` and `validation.ts` unchanged as pure shared business logic modules.
3. Replace client-side `DEMO` payment calls with verified server-side gateway webhooks (`sslcommerz` / MFS production credentials).
4. Replace `BroadcastChannel` with server push / WebSocket / SSE invalidation events.
5. Set `NEXT_PUBLIC_APP_MODE=production` to bypass the 24-hour auto-reset lifecycle.
