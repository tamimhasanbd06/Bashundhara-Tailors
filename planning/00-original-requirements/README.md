# 00 — Original Requirements Summary (Part 1/5)

> Note: External source files `New Text Document.txt` and `message.txt` were not attached inside this container snapshot. Requirements below consolidate the explicit Master Task / Hermes Task instructions provided in chat.

## Core Brand & Domain Rules
- Brand: **বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স** (`Bashundhara Fabrics & Tailors`)
- Verified Area: মাদানী নগর, নারায়ণগঞ্জ সিটি কর্পোরেশনের ৩ নম্বর ওয়ার্ড, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ
- Former Owner Note: মো. জসিম উদ্দিন (২০২১ সংবাদ সূত্র অনুযায়ী; বর্তমান তথ্য যাচাইসাপেক্ষ)
- Permanent Exclusions: `L05` (বাসায় গিয়ে মাপ নেওয়া), `"পাইনাদী ডরিক মাদানী টাওয়ার"`

## Design & Technical Mandates
- Preserve the approved single-image `21:9` sand-ivory hero banner (`image_2e2ac560.png`) within `1400px` max container width (`--container-max-width: 1400px`).
- Bilingual support (`bn` / `en`) with navbar toggle persisted via `localStorageStore.ts`.
- Typography: `Hind Siliguri` / `Noto Sans Bengali` + `Inter` / `Manrope`.
- JSON-backed server tables matching future relational DB tables, private hashed `login.json`, server-side RBAC, concurrency locking, idempotency, and WAL crash recovery.
- Minimum demo counts: ≥50 garments (9 categories), ≥10 customers, ≥5 employees, 1 admin, ≥5 suppliers, 15 fabrics (5 categories × 5+ colors).
