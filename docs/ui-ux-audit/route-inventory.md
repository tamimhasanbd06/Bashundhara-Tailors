# Route Inventory & Verification Matrix — Bashundhara Fabrics & Tailors (Phase 08C)

Baseline Git Branch: `main` | Baseline Commit: `2b5127f`
Total `src/app/**/page.tsx` routes discovered: **32** (30 static + 2 dynamic templates)
Total dynamic records verified: **28/28** Readymade slugs (`HTTP 200`), plus `/products/classic-emerald-panjabi` (`textLen=2668`).

| # | Route | Auth | Role | BN/EN | Viewports Tested | Console / Net Errors | Overflow | Final Status |
|---|-------|------|------|-------|------------------|----------------------|----------|--------------|
| 1 | `/` | No | Public | BN, EN | **24/24** (320–2560) | 0 / 0 | None | **PASS** (V-01, V-07, V-08, V-12 fixed) |
| 2 | `/readymade` | No | Public | BN, EN | **24/24** | 0 / 0 | None | **PASS** (V-02, V-12, V-13 fixed) |
| 3 | `/readymade/[slug]` | No | Public | BN, EN | 390, 1440 (+28/28 HTTP 200) | 0 / 0 | None | **PASS** (V-03, V-12 fixed) |
| 4 | `/products` | No | Public | BN* | **24/24** | 0 / 0 | None | **PASS** |
| 5 | `/products/[slug]` | No | Public | BN* | 1440 (`classic-emerald-panjabi`) | 0 / 0 | None | **PASS** |
| 6 | `/fabrics` | No | Public | BN* | **24/24** | 0 / 0 | None | **PASS** |
| 7 | `/custom-tailoring` | No | Public | BN, EN | **24/24** | 0 / 0 | None | **PASS** (V-04, V-08, V-09, V-12, V-15 fixed) |
| 8 | `/custom-order` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** |
| 9 | `/measure` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** |
| 10 | `/measurement-guide` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** |
| 11 | `/gallery` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** (V-12 fixed) |
| 12 | `/pricing` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** |
| 13 | `/about` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** |
| 14 | `/contact` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** |
| 15 | `/faq` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** (V-12 fixed) |
| 16 | `/track-order` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** |
| 17 | `/privacy-policy` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** |
| 18 | `/terms` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** |
| 19 | `/return-policy` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** |
| 20 | `/cart` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** |
| 21 | `/checkout` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** |
| 22 | `/commerce-checkout` | No | Public | BN, EN | **24/24** | 0 / 0 | None | **PASS** (V-05, V-12 fixed) |
| 23 | `/confirmation` | No | Public | BN* | 390, 1440 | 0 / 0 | None | **PASS** |
| 24 | `/login` | No | Public | BN, EN | **24/24** | 0 / 0 | None | **PASS** (V-06, V-10 fixed) |
| 25 | `/login/customer` | No | Public | BN, EN | 390, 1440 | 0 / 0 | None | **PASS** (V-06, V-10 fixed) |
| 26 | `/login/employee` | No | Public | BN, EN | 390, 1440 | 0 / 0 | None | **PASS** (V-06, V-10 fixed) |
| 27 | `/login/admin` | No | Public | BN, EN | 390, 1440 | 0 / 0 | None | **PASS** (V-06, V-10 fixed) |
| 28 | `/account` | Yes | Customer | BN, EN (commerce) | 390, 1440 (guard view) | 0 / 0 | None | **Guard PASS** (auth-gated views covered by unit/E2E tests) |
| 29 | `/employee` | Yes | Employee | BN* | 390, 1440 (guard view) | 0 / 0 | None | **Guard PASS** (auth-gated views covered by unit/E2E tests) |
| 30 | `/admin` | Yes | Owner/Mgr | BN, EN (commerce) | 390, 1440 (guard view) | 0 / 0 | None | **Guard PASS** (V-05 fixed; auth-gated views covered by unit/E2E tests) |
| 31 | `/desk` | Yes | Staff/Admin | BN* | 390, 1440 (guard view) | 0 / 0 | None | **Guard PASS** (auth-gated views covered by unit/E2E tests) |
| 32 | `/forbidden` | No | Public | BN, EN | 390, 1440 | 0 / 0 | None | **PASS** |
| 33 | `/non-existent-route-qa` | No | Public | BN, EN | 390, 1440 | 0 / 0 | None | **PASS** (`not-found.tsx`) |

`*` Shell (`AnnouncementBar`, `SiteHeader`, `MobileMenu`, `SiteFooter`) switches BN↔EN globally; inner legacy catalog/info body text remains Bengali-first (documented in `bilingual-audit.md`).
