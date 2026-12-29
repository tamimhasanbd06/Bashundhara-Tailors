# Phase 09C — Bilingual Translation Audit (`bn` / `en`)

## Honest Coverage Summary
- **Storefront / Commerce / Shell / Auth:** Uses `I18N_DICT` (173 balanced `bn`/`en` keys) plus `t(locale, bn, en)` helpers (`369+` calls across shell, home, `/readymade`, `/readymade/[slug]`, `/custom-tailoring`, `/commerce-checkout`, `PaymentSelectorPanel`, and `/login`).
- **Locale persistence verified in Chromium:** Switching BN → EN updates `document.documentElement.lang`, `localStorage` (`bt.ui.prefs.v1`), and `bt_locale` cookie, persisting across full page reload.
- **Phase 09C improvements made:**
  - `src/services/i18n.ts`: Shortened `mobileNav.tailoring` Bengali label (`পোশাক বানান` → `কাস্টম`) for zero ellipsis at `320px`.
  - `src/components/shell/SiteFooter.tsx`: Translated brand directory area label, ownership note, tailoring scope, and alteration policy note faithfully from `src/data/brandDirectory.ts`. (Verified Bengali branch street addresses remain untranslated intentionally to preserve exact official addresses.)

## Remaining Untranslated Legacy Components (35 files with Bengali-only copy, 0 `t()` calls)
Highest-volume legacy components not rewritten in this verification phase:
1. `DeskPageSection.tsx` (~349 strings)
2. `AccountPageSection.tsx` (~274 strings)
3. `GalleryPageSection.tsx` (~240 strings)
4. `CustomOrderPageSection.tsx` (~207 strings)
5. `AdminDashboardSection.tsx` (~204 strings)
6. `ProductDetailPageSection.tsx` (~204 strings)
7. `InventoryFormsPanel.tsx` (~187 strings)
8. `MeasurePageSection.tsx` (~177 strings)
9. `CheckoutPageSection.tsx` (~166 strings)
10. `FabricsPageSection.tsx` (~162 strings)
11. `CartPageSection.tsx` (~139 strings)
12. `PricingPageSection.tsx` (~134 strings)
13. `ProductsPageSection.tsx` (~134 strings)
14. `TrackOrderPageSection.tsx` (~109 strings)
15. `AboutPageSection.tsx` (~76 strings)
16. `ContactPageSection.tsx` (~61 strings)
17. `FaqPageSection.tsx` (~61 strings)
18. Plus 18 smaller legacy ERP/info/modal components.

**Recommendation:** Prioritize `CartPageSection.tsx`, `TrackOrderPageSection.tsx`, `AboutPageSection.tsx`, `ContactPageSection.tsx`, and `FaqPageSection.tsx` next if full customer-facing English parity is needed.
