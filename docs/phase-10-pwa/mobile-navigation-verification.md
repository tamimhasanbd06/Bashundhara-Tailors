# Mobile Navigation Verification (Phase 10A)

## Verified Production Build Metrics (`http://127.0.0.1:3011`, Headless Chromium)

| Viewport | `display` | `grid-template-columns` | `position` | Height | Bottom Gap | Links / Buttons | Same Row | `aria-current` | Overflow X | Labels |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `320x568` (BN) | `grid` | `64px 64px 64px 64px 64px` | `fixed` | `64px` | `0px` | `5 / 0` | `true` | `1` | `0px` | হোম, রেডিমেড, কাস্টম, ব্যাগ, অ্যাকাউন্ট |
| `390x844` (BN) | `grid` | `78px 78px 78px 78px 78px` | `fixed` | `64px` | `0px` | `5 / 0` | `true` | `1` | `0px` | হোম, রেডিমেড, কাস্টম, ব্যাগ, অ্যাকাউন্ট |
| `430x932` (BN) | `grid` | `86px 86px 86px 86px 86px` | `fixed` | `64px` | `0px` | `5 / 0` | `true` | `1` | `0px` | হোম, রেডিমেড, পোশাক বানান, ব্যাগ, অ্যাকাউন্ট |
| `390x844` (EN) | `grid` | `78px 78px 78px 78px 78px` | `fixed` | `64px` | `0px` | `5 / 0` | `true` | `1` | `0px` | Home, Readymade, Tailoring, Bag, Account |

## Route Visibility Policy Verification (`390px`)
- `/login`: hidden (`false`)
- `/commerce-checkout`: hidden (`false`)
- `/custom-tailoring`: hidden below `sm` (`false`), prioritizes step bar
- `/offline`: hidden (`false`)
- `/readymade`: visible (`true`)
- `/install`: visible (`true`)
- Desktop/tablet (`>=768px`): hidden (`false`)

## Evidence Screenshots
- Before: `docs/phase-10-pwa/screenshots/before/home-{320,390,430}.png`
- After: `docs/phase-10-pwa/screenshots/after/home-{320,390,430}.png`

## Limitations
- Physical iOS Safari home indicator / Android gesture bar hardware testing remains unverified (tested in Chromium viewport emulation only).
