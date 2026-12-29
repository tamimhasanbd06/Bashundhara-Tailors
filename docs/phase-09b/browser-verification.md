# Phase 09B — Browser Verification Report

## Environment Limitations (Honest Disclosure)
- **Playwright / headless Chromium:** Not installed in this build container.
- **Physical mobile devices (iOS Safari / Android Chrome):** Not attached to this environment.
- **Live Vercel deployment logs / CLI:** Not available in this container.

Because no real browser engine was executed inside this container, **no fake screenshots, viewport measurements, or live device pass claims are recorded here.**

## What Was Verified Directly
1. **TypeScript Static Verification (`npm run lint` / `tsc --noEmit`):** Passed with `0` errors.
2. **Production Build (`compile_applet`):** Next.js `15.5.31` compiled cleanly with zero build errors.
3. **Full Server/API/Domain Test Suite (`npx tsx`):**
   - `phase09b.test.ts` — Passed all 8 assertion groups.
   - `vercelParity.test.ts` — Passed read-only Vercel simulation, `402` bypass block, simulated payment → order confirmation, and public leak checks.
   - `layoutShell.test.ts` — Passed all 6 shell tests including `PRIMARY_NAV_ITEMS` parity.
   - All remaining ERP, Auth/RBAC, Seed, Part 2–5, Phase 6, Phase 8, and Info Page tests passed.
4. **Data Integrity Scripts:** `npm run data:validate` and `npm run data:compare` passed (`Drift / missing entries: 0`).

## Recommended Manual QA Checklist (for real browser / mobile device)
- Open `/` at `375×812` and `390×844`: verify `56px` mobile header, 5-tab bottom bar spacing, Bengali conjunct legibility, and zero horizontal scroll.
- Navigate to `/readymade` → product detail → Add to Bag → `/commerce-checkout`: confirm the 5-tab global nav hides and only the single sticky bottom payment bar appears.
- Test all 4 payment groups (`SSLCOMMERZ`, `bKash`/`Nagad`/`Rocket`/`Upay`, `Direct Bank Transfer`, `Cash Payment`), simulate Failure → Retry → Success, confirm order, and print receipt.
- Open `/login`: verify `গ্রাহক`/`Customer` tab is selected by default, switch tabs while typing a password to verify password/error clear, and test login with real credentials.
- Toggle `BN` ↔ `EN`, refresh, and navigate between pages to confirm `bt_locale` + `localStorage` persistence with intact cart/drafts.
