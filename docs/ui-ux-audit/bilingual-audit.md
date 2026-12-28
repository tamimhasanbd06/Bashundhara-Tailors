# Bilingual BN/EN Audit (Phase 08C)

## Verified Bilingual Coverage
- **Shell (`AnnouncementBar`, `SiteHeader`, `MobileMenu`, `SiteFooter`):** Switch cleanly between Bengali and English via `locale` / `toggleLocale` (`useApp`).
  - **Fix applied:** `SiteFooter.tsx` directory metadata labels (`Area:`, `Hotline:`, official Facebook page note) now switch properly in EN mode.
- **Homepage (`/`):** Hero title (`আপনার মাপে, আপনার পছন্দে` ↔ `Tailored to You, Styled Your Way`), workflow cards, categories, selected designs, fabrics, process steps, CTA band, and FAQ headers translate cleanly. Verified live in `audit-interactive/screenshots/home-en-1440.png`.
- **Commerce (`ReadymadeCatalogSection`, `ReadymadeDetailSection`, `CustomTailoringConfigurator`, `CustomMeasurementsStep`, `CommerceCheckoutSection`, `CommerceOrderTimelineCard`, `CustomerCommercePanel`, `AdminCommerceTab`):** Full BN/EN UI labels via `t(locale, bn, en)`.
- **Auth & Errors (`LoginPageSection`, `GlobalErrorView`, `LuxuryLogoLoader`):** Bilingual UI labels and status copy.
- **Automated dictionary test:** `part2Verification.test.ts` verified complete `I18N_DICT` BN/EN pairs.

## Remaining Hardcoded Bengali Pages (Documented Scope)
The following legacy catalog/info/dashboard pages currently render Bengali-first copy without reading `locale` from `useApp()` (no business data invented or altered; can be localized in a dedicated i18n content pass if desired):
- `/products`, `/products/[slug]`, `/fabrics`, `/pricing`
- `/about`, `/contact`, `/faq`, `/gallery`, `/privacy-policy`, `/terms`, `/return-policy`
- `/custom-order`, `/measure`, `/measurement-guide`, `/track-order`, `/cart`, `/checkout`, `/confirmation`
- `/account` (non-commerce tabs), `/employee`, `/admin` (non-commerce tabs), `/desk`
- Footer branch addresses (`BRAND_DIRECTORY.branches`) stay in authoritative verified Bengali text pending formal English verification.

## Typography & Bengali Rendering
- `Hind Siliguri` + `Noto Sans Bengali` + `Noto Serif Bengali` loaded via Google Fonts with `line-height: 1.65` body and `1.28` headings — zero Bengali glyph clipping observed across tested screenshots.
- All visible non-print text promoted to `>= 12px` (`text-xs` minimum).
