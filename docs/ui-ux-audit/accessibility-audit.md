# Accessibility Audit — WCAG 2.2 AA Focus (Phase 08C)

> Note: Automated checks do not substitute for full manual assistive-technology testing (NVDA/VoiceOver/JAWS). Findings below reflect live Chromium DOM inspection and code-level verification.

## Checks Passed Across 32 Audited Routes
- **Semantic Headings:** Exactly 1 visible `<h1>` per audited page (`h1Count === 1` on 32/32 routes).
- **Skip Link:** `LayoutShell.tsx` provides keyboard skip-to-content link targeting `#bt-main-content`.
- **Focus Indicators:** Global `*:focus-visible` outline (`2.5px solid #b8924a`, `outline-offset: 3px`) preserved.
- **Unlabeled Icon-Only Buttons:** **0** unlabeled buttons detected across all 32 routes in `audit-prod-final`.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables excessive animation/transitions globally.
- **Keyboard & Dialogs:**
  - `MobileMenu.tsx`: focus trap, scroll lock, Escape closing, focus restoration to hamburger trigger.
  - `SiteHeader.tsx` `More` dropdown: outside-click & Escape closing, focus restoration, `role="menu"` / `role="menuitem"`.
  - `CustomSelect.tsx`: full ArrowUp/ArrowDown/Enter/Space/Escape combobox/listbox keyboard support.
  - `CustomDatePicker.tsx`: dialog role, Escape closing, focus restoration, disabled out-of-range dates.
  - `GlobalErrorView.tsx` & `LuxuryLogoLoader.tsx`: proper `role="status"`, `aria-live="polite"`, `aria-busy="true"`.
- **Contrast (WCAG 2.2 AA):** All real contrast failures resolved (0 invisible text, 0 low-contrast gold eyebrows, 0 low-contrast login divider, 0 low-contrast inactive step pills).

## Touch Target Fixes Applied
- `SiteFooter.tsx`: Mobile `"শর্ত"` link expanded to `min-w-[44px] min-h-[44px]`; branch hotline links expanded with `min-h-[36px] md:min-h-0` and spaced with `gap-x-1.5`.
- `CustomMeasurementsStep.tsx`: Profile Edit/Delete buttons expanded from `32×32px` to `40×40px`.
- `CustomerCommercePanel.tsx`: Profile Delete button expanded from `32×32px` to `40×40px`.

## Remaining Minor Accessibility Notes
- Inline card title buttons on `/readymade` and `/readymade/[slug]` and portal text links on `/login` remain inline-height (`~20–25px`); primary action buttons and full card images meet ≥44px touch targets.
- `axe-core` package is not installed in `package.json`; auditing was performed via custom headless Chromium CDP DOM evaluation instead (zero dependencies added).
