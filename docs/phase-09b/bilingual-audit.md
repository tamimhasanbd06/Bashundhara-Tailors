# Phase 09B — Bilingual Experience Audit

## Default Locale & Persistence
- First-visit default is strictly Bengali (`'bn'`), rendered server-side via `<html lang="bn" suppressHydrationWarning>` in `src/app/layout.tsx`.
- Client preference persists in both `localStorage` (strictly via `src/services/localStorageStore.ts` under `STORAGE_KEYS.uiPrefs`) and a first-party `bt_locale` cookie (`Path=/; Max-Age=31536000; SameSite=Lax`).
- `document.documentElement.lang` updates immediately on mount and every toggle.
- Switching between `'bn'` and `'en'` **never clears or resets** cart contents, custom tailoring drafts, checkout inputs, selected payment method, or authenticated session.

## Backend Error Localization
- Exported `localizeApiError(rawError, locale)` in `src/services/i18n.ts` to translate backend auth, rate-limit, payment gate, stock, fabric, validation, storage integrity, and live-gateway errors into clean Bengali or English copy without exposing stack traces or internal filenames.
- Wired into both `LoginPageSection.tsx` and `CommerceCheckoutSection.tsx`.

## Formatting & Script Safety
- Money values use `formatMoneyLocale()` (`৳` with Bengali numerals in `'bn'`, Western numerals in `'en'`).
- Dates use `formatDhakaDateLocale()` locked to `Asia/Dhaka`.
- `html[lang="bn"]` heading rules in `src/index.css` eliminate negative letter-spacing and give comfortable `1.32` line-height so Bengali matras and conjuncts never clip.
