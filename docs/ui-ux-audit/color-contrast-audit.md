# Color & Contrast Audit — WCAG 2.2 AA (Phase 08C)

Method: Headless Chromium DOM audit using a `<canvas>` 2D pixel probe for exact browser color parsing (supporting `rgb()`, `rgba()`, `oklab()`, `oklch()`, and `color-mix()`), walking ancestor backgrounds and checking WCAG 2.2 AA thresholds (4.5:1 normal text, 3.0:1 large text).

## Before vs After Results
| Metric | Baseline (`audit-baseline`) | Final Production (`audit-prod-final`) |
|--------|-----------------------------|---------------------------------------|
| Routes audited | 14 | **32** |
| Routes with real contrast failures | **6** | **0** (1 route with scrim false-positive only) |
| Invisible essential text (`~1.0:1`) | Hero banners on `/readymade`, `/custom-tailoring`; Custom Tailoring workflow card on `/`; Buy Now button on `/readymade/[slug]`; Live Summary & country badges on `/custom-tailoring` | **0** |
| Low-contrast gold labels (`3.82:1`) | 10+ eyebrows/numerals on `/` | **0** (upgraded to `#7c5c20` ≈ **5.4:1** on `#faf6f0`) |
| Low-contrast divider on `/login` (`1.81:1`) | `text-line-strong` `/` separator | **0** (upgraded to `text-ink-muted`) |

## Notable Verified Combinations
- `#0f3d2e` (forest) on `#f5efe6` (ivory) / `#faf6f0` (surface): **> 10:1** (PASS)
- `#0b221a` (midnight) with `#f5efe6` (ivory) text: **> 14:1** (PASS)
- `#0b221a` (midnight) on `#b8924a` (gold button): **~6.8:1** (PASS)
- `#7c5c20` (gold-hover / gold-dark) on `#faf6f0` (surface): **~5.4:1** (PASS)
- `#e5cf9c` (gold-light) on `#0b221a` (midnight): **> 10:1** (PASS)
- `#171614` (ink) on `#f5efe6` (ivory): **> 15:1** (PASS)
- `#57534e` (ink-muted) on `#faf6f0` (surface): **~6.9:1** (PASS)

## Remaining Automated Flag Explained
- `/custom-tailoring` Step 1 country cards (`BD`, `বাংলাদেশ`, `EG`, `মিশর`, `IT`, `ইতালি`, `JP`, `জাপান`, `IN`, `ভারত`): automated DOM script cannot composite sibling gradient overlay div (`bg-gradient-to-t from-midnight/80 via-midnight/25 to-transparent`). Visually confirmed in `audit-prod-final/screenshots/custom-tailoring-1440.png` — dark forest scrim renders cleanly behind bright ivory/gold text.
