# Service Worker Strategy (`public/sw.js`)

- **Version:** `BT_SW_VERSION = '1.0.0'`
- **Registration policy:** Production builds only by default (`NODE_ENV === 'production'`, or opt-in `NEXT_PUBLIC_ENABLE_DEV_SW=true`) over HTTPS or `localhost`/`127.0.0.1`.
- **HTTP Headers (`next.config.mjs` & `vercel.json`):**
  - `Content-Type: application/javascript; charset=utf-8`
  - `Cache-Control: no-store, no-cache, must-revalidate, max-age=0`
  - `Service-Worker-Allowed: /`
- **Lifecycle:**
  - `install`: Pre-caches `/offline`, `/manifest.webmanifest`, `/icon.svg`, `icon-192x192.png`, `icon-512x512.png`, `badge-96x96.png`, `apple-touch-icon.png`. Does **not** force `skipWaiting()` automatically.
  - `activate`: Deletes older `bt-pwa-*` caches and calls `clients.claim()`.
  - `update`: Detected in `PwaProvider.tsx`; surfaces user-approved **Update Now** button (hidden on `/checkout` & `/commerce-checkout`). Clicking sends `SKIP_WAITING` and reloads once on `controllerchange`.
- **Live Verification (`http://127.0.0.1:3011`):**
  - `activeState: "activated"`, `controlled: true`, caches created: `bt-pwa-shell-1.0.0`, `bt-pwa-assets-1.0.0`.
- **Limitation:** Two-build live SW update transition (`1.0.0` → `1.0.1`) was verified by code/lifecycle review rather than running two sequential production deployments.
