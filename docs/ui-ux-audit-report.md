# UI/UX Audit & Fix Report — Bashundhara Fabrics & Tailors

**Date:** 2026-12-27  
**Baseline:** Parts 1/5 – 5/5 (`65/65` routes build passing, `22/22` unit/E2E suites passing)  
**Note on Verification Method:** Static code audit, TypeScript check, full automated test suites, production build, and live `/api/health` check were executed. Automated headless browser screenshots (`320px–2560px` / `200%` zoom) are **Not Run** because Playwright/Chromium is unavailable in this environment.

## Checklist Status Summary

### 1) Layout & Overflow
| Item | Status | Details |
| --- | --- | --- |
| `1400px` container box alignment (`SiteHeader`, `SiteFooter`, `AnnouncementBar`, auth header) | **Fixed** | Unified gutters from `px-4 md:px-6` to `max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10` matching `--gutter` scale |
| Page-level horizontal overflow (`overflow-x-clip`) | **OK** | Enforced on `LayoutShell`, `SiteFooter`, and `AnnouncementBar`; removed `overflow-x-clip` from `<header>` so desktop dropdown menu is never clipped |
| Header height token & sticky stacking | **Fixed** | Added `--header-height: 72px` and bumped `SiteHeader` to `z-40` (drawer remains `z-50`) |
| Footer column collapse & narrow wrapping | **Fixed** | Responsive `grid-cols-1 sm:grid-cols-2 md:grid-cols-4` with `min-w-0` and clean border wraps |
| Mobile `AnnouncementBar` floating divider on wrap | **Fixed** | Changed `border-l pl-3` to `sm:border-l sm:pl-3` |

### 2) Navigation & Routing
| Item | Status | Details |
| --- | --- | --- |
| Desktop vs Mobile route parity | **Fixed** | Added overflow-safe desktop **`আরও / More`** dropdown and mirrored `/measurement-guide`, `/track-order`, `/faq`, `/about`, `/login`, `/login/admin`, `/login/employee`, `/login/customer` (plus active role dashboards) across both menus |
| Auth shell check for dedicated login routes | **Fixed** | Updated `LayoutShell` `isAuthPage` check from `=== '/login'` to also match `/login/*` |
| Active link state (`aria-current="page"`) | **Fixed** | Synced active highlighting on primary nav, `More` dropdown trigger/items, mobile drawer, and bottom quick bar (including `/admin` and `/employee`) |
| Keyboard `Esc` close & outside-click close | **Fixed** | Implemented on desktop `More` dropdown (restoring focus to trigger) and preserved on `MobileMenu` drawer (focus trap + body scroll lock) |

### 3) Typography & i18n
| Item | Status | Details |
| --- | --- | --- |
| Bilingual `বাংলা / EN` toggle & state preservation | **OK** | Persisted via `src/services/localStorageStore.ts` without resetting cart/drafts |
| English tagline & ARIA label parity | **Fixed** | Localized `SiteFooter` tagline fallback and `MobileMenu` dialog/close/quick-nav ARIA labels |
| Currency (`BDT`) & timezone (`Asia/Dhaka`) consistency | **OK** | Verified in `src/services/i18n.ts` and tests |
| `200%` browser zoom visual verification | **Not Run** | No headless browser available in container |

### 4) Forms & Controls
| Item | Status | Details |
| --- | --- | --- |
| Zero native `<select>` / `<input type="date">` | **OK** | Verified via grep (`CustomSelect` & `CustomDatePicker` used everywhere) |
| Outside-click & `Escape` close on `Custom*` dropdowns | **OK** | Confirmed event listeners in both `CustomSelect.tsx` and `CustomDatePicker.tsx` |
| Show/Hide password toggle & `44×44px` touch targets | **OK** | Preserved across login & shell controls |

### 5) Tables, Modals & Drawers
| Item | Status | Details |
| --- | --- | --- |
| Mobile drawer height clamp & background scroll leak | **Fixed** | Added `max-h-[100dvh] h-full` + `overscroll-contain` + `max-h-[calc(100dvh-var(--header-height))]` on scrollable drawer `<nav>` |
| Desktop dropdown viewport containment | **Fixed** | Constrained `More` menu with `max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-var(--header-height)-16px)] overflow-y-auto overscroll-contain z-50` |
| Compact narrow-screen (`320px–390px`) logo & bag button | **Fixed** | Added fluid responsive logo (`w-[88px] sm:w-[114px] md:w-[126px] lg:w-[130px]`) and compact bag counter on `<640px` |

### 6) Media & Visual Polish
| Item | Status | Details |
| --- | --- | --- |
| Broken images across seed dataset | **OK** | `0` broken local assets across 42 seed tables (`docs/asset-cleanup-report.md`) |
| Approved `1400px` `21:9` sand-ivory hero banner | **OK** | Unchanged and preserved |
| Visual contrast/shadow screenshot inspection | **Not Run** | No headless browser available in container |

### 7) Accessibility & Runtime Errors
| Item | Status | Details |
| --- | --- | --- |
| `aria-expanded`, `aria-controls`, `aria-haspopup="menu"` | **Fixed** | Added across desktop `More` dropdown and verified on mobile menu button |
| Safe error boundaries (`error.tsx`, `global-error.tsx`, `not-found.tsx`) | **OK** | Safe Reference ID with zero leaked stack traces |
| Permanent exclusions (`L05` & forbidden address) | **OK** | Zero violations verified |
