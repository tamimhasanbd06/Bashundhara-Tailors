# Offline Functionality & Safety

## What Works Offline
- Dedicated bilingual `/offline` fallback screen (`src/app/offline/page.tsx`) with retry check hitting `/api/health`.
- Previously cached public static assets, icons, public images, and public read-only catalog GET responses (`/api/commerce/readymade`, `/api/commerce/custom-tailoring`).
- Top-level offline status strip (`PwaStatusBar`) informing users immediately when offline and verifying server reachability via `/api/health` on reconnection.

## Strictly Blocked Offline
- Sign-in / authentication (`/login`, `/api/auth/*`)
- Order submission (`POST /api/commerce/orders`) — verified in Chromium CDP offline mode returning `BLOCKED_NETWORK_ERROR`
- Payment simulation/initiation (`/api/commerce/payments/*`)
- Measurement updates, ERP mutations, and staff dashboards
- Background Sync (`bt-refresh-public-catalog`) refreshes **public read-only catalogs only** — never mutations, orders, or payments.
