# Phase 09B — Mobile-First Responsive Audit

## Summary of Layout Upgrades
- **Mobile Header (`src/components/shell/SiteHeader.tsx`):**
  - Tightened mobile height to `min-h-[56px]` while retaining `lg:min-h-[var(--header-height)]` (`72px`) on desktop.
  - Kept left-side menu drawer button (`44×44px`), responsive logo (`86px`–`118px`), locale toggle (`44×44px`), and bag button (`44×44px`) properly spaced with `shrink-0` and zero collision.
- **5-Tab Mobile Bottom Navigation (`src/components/shell/MobileMenu.tsx`):**
  - Upgraded from 4 to 5 evenly spaced tabs (`grid-cols-5`, `min-h-[52px]` touch targets, `active:scale-95` feedback, top champagne-gold active indicator bar):
    1. হোম / Home (`/`)
    2. রেডিমেড / Readymade (`/readymade`)
    3. পোশাক বানান / Tailoring (`/custom-tailoring`, also active on `/custom-order`)
    4. ব্যাগ / Bag (`/cart`, with live numeric badge or `!` error indicator)
    5. অ্যাকাউন্ট / Account (role-aware navigation, active on `/account`, `/admin`, `/employee`, `/desk`, `/login`)
  - Uses `bt-safe-bottom` (`padding-bottom: env(safe-area-inset-bottom, 0px)`).
- **Transactional Checkout Isolation (`src/components/LayoutShell.tsx`):**
  - Detects `/commerce-checkout` and `/checkout` routes via `isTransactionalRoute`.
  - Passes `hideBottomNav={isTransactionalRoute}` to `MobileMenu` and removes `.bt-pb-bottom-nav` so the mobile checkout screen shows **only one** sticky bottom payment action bar.
  - Toast offset shifts from `bottom-20` to `bottom-24` on transactional routes so toasts never collide with the sticky CTA bar.
- **Luxury Checkout Layout (`src/components/commerce/CommerceCheckoutSection.tsx`):**
  - Desktop (`lg+`): 12-column grid (7 cols customer/delivery/payment, 5 cols sticky verified summary + confirm button).
  - Mobile (`<lg`): Single-column stacked layout with a single sticky bottom summary/action bar displaying authoritative total and confirm/submit CTA.
- **Typography & Overflow Safety (`src/index.css`):**
  - `html[lang="bn"]` headings enforce `letter-spacing: 0` and `line-height: 1.32` to prevent Bengali conjunct clipping.
  - Root shell uses `overflow-x-clip` to prevent unintended horizontal scrolling while preserving `position: sticky`.

## Verification Notes
Static Tailwind breakpoint inspection, `tsc --noEmit`, and production Next.js compilation passed. Physical iOS/Android notch and keyboard-open verification requires a real device or Playwright browser harness (see `browser-verification.md`).
