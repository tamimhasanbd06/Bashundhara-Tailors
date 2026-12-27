# Asset Audit & Cleanup Report

**Updated:** 2026-12-27 (Luxury Polish & Unused Asset Removal Pass)  
**Scope:** `public/` image assets scanned against `src/`, `database/`, `planning/`, `next.config.mjs`, and `README.md`.

## Summary
- **Previous total public images:** 49
- **Removed unused files:** 3 (**2.34 MB** reclaimed)
- **Remaining active public images:** 46
- **Broken image links across 42 normalized seed JSON tables:** 0

## Removed Unused Assets
| Asset Path | Size Reclaimed | Reason Removed |
| --- | --- | --- |
| `public/assets/aistudio/image_2a7c6667.png` | `857,174 bytes` | Zero references in code, JSON seeds, CSS, docs, or metadata |
| `public/assets/aistudio/image_e80eba76.png` | `1,453,753 bytes` | Zero references in code, JSON seeds, CSS, docs, or metadata |
| `public/favicon.webp` | `32,486 bytes` | Unused (`src/app/layout.tsx` uses `/assets/brand-logo.webp` and `/icon.svg`) |

## Protected Active Assets (Kept Intact)
- Approved `21:9` sand-ivory hero banner: `public/assets/aistudio/image_2e2ac560.png`
- Brand logo: `public/assets/brand-logo.webp`
- App icon: `public/icon.svg`
- All active fabric swatches (`public/assets/fabrics/*`) and garment photographs (`public/assets/tailoring/*`) referenced by `database/seed/` and `src/server/seedData.ts`
