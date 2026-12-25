# বসুন্ধরা টেইলার্স

কাস্টম পাঞ্জাবি, জুব্বা ও পায়জামা অর্ডার, মাপের খাতা, কাপড়ের মজুত ও দোকান ব্যবস্থাপনার বাংলা-প্রধান ডেমো ওয়েব অ্যাপ্লিকেশন।

## বর্তমান স্থাপত্য ও নীতি
- **রানটাইম ও স্থাপত্য:** `Next.js 15 (App Router) + React 19 + Tailwind CSS v4 + TypeScript 5 (strict)`।
- **Vercel `ERESOLVE` ফিক্স নোট:** পূর্ববর্তী `vite@8.x` / `@vitejs/plugin-react` / পিনকৃত `esbuild` কনফ্লিক্ট দূর করতে Vite ও অব্যবহৃত প্যাকেজ সম্পূর্ণ সরিয়ে স্ট্যান্ডার্ড Next.js + পরিষ্কার `package-lock.json` সেটআপ করা হয়েছে—কোনো `--legacy-peer-deps` বা `--force` ছাড়াই `npm ci` ও `next build` পরিষ্কারভাবে চলে।
- **পরিবেশ চলক:** `NEXT_PUBLIC_DATA_SOURCE="mock" | "frappe"` এবং `NEXT_PUBLIC_FRAPPE_BASE_URL="/api"` (`.env.example` কপি করে `.env.local` তৈরি করুন; `.env.local` গিটইগনোরে থাকে)।
- **Vercel ডিপ্লয়মেন্ট:** রুটে `vercel.json` (`{ "framework": "nextjs" }`) থাকায় কোনো `dist` এরর ছাড়াই সরাসরি বিল্ড হয়।
- **মাপের নীতি (`L05` স্থায়ীভাবে বাদ):** বাসায় গিয়ে মাপ নেওয়া হবে না; মাপ দেওয়ার দুটি অনুমোদিত পদ্ধতি—অনলাইনে নিজে মাপ দেওয়া অথবা দোকানে এসে মাপ দেওয়া।
- **একক তথ্য উৎস:** `src/data/নমুনা-তথ্য.json`, `src/data/মাপের-ছক.json`, `src/data/brandDirectory.ts`, `src/data/auth-users.json`, `src/data/admin.json`, `src/data/employee.json` এবং `src/data/customer.json`।
- **ডেটা স্তরের নিয়ম:** UI থেকে সরাসরি `fetch` বা ছড়ানো `localStorage` ব্যবহার করা হয় না; কেবল টাইপযুক্ত `tailorService` পোর্ট, কেন্দ্রীয় `src/services/localStorageStore.ts`, এবং `MockTailorAdapter` / `FrappeTailorAdapter`।

## ডিফল্ট ডেমো লগইন ক্রেডেনশিয়াল (`/login`)
| ভূমিকা | ইমেইল | পিন | ড্যাশবোর্ড রুট |
| :--- | :--- | :--- | :--- |
| অ্যাডমিন | `admin@gmail.com` | `1234` | `/admin` |
| কর্মী (মাস্টার) | `employee@gmail.com` | `1234` | `/employee` |
| গ্রাহক (`C1`) | `customer@gmail.com` | `1234` | `/account` |

> এছাড়াও পূর্বের মোবাইল/পিন ও ১৩টি ডেমো ভূমিকা `src/data/auth-users.json`-এ সক্রিয় আছে।

## অগ্রগতি ও হ্যান্ডঅফ ডকুমেন্টেশন
বিস্তারিত অবস্থা, বাকি কাজ ও পূর্বের সিদ্ধান্ত দেখুন:
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — স্থাপত্য অডিট ও Next.js App Router মাইগ্রেশন গাইড
- [`docs/handoff/STATUS.md`](./docs/handoff/STATUS.md) — সম্পন্ন/বাকি ধাপ ও নিয়মের একক খাতা
- [`docs/handoff/15-পূর্ণাঙ্গ-অডিট-ENV-ও-SEO-ফিক্স-report.md`](./docs/handoff/15-পূর্ণাঙ্গ-অডিট-ENV-ও-SEO-ফিক্স-report.md) — সর্বশেষ ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/14-রোল-ড্যাশবোর্ড-কাপড়-SEO-ও-অ্যানিমেশন-report.md`](./docs/handoff/14-রোল-ড্যাশবোর্ড-কাপড়-SEO-ও-অ্যানিমেশন-report.md) — আগের ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/13-ক্যাটালগ-সিলেক্ট-ও-Vercel-কনফিগ-report.md`](./docs/handoff/13-ক্যাটালগ-সিলেক্ট-ও-Vercel-কনফিগ-report.md) — আগের ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/12-NextJS-মাইগ্রেশন-ও-ডেস্ক-সমৃদ্ধকরণ-report.md`](./docs/handoff/12-NextJS-মাইগ্রেশন-ও-ডেস্ক-সমৃদ্ধকরণ-report.md) — আগের ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/11-কাস্টমার-ড্যাশবোর্ড-report.md`](./docs/handoff/11-কাস্টমার-ড্যাশবোর্ড-report.md) — আগের ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/10-লগইন-JSON-ও-লোকালস্টোরেজ-report.md`](./docs/handoff/10-লগইন-JSON-ও-লোকালস্টোরেজ-report.md) — আগের ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/09-গ্যালারি-অ্যাসেট-ও-কাস্টম-ফর্ম-report.md`](./docs/handoff/09-গ্যালারি-অ্যাসেট-ও-কাস্টম-ফর্ম-report.md) — আগের ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/08-তথ্য-পাতা-report.md`](./docs/handoff/08-তথ্য-পাতা-report.md) — আগের ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/07-ডেস্ক-report.md`](./docs/handoff/07-ডেস্ক-report.md) — আগের ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/06-অ্যাকাউন্ট-report.md`](./docs/handoff/06-অ্যাকাউন্ট-report.md) — আগের ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/05-চেকআউট-report.md`](./docs/handoff/05-চেকআউট-report.md) — আগের ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/04-কাস্টম-অর্ডার-report.md`](./docs/handoff/04-কাস্টম-অর্ডার-report.md) — পূর্ববর্তী ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/04-মজুরির-তালিকা-report.md`](./docs/handoff/04-মজুরির-তালিকা-report.md) — পূর্ববর্তী ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/03-কাপড়ের-ক্যাটালগ-report.md`](./docs/handoff/03-কাপড়ের-ক্যাটালগ-report.md) — পূর্ববর্তী ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/02-পোশাকের-বিস্তারিত-report.md`](./docs/handoff/02-পোশাকের-বিস্তারিত-report.md) — পূর্ববর্তী ধাপের ৮-অংশের রিপোর্ট
- [`docs/handoff/01-সকল-পোশাক-report.md`](./docs/handoff/01-সকল-পোশাক-report.md) — পূর্ববর্তী ধাপের ৮-অংশের রিপোর্ট

## সর্বশেষ কমিট / আপডেট ইতিহাস
- **`fix(audit,env,seo): sync all env vars, fix metadataBase, checkout hydration ref, adapter fallback, and quick-login RBAC routing`** (ব্রাঞ্চ: `main` ও `feat/info-pages-2026-12-25`)
  - `.env`, `.env.local` ও `.env.example`-এ ১১টি পরিবেশ চলক বসানো হয়েছে (`.env` ও `.env.local` গিটইগনোরে সুরক্ষিত)।
  - `src/lib/seo.ts`-এ `metadataBase`, `src/services/index.ts`-এ `NEXT_PUBLIC_DATA_ADAPTER` ও খালি URL ফলব্যাক, `CheckoutPageSection.tsx`-এ লেজি `idempotencyKey`, এবং `LoginPageSection.tsx`-এ রোল-ভিত্তিক `/admin`/`/employee`/`/account` রিডাইরেক্ট ফিক্স করা হয়েছে।
  - পূর্ণাঙ্গ অডিটে ০টি ব্রোকেন লিংক, ০টি মিসিং অ্যাসেট, ০টি মিসিং `metadata`, ০টি নেটিভ `<select>`/`<input type="date">`, `tsc`, ১৬/১৬ টেস্ট ও `next build` (৪৩/৪৩, ০ ওয়ার্নিং) পাস করেছে।
- **`feat(dashboards,fabrics,seo): add /admin and /employee dashboards, 3 role JSONs, 28 fabric assets, 12 garments, Next.js SEO metadata, favicon, and hardened security`** (ব্রাঞ্চ: `main` ও `feat/info-pages-2026-12-25`)
  - ৩টি আলাদা ড্যাশবোর্ড (`/admin`, `/employee`, `/account`), ৩টি আলাদা JSON (`admin.json`, `employee.json`, `customer.json`) ও ইমেইল-ভিত্তিক ডিফল্ট লগইন (`PIN: 1234`) যুক্ত করা হয়েছে।
  - `public/assets/fabrics/`-এ ২৮টি নতুন স্থানীয় কাপড়ের ছবি, `seed.ts`-এ ১২টি নতুন পোশাক (`P5`–`P16`) ও ৮টি নতুন কাপড় (`F5`–`F12`), ২৪টি রুটে Next.js SEO `metadata`/JSON-LD/ফ্যাভিকন, সূক্ষ্ম অ্যানিমেশন (`prefers-reduced-motion`-সহ) ও হার্ডেন্ড `fieldSecurity.ts` যুক্ত হয়েছে।
  - `npx tsc --noEmit`, ১৬/১৬ টেস্ট সুইট ও `NODE_ENV=production npx next build` (৪৩/৪৩ রুট) পাস করেছে।
- **`feat(catalog,vercel): replace final 6 native selects with CustomSelect and add vercel.json`** (ব্রাঞ্চ: `feat/info-pages-2026-12-25`)
  - ক্যাটালগ পাতার বাকি ৬টি নেটিভ `<select>` (`ProductsPageSection`, `PricingPageSection`, `FabricsPageSection`) কিবোর্ড-অ্যাক্সেসিবল `CustomSelect` (`≥44px`)-এ রূপান্তর করা হয়েছে—এখন পুরো `src/`-এ ০টি নেটিভ `<select>`/`<input type="date">` আছে।
  - Vercel-এ `No Output Directory named "dist" found` এড়াতে রুটে `vercel.json` (`{ "framework": "nextjs" }`) যুক্ত এবং `package.json`-এর `clean` স্ক্রিপ্ট থেকে `dist` অপসারণ করা হয়েছে।
- **`feat(next,desk): migrate Vite to Next.js App Router (fix Vercel ERESOLVE) and enrich /desk`** (ব্রাঞ্চ: `feat/info-pages-2026-12-25`)
  - Vite, `@vitejs/plugin-react`, `@tailwindcss/vite`, পিনকৃত `esbuild` ও অব্যবহৃত প্যাকেজ সরিয়ে স্ট্যান্ডার্ড Next.js 15 App Router + `src/app/` (২৮টি রুট) + `src/views/` + নতুন `package-lock.json` তৈরি করা হয়েছে (`npm ci --dry-run`, `tsc --noEmit` ও `next build` পাস)।
  - `/desk`-এ মাস্টারের মাপ যাচাই প্যানেল, ক্রেতার কাপড় হেফাজত এন্ট্রি/ট্যাগিং ও অবশিষ্ট ফেরত ফর্ম, নতুন রোল এন্ট্রি ও স্টক সমন্বয় এবং প্রিন্টযোগ্য কার্যপত্র (Job Card) ও অর্থ রসিদ (`@media print`) যুক্ত হয়েছে (`desk.test.ts` ৯/৯ পাস)।
  - `/desk`, `/checkout`, `/custom-order` ও `/measure`-এর সব নেটিভ `<select>` ও `<input type="date">` কাস্টম ফর্ম কিটে রূপান্তর করা হয়েছে।
- **`feat(account): add printable money receipt, order detail drawer, and address manager`** (ব্রাঞ্চ: `feat/info-pages-2026-12-25`)
  - `/account` ড্যাশবোর্ডে প্রিন্টযোগ্য অর্থ রসিদ ও অর্ডার স্লিপ (`MoneyReceiptModal`), কিবোর্ড-বান্ধব অর্ডার ডিটেইল ড্রয়ার (`OrderDetailDrawer`), কাস্টম ফর্ম ও বাংলা মোবাইল যাচাইসহ ঠিকানা CRUD (`AddressManagerSection`) এবং সদস্য অনুযায়ী মাপের ইতিহাস ফিল্টার যুক্ত করা হয়েছে।
  - `MockTailorAdapter`-এ কঠোর গ্রাহক বিচ্ছিন্নতা (`C1`/`C2`) ও `FrappeTailorAdapter`-এ fail-closed চুক্তিসহ `account.test.ts` ১০/১০ পাস করেছে।
- **`feat(auth,storage): add auth-users.json demo login form and centralize localStorage persistence`** (ব্রাঞ্চ: `feat/info-pages-2026-12-25`)
  - ১৩টি ডেমো ভূমিকার জন্য আলাদা `src/data/auth-users.json` এবং কেন্দ্রীয় `src/services/localStorageStore.ts` যুক্ত করা হয়েছে (`window.localStorage` এখন কেবল এই একক ফাইলেই ব্যবহৃত)।
  - `MockTailorAdapter` ও `AppContext`-এ সেশন, কার্ট ও কাস্টম ড্রাফট রিফ্রেশে টিকে থাকার ব্যবস্থা এবং `/login`-এ মোবাইল/ইমেইল ও ডেমো পিন ফর্ম যুক্ত হয়েছে (`authAndStorage.test.ts` ৫/৫ পাস)।
- **`feat(gallery,assets,forms): add 14 local assets, /gallery route, custom form controls with field security, and git branch setup`** (ব্রাঞ্চ: `feat/info-pages-2026-12-25`)
  - `.git` ইনিশিয়ালাইজ ও `.gitignore` (`.aistudio/` সহ) যাচাই করে `feat/info-pages-2026-12-25` ব্রাঞ্চ তৈরি করা হয়েছে।
  - `public/assets/tailoring/`-এ ১৪টি নতুন স্থানীয় অ্যাসেট (৬টি `.jpg` ও ৮টি `.svg`), টাইপযুক্ত `src/components/assets/` (`assetManifest`, `TailorAssetImage`), কিবোর্ড-বান্ধব প্রিভিউ মোডালসহ আলাদা `/gallery` রুট ও হোমপেজের `০৭-গ্যালারি` লিংক সংযুক্ত করা হয়েছে।
  - ডিফল্ট `<select>` ও `<input type="date">` ছাড়া কাস্টম `CustomInput`, `CustomTextarea`, `CustomSelect`, `CustomDatePicker` এবং `fieldSecurity.ts` (HTML/script স্যানিটাইজেশন, বাংলা/ইংরেজি অঙ্কসহ মোবাইল মাস্কিং, সংখ্যা/রেঞ্জ, ক্যালেন্ডার তারিখ সীমা ও হুইটলিস্ট যাচাই) যুক্ত হয়েছে (`assetsAndGallery.test.ts` ৪/৪ ও `fieldSecurity.test.ts` ৫/৫ পাস)।
- **`feat(info): modularize about, contact, faq, and policy pages with branch directory, search, accessibility, and tests (08-তথ্য-পাতা)`** (প্রস্তাবিত ব্রাঞ্চ: `feat/info-pages-2026-12-25`)
  - `/about`, `/contact`, `/faq`, `/privacy-policy`, `/terms` ও `/return-policy` পাতাগুলোকে `src/components/info/`-এ মডিউলার করা হয়েছে (`AboutPageSection`, `ContactPageSection`, `FaqPageSection`, `PolicyPageSection`, `infoHelpers`) এবং `InfoPages.tsx`-কে পাতলা র‍্যাপার করা হয়েছে।
  - `/contact`-এ `BRAND_DIRECTORY`-র ৩টি অনুমোদিত শাখা ও ক্লিকযোগ্য হটলাইন, `/faq`-এ অনুসন্ধান, ছাঁকনি, অ্যাক্সেসিবল অ্যাকর্ডিয়ন ও লোডিং/ত্রুটি/পুনঃচেষ্টা UI, এবং নীতিমালা পাতায় সুইচার, খসড়া ব্যানার ও যাচাইসাপেক্ষ অল্টারেশন নোট যুক্ত হয়েছে (`infoPages.test.ts` ৬/৬ পাস; `L05` বাদ ও `J06` বন্ধ)।
- **`feat(desk): modularize staff desk with RBAC permissions, order search/filter, payment validation, and tests (07-ডেস্ক)`**
  - `/desk` পেজকে `src/components/desk/`-এ মডিউলার করা হয়েছে (`DeskPageSection`, `deskHelpers`) এবং `DeskPage.tsx`-কে পাতলা র‍্যাপার করা হয়েছে।
  - ভূমিকাভিত্তিক অনুমতি (RBAC), অর্ডার অনুসন্ধান ও অবস্থা ছাঁকনি, শূন্য ফলে ফিল্টার রিসেট, বাংলা/ইংরেজি অঙ্ক সমর্থিত ও অতিরিক্ত জমা প্রতিরোধী টাকা গ্রহণ ভ্যালিডেশন, ক্রেতার হেফাজত কাপড় ও দোকানের রোলের পৃথক তালিকা, `L05`-মুক্ত মাপ নোট, `loadDesk` ডিপেনডেন্সি ফিক্স এবং ৬টি পরীক্ষা যুক্ত হয়েছে (`desk.test.ts` ৬/৬ পাস)।
- **`feat(account): modularize demo login and customer account with role-safe redirects, unit toggle, and isolation tests (06-অ্যাকাউন্ট)`**
  - `/login` ও `/account` পেজগুলোকে `src/components/account/`-এ মডিউলার করা হয়েছে (`LoginPageSection`, `AccountPageSection`, `accountHelpers`)।
  - নিরাপদ রোল-ভিত্তিক রিডাইরেক্ট (`resolvePostLoginTarget`), ত্রুটি-পুনঃচেষ্টা UI, মাপের খাতায় `মাপের-ছক.json`-এর বাংলা নাম + ইঞ্চি/সেমি টগল, সদস্যের জন্য `অর্ডার করুন` প্রি-সিলেক্ট, `L05`-মুক্ত নোট এবং `C1`/`C2` বিচ্ছিন্নতা পরীক্ষা যুক্ত হয়েছে (`account.test.ts` ৬/৬ পাস)।
- **`feat(checkout): modularize cart, checkout, confirmation, and order tracking with validation and isolation tests (05-চেকআউট)`**
  - `/cart`, `/checkout`, `/confirmation` ও `/track-order` পেজগুলোকে `src/components/checkout/`-এ মডিউলার করা হয়েছে (`CartPageSection`, `CheckoutPageSection`, `ConfirmationPageSection`, `TrackOrderPageSection`, `checkoutHelpers`)।
  - `L05` বাদ দিয়ে ২টি মাপ পদ্ধতি, বাংলা/ইংরেজি মোবাইল ও তারিখের ফিল্ড-ভিত্তিক ভ্যালিডেশন, `idempotencyKey` ডাবল-সাবমিট প্রতিরোধ, `previewQuote`/`removeFromCart` ত্রুটি-পুনঃচেষ্টা UI, অ-পরিশোধিত `অনুরোধ প্রাপ্ত` বার্তা, অ্যাক্সেসিবল কপি স্ট্যাটাস ও `trackOrder` গ্রাহক বিচ্ছিন্নতা যুক্ত হয়েছে।
  - `checkout.test.ts` (৬/৬ পাস), `docs/handoff/05-চেকআউট-report.md`, `STATUS.md` ও `README.md` হালনাগাদ করা হয়েছে।
- **`feat(custom-order): modularize custom order, measure, and guide pages with validation and tests (04-কাস্টম-অর্ডার)`**
  - `/custom-order`, `/measure` ও `/measurement-guide` পেজগুলোকে `src/components/custom-order/`-এ মডিউলার করে `L05` বাদ, কাপড়ের স্টক/ছবির যাচাই, ইঞ্চি ↔ সেমি রূপান্তর ও সীমা ভ্যালিডেশন যুক্ত করা হয়েছে (`customOrder.test.ts` ৭/৭ পাস)।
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
npx tsx src/services/__tests__/roleDashboards.test.ts
npx tsx src/adapters/__tests__/authAndStorage.test.ts
npx tsx src/components/assets/__tests__/assetsAndGallery.test.ts
npx tsx src/components/forms/__tests__/fieldSecurity.test.ts
npx tsx src/components/info/__tests__/infoPages.test.ts
npx tsx src/components/desk/__tests__/desk.test.ts
npx tsx src/components/account/__tests__/account.test.ts
npx tsx src/components/checkout/__tests__/checkout.test.ts
npx tsx src/components/custom-order/__tests__/customOrder.test.ts
npx tsx src/components/catalog/__tests__/pricingPage.test.ts
npx tsx src/components/catalog/__tests__/fabricsPage.test.ts
npx tsx src/components/catalog/__tests__/productDetailPage.test.ts
npx tsx src/components/catalog/__tests__/productsPage.test.ts
npx tsx src/components/home/__tests__/homePage.test.ts
npx tsx src/components/shell/__tests__/layoutShell.test.ts
npx tsx src/adapters/__tests__/adapter.contract.test.ts
```
