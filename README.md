# বসুন্ধরা টেইলার্স

কাস্টম পাঞ্জাবি, জুব্বা ও পায়জামা অর্ডার, মাপের খাতা, কাপড়ের মজুত ও দোকান ব্যবস্থাপনার বাংলা-প্রধান ডেমো ওয়েব অ্যাপ্লিকেশন।

## বর্তমান স্থাপত্য ও নীতি
- **লক্ষ্য স্থাপত্য:** `Next.js (App Router) + TypeScript (strict)`।
- **প্রিভিউ রানটাইম (AI Studio Build):** `React 19.0.1 + Vite 8.3.0 + Tailwind CSS 4.3.3 + TypeScript 7.0.2 (strict)`। বিস্তারিত ও Next.js স্থানান্তর নির্দেশনা দেখুন [`ARCHITECTURE.md`](./ARCHITECTURE.md)।
- **মাপের নীতি (`L05` স্থায়ীভাবে বাদ):** বাসায় গিয়ে মাপ নেওয়া হবে না; মাপ দেওয়ার দুটি অনুমোদিত পদ্ধতি—অনলাইনে নিজে মাপ দেওয়া অথবা দোকানে এসে মাপ দেওয়া।
- **একক তথ্য উৎস:** `src/data/নমুনা-তথ্য.json` ও `src/data/মাপের-ছক.json`।
- **ডেটা স্তরের নিয়ম:** UI থেকে সরাসরি `fetch` বা `localStorage` ব্যবহার করা হয় না; কেবল টাইপযুক্ত `tailorService` পোর্ট ও `MockTailorAdapter` / `FrappeTailorAdapter`।

## অগ্রগতি ও হ্যান্ডঅফ ডকুমেন্টেশন
বিস্তারিত অবস্থা, বাকি কাজ ও পূর্বের সিদ্ধান্ত দেখুন:
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — স্থাপত্য অডিট ও Next.js App Router মাইগ্রেশন গাইড
- [`docs/handoff/STATUS.md`](./docs/handoff/STATUS.md) — সম্পন্ন/বাকি ধাপ ও নিয়মের একক খাতা
- [`docs/handoff/04-মজুরির-তালিকা-report.md`](./docs/handoff/04-মজুরির-তালিকা-report.md) — সর্বশেষ ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/03-কাপড়ের-ক্যাটালগ-report.md`](./docs/handoff/03-কাপড়ের-ক্যাটালগ-report.md) — আগের ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/02-পোশাকের-বিস্তারিত-report.md`](./docs/handoff/02-পোশাকের-বিস্তারিত-report.md) — পূর্ববর্তী ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/01-সকল-পোশাক-report.md`](./docs/handoff/01-সকল-পোশাক-report.md) — পূর্ববর্তী ধাপের ৮-অংশের রিপোর্ট

## সর্বশেষ কমিট / আপডেট ইতিহাস
- **`feat(catalog,brand): implement pricing calculator and add Bashundhara branch directory and hotlines to footer and home address (04-মজুরির-তালিকা)`**
  - `/pricing` পেজকে `PricingPageSection`-এ মডিউলার করা হয়েছে (`০১-তালিকা`, `০২-হিসাব`, বাংলা/ইংরেজি পূর্ণসংখ্যা যাচাই, পায়জামায় এমব্রয়ডারি বন্ধ, `L05` ছাড়া ২টি মাপ পদ্ধতি, যাচাইসাপেক্ষ ১ বছর অল্টারেশন নীতি নোট ও ত্রুটি/পুনঃচেষ্টা UI)।
  - `src/data/brandDirectory.ts` যুক্ত করে `SiteFooter.tsx` ও `HomePage.tsx` (`১০-দোকানের-ঠিকানা`)-য় বসুন্ধরা ফেব্রিক্স অ্যান্ড টেইলার্স-এর ৩টি শাখা, হটলাইন, পরিচিতি ও Facebook Page (`লিঙ্ক যাচাইসাপেক্ষ`) দেখানো হয়েছে (`J06` চালু নয়, `নমুনা-তথ্য.json` অপরিবর্তিত)।
  - `pricingPage.test.ts` (৬/৬ পাস), `docs/handoff/STATUS.md`, `04-মজুরির-তালিকা-report.md` ও `README.md` হালনাগাদ করা হয়েছে।
- **`feat(catalog): implement fabrics catalog with F1-only weave sprite, URL color filter, and retail policy (03-কাপড়ের-ক্যাটালগ)`**
  - `/fabrics` পেজকে `FabricsPageSection`-এ মডিউলার করা হয়েছে (`০১-কাপড়ের-কার্ড` ও `০২-খুচরা-বিক্রি`)।
  - `পণ্যের-ছবি.png`-এর ৪র্থ ঘরের সবুজ বুনন কেবল `F1` কাপড়ে সীমাবদ্ধ রেখে বাকি কাপড়ে `swatchHex`-সহ `ছবি আসছে` ফলব্যাক, URL রং ছাঁকনি (`?color=...`), `স্টক শেষ` গার্ড, নিজের কাপড়ে অর্ডার CTA (`/custom-order?source=customer`), `L05` ছাড়া ২টি অনুমোদিত মাপ পদ্ধতি, ও `listFabrics` ত্রুটি/পুনঃচেষ্টা UI যুক্ত হয়েছে।
  - `fabricsPage.test.ts` (৬/৬ পাস), `docs/handoff/STATUS.md`, `03-কাপড়ের-ক্যাটালগ-report.md` ও `README.md` হালনাগাদ করা হয়েছে।
- **`feat(catalog): implement product detail view with approved sprite fallback, measurement checklist, and zoom modal (02-পোশাকের-বিস্তারিত)`**
  - `/products/:slug` পেজকে `ProductDetailPageSection`-এ মডিউলার করা হয়েছে (`০১-ছবি`, `০২-বিবরণ`, `০৩-করণীয়`)।
  - `পণ্যের-ছবি.png`-এর অনুমোদিত ঘর (`P1/P2/P3`) ও ভিন্ন রঙের পণ্যে (`P4`) `ছবি আসছে` ফলব্যাক, `Esc` ফোকাস ফেরতসহ বড় ছবির মোডাল, `মাপের-ছক.json` থেকে আবশ্যিক/ঐচ্ছিক মাপের তালিকা, `L05` ছাড়া ২টি অনুমোদিত মাপ পদ্ধতি, এবং ৪০৪/ত্রুটি-পুনঃচেষ্টা UI যুক্ত হয়েছে।
  - `MockTailorAdapter.getProductBySlug`-এ ত্রুটি সিমুলেশন, `productDetailPage.test.ts` (৬/৬ পাস), `docs/handoff/STATUS.md`, `02-পোশাকের-বিস্তারিত-report.md` ও `README.md` হালনাগাদ করা হয়েছে।
- **`feat(catalog): implement products search, URL filters, and sprite grid with handoff docs (01-সকল-পোশাক)`**
  - `/products` পেজকে `ProductsPageSection`-এ মডিউলার করা হয়েছে (`পোশাক খুঁজুন`, `ধরন`, `রং`, `সর্বোচ্চ মজুরি`, `সাজান` ও মোবাইলে `ছাঁকুন` টগল)।
  - URL query sync (`q`, `category`, `color`, `max`, `sort`), বাংলা/ইংরেজি অঙ্কের মজুরি যাচাই, `পণ্যের-ছবি.png` থেকে টাইপ মিলিয়ে ছবি, বন্ধ পণ্যে অর্ডার অযোগ্য গার্ড, শূন্য ফল থেকে ফিল্টার মুছে সব পণ্য ফেরত ও `catalog.list` ত্রুটি/পুনঃচেষ্টা UI যুক্ত হয়েছে।
  - `ARCHITECTURE.md`, `README.md` ও `docs/handoff/` যুক্ত/হালনাগাদ করা হয়েছে।
- **`feat(home): implement 11-section homepage with approved banner and sprite assets (01-হোমপেজ)`**
  - অনুমোদিত `প্রচ্ছদ.png` ও `পণ্যের-ছবি.png` যুক্ত করে ১১টি সেকশন বাস্তবায়ন, `০৯-মতামত` যাচাইহীন অবস্থায় লুকানো এবং `home.read` ত্রুটি/পুনঃচেষ্টা চালু করা হয়েছে।
- **`feat(shell): implement announcement, 6-link nav, accessible mobile menu, and 4-col footer (01-সাইটের-আবরণ)`**
  - `brand-logo.webp` (`১৩০px` হেডার / `১১২px` ফুটার), ৬-লিংক নেভিগেশন, স্ক্রল লক + ফোকাস ট্র্যাপ + `Esc` ফোকাস ফেরতসহ মোবাইল ড্রয়ার এবং `site.read` / `cart.count` ত্রুটি অবস্থা যুক্ত হয়েছে।
- **`feat(foundation): initial strict TypeScript architecture and seed assets (00-ভিত্তি)`**
  - `src/domain`, `src/services`, `src/adapters/{mock,frappe}`, `নমুনা-তথ্য.json`, `মাপের-ছক.json` ও ব্র্যান্ড/প্রিন্ট CSS টোকেন স্থাপন।

## কমান্ডসমূহ
```bash
npm run dev      # প্রিভিউ সার্ভার (পোর্ট ৩০০০)
npm run lint     # TypeScript strict টাইপচেক (tsc --noEmit)
npm run build    # প্রোডাকশন বিল্ড
```

## পরীক্ষা চালানো
```bash
npx tsx src/components/catalog/__tests__/pricingPage.test.ts
npx tsx src/components/catalog/__tests__/fabricsPage.test.ts
npx tsx src/components/catalog/__tests__/productDetailPage.test.ts
npx tsx src/components/catalog/__tests__/productsPage.test.ts
npx tsx src/components/home/__tests__/homePage.test.ts
npx tsx src/components/shell/__tests__/layoutShell.test.ts
npx tsx src/adapters/__tests__/adapter.contract.test.ts
```
