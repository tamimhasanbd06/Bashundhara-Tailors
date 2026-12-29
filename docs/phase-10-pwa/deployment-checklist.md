# Deployment Checklist (Vercel / Production)

- [x] `src/app/manifest.ts` serves `/manifest.webmanifest` (`200`, `application/manifest+json`)
- [x] `public/sw.js` serves `/sw.js` (`200`, `application/javascript`, `no-store`, `Service-Worker-Allowed: /`)
- [x] Headers mirrored in both `next.config.mjs` and `vercel.json`
- [x] 22 PNG icons + `apple-touch-icon.png` + `badge-96x96.png` + `icon.svg` committed in `public/`
- [x] `prebuild` runs `npm run data:validate` (18 deployment datasets verified)
- [x] Zero `next-pwa` / zero deprecated bundler plugins
- [x] `.env.example` documents empty VAPID variables (no secrets committed)
- [ ] **Manual Infra Step:** Set `BT_SESSION_SECRET` (and future VAPID keys if push is enabled) in Vercel project environment variables
- [ ] **Manual Verification:** Deploy isolated preview via connected Git repository and verify HTTPS install prompt + physical Android/iOS installation
- [ ] **Manual Verification:** Confirm live SW update flow across two sequential production deployments (`1.0.0` → `1.0.1`)
