# Phase 11 — Security Rules & Honest Limitations

## Security Guarantees Implemented
- **No Sensitive Data Stored:** `assertNoSensitiveFields()` recursively rejects keys matching passwords, hashes, secrets, OTPs, PIN codes, card numbers, CVVs, session/auth tokens, and private keys before writes enter IndexedDB.
- **Strict `localStorage` Hygiene:** Zero direct `window.localStorage` / `localStorage.clear()` / `sessionStorage.clear()` calls exist anywhere in `src/lib/demo-db/` or `src/components/demo/`. Only `src/services/localStorageStore.ts` touches `localStorage`.
- **RBAC Preserved:** `DemoLiveOverviewPanel` and `DemoDataManagementPanel` render only inside `AdminDashboardSection` (gated by `isAdminRole(session.role)`). `EmployeeDemoQueuePanel` renders only inside `EmployeeDashboardSection` (gated by `isStaffRole(session.role)`). Server-side `401`/`403`/`402`/`409` checks are completely untouched.
- **Valid State Transitions:** Readymade orders cannot enter `cutting` or `stitching` stages.

## Honest Limitations (Clearly Disclosed)
- **Single-Browser Temporary Storage:** IndexedDB is scoped to a single browser profile and origin. It is NOT permanent, NOT encrypted against local device owners, and NOT shared across different devices or users.
- **Resettable Demo Data:** All temporary records expire after 24 hours or whenever browser site data is cleared.
- **Not Production Accounting:** Invoices and payments are explicitly marked `DEMO — NOT A REAL TRANSACTION`.
- **Unverified Environments:** Physical iOS/Android hardware devices and live external Vercel production deployments were not accessed in this workspace; verification used Node tests + headless Chromium (`1280x800` and `320–1920px` viewports).
