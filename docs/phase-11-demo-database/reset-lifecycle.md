# Phase 11 — 24-Hour Automatic Reset Lifecycle

- **Absolute Expiration Timestamp:** Every demo cycle stores `expires_at_ms = initialized_at_ms + 86_400_000` (configurable via `NEXT_PUBLIC_DEMO_RESET_HOURS`, default `24`).
- **No Sliding Extension:** Refreshing pages, navigating routes, placing demo orders, or restarting the browser NEVER extends `expires_at_ms`.
- **Checks Triggered On:** App mount (`DemoDbProvider`), route changes, window `focus`, `visibilitychange` (`visible`), and a lightweight 60-second interval.
- **Cross-Tab Lock:** `withCrossTabResetLock()` uses `navigator.locks.request('bt-demo-db-reset-lock', { mode: 'exclusive' })` so multiple open tabs never race to execute duplicate resets. If a sibling tab just finished resetting, subsequent callers reuse the fresh cycle.
- **Selective Clearing:** Only the **22 Category B stores** (`RESETTABLE_STORES`) are cleared. `localStorage.clear()` and `sessionStorage.clear()` are NEVER called. Category A original deployment files and Category C preferences (language, PWA state, service worker, real auth cookies) remain untouched.
- **Admin Manual Reset:** Available in `Admin Dashboard → রিপোর্ট ও সেটিংস → ডেমো ডাটা ব্যবস্থাপনা` with two-step confirmation (`এখনই ডেমো ডাটা রিসেট করুন` → `নিশ্চিত রিসেট`).
