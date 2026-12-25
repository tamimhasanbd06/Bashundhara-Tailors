# ১৪ — ৩ রোল ড্যাশবোর্ড, ২৮ কাপড়ের ছবি, ১২ নতুন পোশাক, Next.js SEO ও নিরাপত্তা রিপোর্ট (`কাজের-রিপোর্ট.txt`)

তারিখ: `২৫ ডিসেম্বর ২০২৬`
ব্রাঞ্চ: `feat/info-pages-2026-12-25` এবং `main` (স্থানীয়ভাবে সমন্বিত)

## ১. কাজের সারসংক্ষেপ
বসুন্ধরা টেইলার্সকে পূর্ণাঙ্গ প্রোডাকশন-মানের Next.js 15 (App Router) + TypeScript (`strict: true`) ডেমো সাইটে উন্নীত করা হয়েছে: ৩টি পৃথক রোল-ভিত্তিক ড্যাশবোর্ড (`/admin`, `/employee`, `/account`), ৩টি আলাদা JSON ডেটা ফাইল (`admin.json`, `employee.json`, `customer.json`), ২৮টি নতুন স্থানীয় কাপড়ের ছবি (`public/assets/fabrics/`), ১২টি নতুন পোশাক ও ৮টি নতুন কাপড়, সব রুটে Next.js SEO `metadata`/JSON-LD/ফ্যাভিকন, সূক্ষ্ম অ্যানিমেশন এবং হার্ডেন্ড `fieldSecurity.ts`।

## ২. সম্পন্ন প্রধান পরিবর্তনসমূহ
- **৩টি আলাদা ও ফাংশনাল RBAC ড্যাশবোর্ড:**
  - `/admin` (`src/components/admin/AdminDashboardSection.tsx`, `src/app/admin/page.tsx`): মালিক/ম্যানেজারের জন্য সম্পূর্ণ সিস্টেম ভিউ—সকল কাস্টমার, কর্মী, অর্ডার, মাপ, পেমেন্ট/বকেয়া, কাপড়ের রোল, হেফাজত কাপড় (`custody`), সরবরাহকারী, রিপোর্ট ও সেটিংস।
  - `/employee` (`src/components/employee/EmployeeDashboardSection.tsx`, `src/app/employee/page.tsx`): কর্মীদের সীমাবদ্ধ কাজের ডেস্ক—পিস টাস্ক, মাপ যাচাই, হেফাজত ট্যাগিং/ফেরত ও প্রিন্টযোগ্য কার্যপত্র (Job Card); ক্রয়দর/সরবরাহকারী/অ্যাডমিন গোপন তথ্য কঠোরভাবে লুকানো।
  - `/account`: পূর্বের সমৃদ্ধ কাস্টমার ড্যাশবোর্ড অপরিবর্তিত (`C1`/`C2` বিচ্ছিন্নতা)। `/desk` ব্যাকওয়ার্ড সামঞ্জস্যের জন্য সংরক্ষিত।
- **পৃথক JSON ডেটাসেট ও ডিফল্ট ইমেইল লগইন (`PIN: 1234`):**
  - `src/data/admin.json`, `src/data/employee.json` (৪ কর্মী), `src/data/customer.json` (৪ গ্রাহক; `C1`/`C2` `নমুনা-তথ্য.json`-এর সাথে সামঞ্জস্যপূর্ণ), `src/services/roleData.ts`।
  - `src/data/auth-users.json` (১৬ অ্যাকাউন্ট), `.env.example` ও `.env.local` (`.env.local` `.gitignore`-এ সুরক্ষিত)।
  - `LoginPageSection.tsx`, `accountHelpers.ts` ও `LayoutShell.tsx`-এ রোল-ভিত্তিক রিডাইরেক্ট (`/admin`, `/employee`, `/account`)।
- **২৮টি কাপড়ের ছবি, ১২টি নতুন পোশাক ও ৮টি নতুন কাপড়:**
  - `public/assets/fabrics/`-এ ২৮টি স্থানীয় কাপড়ের অ্যাসেট (২৪টি বুনন SVG ও ৪টি ম্যাক্রো স্টুডিও JPG)। `assetManifest.ts`-এ মোট ৪২টি স্থানীয় অ্যাসেট নিবন্ধিত।
  - `src/data/seed.ts`-এ `P5`–`P16` (১২টি নতুন পোশাক: শেরওয়ানি, কোটি/ওয়েস্টকোট, কাবলি সেট, প্রিন্স কোট, ফতুয়া, সাফারি স্যুট, চিনো প্যান্ট, কুর্তি/কামিজ, টু-পিস স্যুট, থ্রি-পিস স্যুট, ব্লেজার, বিশেষ কাটিং পায়জামা) এবং `F5`–`F12` (৮টি নতুন কাপড়)।
  - `ProductsPageSection` ও `FabricsPageSection`-এ `imageSrc` হোভার জুম ও নতুন রঙের ফিল্টার যুক্ত।
- **Next.js SEO, Metadata ও Favicon:**
  - `src/lib/seo.ts` (`buildPageMetadata`, `buildLocalBusinessJsonLd`), `src/app/icon.svg`, `public/favicon.webp`, `src/app/layout.tsx`-এ `ClothingStore` JSON-LD এবং ২৪টি `src/app/**/page.tsx` রুটে পৃথক `metadata` (`/products/[slug]`-এ ডায়নামিক `generateMetadata`)।
- **অ্যানিমেশন ও হার্ডেন্ড ইনপুট নিরাপত্তা:**
  - `src/index.css`-এ `.bt-card-hover`, `.bt-btn-lift`, `.bt-fade-in` (`prefers-reduced-motion: reduce` সমর্থনসহ)।
  - `src/components/forms/fieldSecurity.ts`-এ `javascript:`/`vbscript:`/`data:text/html` ও `on*=` স্ট্রিপিং, `validateEmail`, `validatePinCode` এবং `createSubmitGuard`।

## ৩. ডিফল্ট ডেমো লগইন ক্রেডেনশিয়াল
| ভূমিকা | ইমেইল | পিন | গন্তব্য রুট |
| :--- | :--- | :--- | :--- |
| অ্যাডমিন | `admin@gmail.com` | `1234` | `/admin` |
| কর্মী (মাস্টার) | `employee@gmail.com` | `1234` | `/employee` |
| গ্রাহক (`C1`) | `customer@gmail.com` | `1234` | `/account` |

## ৪. স্থায়ী নিয়মাবলি যাচাই
- কোনো বাস্তব ডাটাবেজ বা ব্যাকএন্ড নেই: একক উৎস JSON ফাইলসমূহ এবং `MockTailorAdapter`।
- `window.localStorage` কেবল `src/services/localStorageStore.ts`-এ সীমাবদ্ধ (grep অডিট পাস)।
- পুরো `src/`-এ ০টি নেটিভ `<select>` ও ০টি `<input type="date">` (grep অডিট পাস)।
- `L05` (বাসায় গিয়ে মাপ নেওয়া) সম্পূর্ণ বাদ।
- `vercel.json` (`{ "framework": "nextjs" }`) এবং `TypeScript strict: true` অক্ষুণ্ণ।
- `.env.local` গিটইগনোরে সুরক্ষিত (কমিটে অন্তর্ভুক্ত নয়)।

## ৫. যাচাইয়ের ফলাফল
- `npx tsc --noEmit` — **পাস (০ এরর)**।
- `NODE_ENV=production npx next build` — **পাস (৪৩/৪৩ স্ট্যাটিক/SSG রুট, ১৬টি `/products/[slug]` সহ)**।
- ১৬/১৬ টেস্ট সুইট — **পাস**:
  - `adapter.contract.test.ts` (১১/১১)
  - `authAndStorage.test.ts` (৫/৫)
  - `account.test.ts` (১০/১০ — `/admin` ও `/employee` RBAC রিডাইরেক্ট পরীক্ষাসহ হালনাগাদ)
  - `assetsAndGallery.test.ts` (৪/৪ — ৪২টি স্থানীয় অ্যাসেট)
  - `fabricsPage.test.ts` (৬/৬)
  - `pricingPage.test.ts` (৬/৬)
  - `productDetailPage.test.ts` (৬/৬)
  - `productsPage.test.ts` (৫/৫)
  - `checkout.test.ts` (৬/৬)
  - `customOrder.test.ts` (৭/৭)
  - `desk.test.ts` (৯/৯)
  - `fieldSecurity.test.ts` (৬/৬)
  - `homePage.test.ts` (৭/৭)
  - `infoPages.test.ts` (৬/৬)
  - `layoutShell.test.ts` (৬/৬)
  - `roleDashboards.test.ts` (৪/৪)

## ৬. সম্পন্ন অংশ (%)
- **পাবলিক পেজ (হোম, ক্যাটালগ, ১৬ পণ্য, ১২ কাপড়, গ্যালারি, তথ্য-পাতা):** **১০০%**
- **ড্যাশবোর্ড ও RBAC অথ (`/admin`, `/employee`, `/account`, `/desk`, `/login`):** **১০০% (ডেমো MVP)**
- **Next.js App Router, SEO/Metadata, Favicon ও Vercel প্রস্তুতি:** **১০০%**
- **অ্যানিমেশন ও ফর্ম নিরাপত্তা:** **১০০%**
- **সামগ্রিক ফ্রন্টএন্ড (ডেমো UI):** **~৯৯%**

## ৭. পরবর্তী UI / QA তালিকা
- অফিসিয়াল Facebook Page-এর চূড়ান্ত URL যাচাই বাকি (`লিঙ্ক যাচাইসাপেক্ষ` দেখানো হচ্ছে)।
- প্রকৃত ব্রাউজারে `৩৬০px`, `৭৬৮px` ও `১৪৪০px` লাইভ স্ক্রিনশট, প্রিন্ট প্রিভিউ এবং কিবোর্ড নেভিগেশন (`Arrow`/`Enter`/`Esc`/`Tab`) ম্যানুয়াল QA বাকি (এই কনটেইনারে স্বয়ংক্রিয় ব্রাউজার স্ক্রিনশট নেওয়া হয়নি)।
- ভবিষ্যতে ব্যাকএন্ড পর্বে `FrappeTailorAdapter` এবং বাস্তব সার্ভার অথেনটিকেশন সংযোগ।

## ৮. Git ও রিমোট পুশ নোট
- এই কনটেইনারে GitHub `origin` রিমোট কনফিগার করা নেই; তাই কমিট স্থানীয়ভাবে `feat/info-pages-2026-12-25` ও `main` ব্রাঞ্চে রাখা হয়েছে (পুশ করা হয়নি)।
- আপনার মেশিনে বা GitHub সংযুক্ত করে পুশ কমান্ড:
  ```bash
  git remote add origin <আপনার_GitHub_রিপো_URL>
  git push -u origin main
  git push -u origin feat/info-pages-2026-12-25
  ```
