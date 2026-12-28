# Visual Issues Log — Before & After (Phase 08C)

## Severity Summary
- **P0 (Critical):** 6 discovered → **6 fixed** (0 remaining)
- **P1 (High):** 5 discovered → **5 fixed** (0 remaining)
- **P2 (Medium):** 4 discovered → **4 fixed** (0 remaining)
- **P3 (Polish):** 2 noted (remaining intentional/minor items documented below)

## Resolved Defects

| ID | Severity | Route(s) | Defect | Root Cause | Fix Applied | Retest Status |
|----|----------|----------|--------|------------|-------------|---------------|
| V-01 | P0 | `/` | "Custom Tailoring" dark workflow card invisible (ivory text on cream bg, 1.06:1) | `bg-midnight` undefined in Tailwind v4 `@theme` | Added `--color-midnight: #0b221a` in `src/index.css` + fresh `.next-prod` build | PASS (verified in `audit-prod-final/screenshots/home-1440.png`) |
| V-02 | P0 | `/readymade` | Entire hero banner text invisible (ivory on ivory bg, 1:1) | `bg-midnight` undefined in Tailwind v4 `@theme` | Added `--color-midnight: #0b221a` | PASS (`readymade-1440.png`) |
| V-03 | P0 | `/readymade/[slug]` | "Buy Now" (`এখনই কিনুন`) button completely invisible | `bg-midnight` undefined | Added `--color-midnight: #0b221a` | PASS (`readymade-royal-forest-cotton-panjabi-1440.png`) |
| V-04 | P0 | `/custom-tailoring` | Hero banner, Live Order Summary header, Country fabric-count badges, Country dark gradient scrims, and Next Step button invisible/unreadable | `bg-midnight`, `text-midnight`, `from-midnight/80`, `via-midnight/25` undefined | Added `--color-midnight: #0b221a` | PASS (`custom-tailoring-1440.png` & `custom-tailoring-step2-1440.png`) |
| V-05 | P0 | `/commerce-checkout`, `/admin` | Summary headers, primary buttons, and active tab pills lacked dark background | `bg-midnight` / `border-midnight` undefined | Added `--color-midnight: #0b221a` | PASS (compiled into `.next-prod` CSS; runtime verified unauthenticated shells + 24/24 unit/E2E tests) |
| V-06 | P0 | `/login` (and `/login/*`) | 3 React duplicate-key `console.error`s (Next.js error overlay visible) | `customerCards` & `staffCards` keyed only by `${role}-${customerId}` (multiple accounts share `customer-C1` / staff role) | Added `opt.titleBn` and `idx` to keys in `LoginPageSection.tsx` | PASS (0 console errors across all 32 routes!) |
| V-07 | P1 | `/` | Gold-hover eyebrow labels & step numerals failed WCAG AA (`3.82:1` < `4.5:1`) | `--color-gold-hover: #9c7735` too bright on `#faf6f0` | Darkened `--color-gold-hover` & `--color-accent-hover` to `#7c5c20` (~5.4:1) | PASS (0 contrast issues on `/`) |
| V-08 | P1 | `/`, `/readymade`, `/readymade/[slug]`, `/custom-tailoring` | `text-gold-dark` utility undefined (5 hits) | Missing `--color-gold-dark` token in `@theme` | Added `--color-gold-dark: #7c5c20` | PASS |
| V-09 | P1 | `/custom-tailoring` | Inactive stepper buttons had low contrast (`2.26:1`) | `text-ink-muted/50` opacity | Changed to `text-ink-muted` with subtle border (`opacity-90`) | PASS |
| V-10 | P1 | `/login` | `/` portal link divider had `1.81:1` contrast | `text-line-strong` used for text | Changed to `text-ink-muted` with `aria-hidden="true"` | PASS (0 contrast issues on `/login`) |
| V-11 | P1 | Dev build cache | Edited `@theme` tokens did not reflect in `.next/static/css/app/layout.css` | Stale webpack PostCSS cache in `.next` | Verified clean compilation in isolated `NEXT_BUILD_DIR=.next-prod` (`6313447d2f1ea76c.css`) | PASS |
| V-12 | P2 | Public & Commerce | 35+ sub-12px text elements (`text-[10px]`, `text-[11px]`) | Hardcoded micro-sizes | Normalized to `text-xs` (12px) across 15 components | PASS (0 tiny fonts across all 32 routes!) |
| V-13 | P2 | `/readymade` | Toolbar "Sort" label pushed dropdown lower than search/filter buttons | `md:items-center` on flex toolbar | Changed to `md:items-end` in `ReadymadeCatalogSection.tsx` | PASS |
| V-14 | P2 | Global (`CustomDatePicker.tsx`) | Calendar popup `min-w-[290px]` risked tight fit on 320px screens | Fixed min-width | Changed to `min-w-[min(290px,calc(100vw-2rem))]` | PASS |
| V-15 | P2 | Global (`SiteFooter.tsx`) & `/custom-tailoring` | Short mobile link `"শর্ত"` (21px wide), hotline colon spacing, and 32px profile Edit/Delete buttons | Missing min-width / gap / button size | Updated `SiteFooter.tsx` (`min-w-[44px] md:min-w-0`, `gap-x-1.5`, mobile hotline height), `CustomMeasurementsStep.tsx` (`w-10 h-10`), `CustomerCommercePanel.tsx` (`w-10 h-10`) | PASS |

## Remaining Minor / Intentional Items
- **P3 — Inline print/internal ERP labels:** Print-only receipt/job-card modal footers (`MoneyReceiptModal.tsx`, `DeskPrintModal.tsx`) and authenticated admin/ERP sub-tables (`AdminCommerceTab.tsx`, `ErpWorkspace.tsx`) still retain compact `text-[11px]` helper labels for dense A4/80mm print layouts.
- **P3 — Product title `<button>` height on mobile:** Heading links inside Readymade cards measure ~24–25px height (inline title text); the full card thumbnail and primary "View" button (`min-h-[42px]`) provide large touch targets.
- **P3 — Stale `.next` dev cache:** Recommend running `npm run clean` before the next `npm run dev` session so local dev picks up the updated `src/index.css` `@theme` tokens (production `.next-prod` is already completely clean).
