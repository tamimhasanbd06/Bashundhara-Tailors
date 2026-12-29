# PWA Architecture (Phase 10)

## Approach
- Native Next.js App Router Web App Manifest (`src/app/manifest.ts` → `/manifest.webmanifest`).
- Single hand-crafted Service Worker (`public/sw.js`) — **zero** deprecated `next-pwa` dependency.
- Full vector-to-PNG icon suite (`src/app/icon.svg` → 22 PNG files under `public/icons/` + `public/apple-touch-icon.png`).
- Clean client orchestration via `src/services/pwaManager.ts` and `src/components/pwa/PwaProvider.tsx`.

## Components & Routes
- `src/app/manifest.ts`: App metadata, display modes, theme/background colors, 15 icon entries (`any`, `maskable`, `monochrome`), and 5 shortcuts.
- `src/app/layout.tsx`: `viewportFit: 'cover'`, `themeColor: '#0f3d2e'`, `appleWebApp`, PNG favicons & Apple Touch Icon.
- `public/sw.js`: Strict allowlist caching, `/offline` fallback, `SKIP_WAITING` update activation, `CLEAR_PUBLIC_CACHES`, `push` / same-origin `notificationclick`, safe public catalog `sync`.
- `src/app/install/page.tsx` + `InstallPageSection.tsx`: Guided installation for Android, iOS Safari, and Desktop.
- `src/app/offline/page.tsx` + `OfflinePageSection.tsx`: Bilingual offline recovery page.
- `src/components/pwa/PwaStatusBar.tsx`: Offline banner, server-verified reconnection banner, and update prompt (suppressed on `/checkout` & `/commerce-checkout`).
- `src/components/pwa/PwaInstallPrompt.tsx`: Reusable `InstallAppButton`, dismissible `PwaInstallBanner` (7-day cooldown via `localStorageStore.ts`), and `IosInstallGuideModal`.
- `src/components/pwa/AppSettingsPanel.tsx`: Mounted in `/account` — version, install status, connection state, language toggle, notification preferences, check updates, confirm-clear public caches, privacy note.
- `src/components/pwa/ShareButton.tsx`: Web Share API with Clipboard Copy fallback on `/install` and `/readymade/[slug]`.
