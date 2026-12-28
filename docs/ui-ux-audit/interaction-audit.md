# Interaction Audit (Phase 08C)

Executed via headless Chromium CDP (`cdp-interactive.mjs`) against the isolated production server (`NEXT_BUILD_DIR=.next-prod` on `http://127.0.0.1:3062`).

| # | Test Case | Result | Evidence |
|---|-----------|--------|----------|
| 1 | Desktop `More` dropdown opens & Escape closes | **PASS** | `audit-interactive/screenshots/desktop-more-dropdown.png` |
| 2 | Language toggle BN → EN translates homepage hero | **PASS** | `Tailored to You, Styled Your Way` (`home-en-1440.png`) |
| 3 | Mobile drawer opens at `390×844` & Escape closes | **PASS** | `audit-interactive/screenshots/mobile-drawer-390.png` |
| 4 | Readymade Quick View modal opens | **PASS** | `audit-interactive/screenshots/readymade-quickview-1440.png` |
| 5 | Readymade Size Guide modal opens | **PASS** | `audit-interactive/screenshots/readymade-size-guide-1440.png` |
| 6 | Custom Tailoring advances Step 1 → Step 2 | **PASS** | `ধাপ ২ • কাপড় ও রঙ নির্বাচন করুন` (`custom-tailoring-step2-1440.png`) |
| 7 | Classic product detail `/products/classic-emerald-panjabi` renders | **PASS** | `textLen=2668` (`product-detail-classic-1440.png`) |
| 8 | All 28 Readymade dynamic routes return HTTP 200 | **PASS** | `28/28 OK` |
| 9 | Readymade commerce API returns all 28 products | **PASS** | `HTTP 200`, `products.length === 28` |
| 10 | Zero console errors across all interactive flows | **PASS** | `consoleErrors.length === 0` |

## Safety Compliance
- No real payments initiated, no real customer orders submitted, no external notifications sent, and no destructive data mutations performed.
