# Phase 10 Progress Checklist (10A–10G)

- [x] **10A — Mobile Bottom Navigation Recovery:** `bottomNavPolicy.ts`, `MobileBottomNav.tsx`, CSS Grid `.bt-bottom-nav` (`repeat(5, minmax(0, 1fr))`), semantic `<Link>`, safe-area insets, `VisualViewport` keyboard guard, stale `.next/cache` fix verified in Chromium (`320/390/430/EN`).
- [x] **10B — Manifest, Icons & Install Flow:** `icon.svg` upgraded, 22 PNG icons + `apple-touch-icon.png` generated & HTTP-verified (`23/23`), `manifest.ts`, `layout.tsx` viewport/Apple meta, `InstallAppButton`, `PwaInstallBanner`, `IosInstallGuideModal`, `/install` page.
- [x] **10C — Service Worker & Offline Page:** `public/sw.js` with allowlist caching & strict private/auth/payment/RSC bypass, headers in `next.config.mjs` & `vercel.json`, `/offline` bilingual recovery page.
- [x] **10D — Updates, Network Status & App Settings:** `PwaProvider.tsx`, `PwaStatusBar.tsx` (offline, health-checked reconnect, non-checkout update prompt), `AppSettingsPanel.tsx` in `/account` (version, install status, language, notifications, check updates, confirm-clear `bt-pwa-*` cache).
- [x] **10E — Share, Badge, Shortcuts & Push Scaffolding:** `ShareButton.tsx` (`/readymade/[slug]` & `/install`), Badging API synced to cart count, 5 manifest shortcuts, safe public catalog Background Sync stub, VAPID placeholders in `.env.example`, `PushSubscriptionRepository` contract.
- [x] **10F — Responsive, Security & Automated Tests:** 21-viewport sweep (`0` overflows), `src/tests/phase10Pwa.test.ts` + full regression tests passing, `compile_applet` + `lint_applet` clean.
- [x] **10G — Evidence Reports:** All 16 reports created under `docs/phase-10-pwa/` with before/after screenshots.
- [ ] **Remaining External / Hardware Checks:** Physical Android/iOS device testing, live Vercel HTTPS preview deploy, two-build SW update deploy, durable DB + VAPID keys for live push delivery.
