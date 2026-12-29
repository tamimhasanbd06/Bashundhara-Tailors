# Mobile Bottom Navigation Root-Cause Report (Phase 10A)

## Symptoms Observed (Before Fix)
- Baseline Chromium audit (`docs/phase-10-pwa/screenshots/before/home-320.png`, `home-390.png`, `home-430.png`) showed:
  - Legacy bar lived inline inside `src/components/shell/MobileMenu.tsx`.
  - Rendered as `<nav>` with `display: flex`, `height: 59`, containing 5 `<button>` elements (`hasLinks: 0`, `hasButtons: 5`).
  - Lacked semantic `<Link href>` navigation, safe-area left/right insets, virtual keyboard hide handling, and centralized visibility policy.
- During Phase 10 verification, a **second production build root cause** was discovered:
  - Stale `.next/cache` caused `.next/static/css/2c5f66c617a7ff53.css` to omit `--bt-bottom-nav-height`, `.bt-bottom-nav`, and `.bt-sticky-above-nav`, collapsing `<nav>` to `display: block; position: static; height: 294px`.
  - Dual responsive spans (`min-[400px]:hidden` / `hidden min-[400px]:block`) also exposed duplicate concatenated labels (`হোমহোম`) when CSS was stale.

## Root-Cause Fixes Implemented
1. Created `src/components/shell/bottomNavPolicy.ts` as the single source of truth for visibility (`standard`, `custom_steps`, `hidden`), active tab resolution, role-aware account link, and badge formatting (`99+` / `৯৯+`).
2. Created `src/components/shell/MobileBottomNav.tsx` with:
   - Semantic `<Link href>` for all 5 tabs (`aria-current="page"`).
   - Single text node per tab switching `কাস্টম` (`<400px`) / `পোশাক বানান` (`>=400px`) via `matchMedia`.
   - `VisualViewport` virtual-keyboard hide guard and `data-bt-fullscreen` observer.
3. Added `.bt-bottom-nav`, `.bt-bottom-nav-item`, `.bt-sticky-above-nav`, and `--bt-bottom-nav-height: 64px` in `src/index.css` using CSS Grid `repeat(5, minmax(0, 1fr))` with full safe-area insets.
4. Cleared `.next/cache` and rebuilt cleanly; verified `07325a46ad4a448e.css` contains `.bt-bottom-nav`, `--bt-bottom-nav-height`, and `.bt-sticky-above-nav`.
5. Removed legacy bottom nav from `MobileMenu.tsx` and aligned sticky bars in `ReadymadeDetailSection.tsx` and `CustomTailoringConfigurator.tsx`.
