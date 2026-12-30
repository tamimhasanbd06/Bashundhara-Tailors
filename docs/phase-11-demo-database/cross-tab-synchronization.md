# Phase 11 — Cross-Tab Synchronization

- **Primary Channel:** `BroadcastChannel('bt-demo-db-sync-v1')` publishes typed `DemoDomainEvent` envelopes (`type`, `cycleId`, `entityId`, `timestamp`, `originTabId`, `nonce`).
- **Fallback Channel:** When `BroadcastChannel` is unavailable, `synchronization.ts` writes a lightweight nonce ping to `STORAGE_KEYS.demoSyncPing` via `src/services/localStorageStore.ts`, triggering `storage` events in sibling tabs.
- **Loop Prevention:** Events whose `originTabId` matches the local tab or whose `nonce` has already been seen are ignored immediately.
- **Live Browser Evidence:** Verified in real Chromium across 2 simultaneous tabs: creating `"লাইভ টেস্ট পাঞ্জাবি"` in Tab 1 (Admin Overview) updated Tab 2 (`/readymade`) automatically without page reload (`সকল (29)` / `পাঞ্জাবি (5)`), and triggering manual reset in Tab 1 cleared it from Tab 2 automatically.
