# Push Notification Setup (Architecture Ready — Infrastructure Pending)

## Current State
- **Implemented:**
  - `public/sw.js` handles `push` payloads safely (length caps, fallback icon/badge) and `notificationclick` restricted strictly to same-origin paths.
  - `src/services/pwaManager.ts` defines `PushSubscriptionRepository`, `isVapidConfigured()`, permission state helper, and explicit-action local preview notification helper.
  - `src/components/pwa/AppSettingsPanel.tsx` exposes category toggles (`orderUpdates`, `fittingReminders`, `promotions`) stored in `localStorageStore.ts`, permission button (never auto-prompted on load), and local preview test button.
  - `.env.example` documents empty placeholders: `NEXT_PUBLIC_VAPID_PUBLIC_KEY=`, `VAPID_PRIVATE_KEY=`, `VAPID_SUBJECT=`.
- **Not Active (No Real Keys / No External DB):**
  - No VAPID key pair has been generated or committed.
  - No durable subscription storage exists yet (`localDemoPushRepository` is explicitly marked demo-only).
  - No real background push notifications are sent to customers.
