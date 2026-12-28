# Design System Audit — Bashundhara Fabrics & Tailors (Phase 08C)

## Preserved Brand Palette & Tokens (`src/index.css`)
- **Primary Forest Green:** `#0f3d2e` (`--color-forest`), hover `#09291f` (`--color-forest-hover`), soft tint `#e6eee9` (`--color-forest-soft`)
- **Midnight Forest:** `#0b221a` (`--color-midnight-forest`, **added alias `--color-midnight: #0b221a`**)
- **Champagne Gold:** `#b8924a` (`--color-gold`), light `#e5cf9c` (`--color-gold-light`), border `#c8b89a` (`--color-gold-border`)
- **Antique Gold Text/Hover:** **`#7c5c20`** (`--color-gold-hover`, **added `--color-gold-dark: #7c5c20`**, `:root` `--color-accent-hover: #7c5c20`) — upgraded from `#9c7735` (3.82:1 FAIL on ivory surface) to `#7c5c20` (~5.4:1 WCAG AA PASS)
- **Warm Ivory & Soft Sand:** `#f5efe6` (`--color-ivory`), `#faf6f0` (`--color-ivory-surface`), `#ede3d2` (`--color-sand`)
- **Ink Neutrals:** `#171614` (`--color-ink`), `#57534e` (`--color-ink-muted`), `#78716c` (`--color-ink-subtle`), `#111613` (`--color-obsidian`)
- **Semantic Status:** `#9a3027` (`--color-danger`), `#f7ecec` (`--color-danger-soft`), `#6e4f12` (`--color-warn`), `#f6eed9` (`--color-warn-soft`)

## Root-Cause Token Defects Fixed
| Defect | Occurrences | Files Impacted | Root-Cause Fix |
|--------|-------------|----------------|----------------|
| Undefined `--color-midnight` Tailwind v4 token | 42 hits (`bg-midnight`, `text-midnight`, `border-midnight`, `from-midnight`, `via-midnight`) | 8 files (`HomePage.tsx`, `ReadymadeCatalogSection.tsx`, `ReadymadeDetailSection.tsx`, `CustomTailoringConfigurator.tsx`, `CommerceCheckoutSection.tsx`, `CommerceOrderTimelineCard.tsx`, `AdminCommerceTab.tsx`) | Added `--color-midnight: #0b221a;` in `@theme` in `src/index.css` |
| Undefined `--color-gold-dark` Tailwind v4 token | 5 hits | 4 files (`CustomMeasurementsStep.tsx`, `CustomTailoringConfigurator.tsx`, `ReadymadeCatalogSection.tsx`, `ReadymadeDetailSection.tsx`) | Added `--color-gold-dark: #7c5c20;` in `@theme` in `src/index.css` |
| Low-contrast `--color-gold-hover` (`#9c7735` = 3.82:1 on `#faf6f0`) | 10 hits | `src/index.css`, `HomePage.tsx` | Darkened `--color-gold-hover` & `--color-accent-hover` to `#7c5c20` (~5.4:1) |
| Sub-12px micro-text (`text-[10px]`, `text-[11px]`) | 35+ UI elements fixed | `SiteHeader.tsx`, `MobileMenu.tsx`, `HomePage.tsx`, `HomeAssets.tsx`, `CustomDatePicker.tsx`, `ReadymadeCatalogSection.tsx`, `ReadymadeDetailSection.tsx`, `CustomTailoringConfigurator.tsx`, `CustomMeasurementsStep.tsx`, `CommerceCheckoutSection.tsx`, `CommerceOrderTimelineCard.tsx`, `CustomerCommercePanel.tsx`, `GarmentVisualPreview.tsx`, `TailorAssetImage.tsx`, `FaqPageSection.tsx` | Promoted visible UI labels to `text-xs` (12px floor) |

## Approved Assets & Architectural Rules Preserved
- Approved `21:9` hero banner `public/assets/aistudio/image_2e2ac560.png` preserved untouched inside `max-w-[var(--container-max-width)]` (`1400px`).
- Native `<select>` and `<input type="date">`: **0** instances in rendered UI (strictly `CustomSelect` & `CustomDatePicker`).
- `localStorage` access: strictly restricted to `src/services/localStorageStore.ts`.
- Permanent exclusions: **0** rendered occurrences of `L05` or `"পাইনাদী ডরিক মাদানী টাওয়ার"`.
- Typography: `Hind Siliguri`, `Noto Sans Bengali`, `Noto Serif Bengali`, `Inter`, `Manrope` preserved with `line-height: 1.65` body and `1.28` headings.
