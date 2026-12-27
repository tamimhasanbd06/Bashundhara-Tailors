# Bashundhara Fabrics & Tailors — Project Baseline (Part 1/5 Audit)

- **Audit Date:** 2026-12-27
- **Primary Brand Name (bn):** বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স
- **English Name:** Bashundhara Fabrics & Tailors
- **Verified Area:** মাদানী নগর, নারায়ণগঞ্জ সিটি কর্পোরেশনের ৩ নম্বর ওয়ার্ড, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ
- **Owner Note (Verification Pending):** উল্লিখিত/তৎকালীন মালিক: মো. জসিম উদ্দিন (২০২১ সালের স্থানীয় সংবাদ সূত্র অনুযায়ী; বর্তমান মালিকানা, পূর্ণ রাস্তা-দোকান নম্বর, শাখার সংখ্যা, খোলার সময়, WhatsApp, ইমেইল ও Facebook লিংক যাচাইসাপেক্ষ)
- **Permanent Exclusions:**
  - `L05` (বাসায় গিয়ে মাপ নেওয়ার সেবা) স্থায়ীভাবে বাদ।
  - `"পাইনাদী ডরিক মাদানী টাওয়ার"` ঠিকানা বর্জন।

## Framework & Dependency Versions (`package.json`)
| Package | Version | Purpose |
| :--- | :--- | :--- |
| `next` | `^15.5.31` | App Router full-stack framework |
| `react` / `react-dom` | `^19.0.1` | UI runtime |
| `typescript` | `^5.9.3` | Static type checking (`npm run lint` → `tsc --noEmit`) |
| `tailwindcss` | `^4.3.5` | Styling via `@import "tailwindcss";` in `src/index.css` |
| `@tailwindcss/postcss` | `^4.3.5` | PostCSS integration |
| `lucide-react` | `^0.546.0` | Icon library |
| `tsx` | `^4.21.0` | Standalone test execution |

## Scripts
- `npm run dev` → `next dev -p 3000`
- `npm run build` → `next build` (in this container use `NODE_ENV=production npx next build`)
- `npm run start` → `next start -p 3000`
- `npm run lint` → `tsc --noEmit`
- `npm run clean` → `rm -rf .next out`

## Assets & Storage Audit
- **Total files inside `public/`:** 470 assets
- **Approved Hero Banner:** `/assets/aistudio/image_2e2ac560.png` (1,408,440 bytes; exists on disk, `21:9` sand-ivory single-image layout, max width `1400px`)
- **`localStorage` Isolation:** All `window.localStorage` calls are strictly confined inside `src/services/localStorageStore.ts` (`bt.demo.v1`, `bt.draft.v1`, `bt.ui.prefs.v1`, `bt.erp.v1`). Zero UI components touch `localStorage` directly; session auth uses `HttpOnly` cookies (never stored in `localStorage`).
- **Missing External Source Files Note:** `New Text Document.txt` and `message.txt` are not present inside this workspace snapshot; this baseline reflects the live codebase and the explicit Part 1/5 instructions provided in chat.
- **Git Metadata Status:** `.git` directory is absent inside `/app/applet` and parent directories in this container snapshot (commit/push requires the workspace GitHub sync action).
