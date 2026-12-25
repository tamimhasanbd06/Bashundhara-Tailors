# ১২-NextJS-মাইগ্রেশন-ও-ডেস্ক-সমৃদ্ধকরণ — কাজের রিপোর্ট

তারিখ: `২৫ ডিসেম্বর ২০২৬`  
ব্রাঞ্চ: `feat/info-pages-2026-12-25`

## ১. সারসংক্ষেপ
Vercel-এ `npm install` এর সময় হওয়া `ERESOLVE` ত্রুটির (`vite@8.x` / `@vitejs/plugin-react` / পিনকৃত `esbuild`) স্থায়ী সমাধান করতে পুরো প্রজেক্ট থেকে Vite সম্পূর্ণ বাদ দিয়ে স্ট্যান্ডার্ড **Next.js 15 (App Router) + TypeScript 5 (strict: true) + Tailwind CSS v4** কাঠামোয় রূপান্তর করা হয়েছে। একই সাথে স্টাফ/অ্যাডমিন ড্যাশবোর্ড (`/desk`) সমৃদ্ধ করা হয়েছে এবং `/desk`, `/custom-order`, `/measure` ও `/checkout`-এর সব নেটিভ ড্রপডাউন/তারিখ ইনপুট কাস্টম ফর্ম কিটে উন্নীত করা হয়েছে।

## ২. Vercel `ERESOLVE` ফিক্স ও Next.js রূপান্তর
- **বাদ দেওয়া প্যাকেজ:** `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, পিনকৃত `esbuild`, এবং অব্যবহৃত `@google/genai`, `express`, `dotenv`, `@types/express`।
- **নতুন স্ট্যান্ডার্ড সেটআপ:** `next@15.5.31`, `react@^19.0.1`, `react-dom@^19.0.1`, `tailwindcss@^4.3.5`, `@tailwindcss/postcss@^4.3.5`, `postcss@^8.5.35`, `typescript@^5.9.3`।
- **বাদ দেওয়া Vite ফাইল:** `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `bun.lock`।
- **নতুন Next.js ফাইল:** `next.config.mjs`, `postcss.config.mjs`, `next-env.d.ts`, `tsconfig.json`, `src/app/layout.tsx`, `src/app/not-found.tsx`, `src/components/ClientAppShell.tsx` এবং সব ২২টি রুট (`src/app/**/page.tsx`)।
- **Pages Router সংঘাত এড়ানো:** `src/pages/` → `src/views/`-এ সরিয়ে প্রতিটি ভিউ-এ `'use client';` যুক্ত করা হয়েছে।
- **পরিবেশ চলক ও রাউটিং:** `import.meta.env.VITE_*` → `process.env.NEXT_PUBLIC_*`, `AppContext` হ্যাশ রাউটিং → `next/navigation` (`usePathname`, `useSearchParams`, `useRouter`) এবং SSR হাইড্রেশন সুরক্ষার জন্য মাউন্টের পর ড্রাফট লোড।
- **লকফাইল:** নতুন পরিষ্কার `package-lock.json` তৈরি করা হয়েছে (`--legacy-peer-deps` বা `--force` ছাড়াই `npm ci --dry-run` পাস)।

## ৩. স্টাফ/অ্যাডমিন ড্যাশবোর্ড (`/desk`) ও কাস্টম ফর্ম কিট
- **নতুন অ্যাডাপ্টার চুক্তি ও RBAC:** `verifyPieceMeasurement`, `recordCustodyItem`, `returnCustodyRemainder`, `createRoll`, `adjustRollStock` (`MockTailorAdapter`-এ কঠোর ভূমিকা যাচাই ও স্যানিটাইজেশন, `FrappeTailorAdapter`-এ নিরাপদ fail-closed)।
- **মাস্টারের মাপ যাচাই প্যানেল (`MeasurementVerifyPanel.tsx`):** যাচাই অপেক্ষমাণ ও যাচাইকৃত পোশাক, ইঞ্চি/সেমি টগল, ঐচ্ছিক নোট, `L05`-মুক্ত মাপ পদ্ধতি ও সংরক্ষিত মাপের খাতা।
- **মজুত ও হেফাজত ফর্ম (`InventoryFormsPanel.tsx`):** গ্রাহকের কাপড় হেফাজত এন্ট্রি/ট্যাগিং (দোকানের মজুতে যুক্ত হয় না), অবশিষ্ট কাপড় ফেরত/অপচয় হিসাব, নতুন রোল এন্ট্রি এবং রোল স্টক সমন্বয়।
- **প্রিন্টযোগ্য কার্যপত্র ও অর্থ রসিদ (`DeskPrintModal.tsx`):** `@media print` সমর্থিত A4 কার্যপত্র (Job Card) ও 80mm অর্থ রসিদ (Money Receipt), `Esc` ও ফোকাস ফেরতসহ।
- **কাস্টম ফর্ম কিট রূপান্তর:** `/desk`-এর সব ফিল্ড, `/checkout`-এর তারিখ ইনপুট (`CustomDatePicker`) এবং `/custom-order` ও `/measure`-এর সব `<select>` (`CustomSelect`) রূপান্তরিত।

## ৪. নিরাপত্তা ও স্থায়ী নীতিমালা
- কোনো বাস্তব ডাটাবেজ বা ব্যাকএন্ড নেই; একক উৎস `নমুনা-তথ্য.json`, `মাপের-ছক.json`, `brandDirectory.ts` এবং `auth-users.json`।
- সরাসরি `window.localStorage` কেবল কেন্দ্রীয় `src/services/localStorageStore.ts`-এ সীমাবদ্ধ (grep যাচাইয়ে প্রমাণিত)।
- `L05` (বাসায় গিয়ে মাপ নেওয়া) সম্পূর্ণ বাদ; অনুমোদিত পথ কেবল অনলাইনে নিজে অথবা দোকানে এসে।

## ৫. যাচাইয়ের ফলাফল
- `npm ci --dry-run`: **পাস** (০ `ERESOLVE`, কোনো ফ্ল্যাগ ছাড়াই)
- `npx tsc --noEmit`: **পাস** (০ ত্রুটি)
- `NODE_ENV=production npx next build`: **পাস** (**২৮/২৮** স্ট্যাটিক/SSG রুট)
- সব **১৫টি** ইউনিট ও কন্ট্রাক্ট টেস্ট সুইট: **পাস** (`desk.test.ts` ৯/৯ সহ)

## ৬. সম্পন্ন অংশ (শতকরা হিসাবসহ) ও পরবর্তী UI তালিকা
- **পাবলিক পেজ:** **১০০%** সম্পন্ন।
- **ড্যাশবোর্ড ও অথ (ডেমো MVP):** **~৯৫%** সম্পন্ন (`/login`, কেন্দ্রীয় স্টোরেজ, সমৃদ্ধ `/account` এবং সমৃদ্ধ `/desk`)।
- **কোর স্থাপত্য ও ডিপ্লয় প্রস্তুতি (Next.js App Router):** **১০০%** সম্পন্ন।
- **সামগ্রিক ফ্রন্টএন্ড (ডেমো UI):** **~৯৭%** সম্পন্ন।
- **পরবর্তী UI তালিকা:**
  1. ক্যাটালগ পাতার বাকি ৬টি ফিল্টার ড্রপডাউন (`ProductsPageSection`, `PricingPageSection`, `FabricsPageSection`) কাস্টম `CustomSelect`-এ রূপান্তর।
  2. অফিসিয়াল Facebook Page URL যাচাই এবং ব্রাউজারে `৩৬০`, `৭৬৮` ও `১৪৪০` px লাইভ স্ক্রিনশট/প্রিন্ট প্রিভিউ QA।
  3. ভবিষ্যৎ ব্যাকএন্ড সংযোগ (`FrappeTailorAdapter` → লাইভ ERPNext v16 API)।

## ৭. সীমাবদ্ধতা ও নোট
- এই কনটেইনারে স্বয়ংক্রিয় ব্রাউজার স্ক্রিনশট নেওয়ার সুবিধা নেই; ম্যানুয়াল প্রিন্ট প্রিভিউ ও রেসপনসিভ স্ক্রিনশট যাচাই বাকি।
- Git রিমোট `origin` এই কনটেইনারে যুক্ত নয়; লোকাল `feat/info-pages-2026-12-25` ব্রাঞ্চে সব কমিট সংরক্ষিত আছে।

## ৮. পরবর্তী একমাত্র ধাপ
ক্যাটালগ ফিল্টারের বাকি ৬টি `<select>` কাস্টম `CustomSelect`-এ রূপান্তর এবং চূড়ান্ত ব্রাউজার/প্রিন্ট QA ও Vercel ডিপ্লয় যাচাই।
