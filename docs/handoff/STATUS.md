# বসুন্ধরা টেইলার্স — এজেন্ট হ্যান্ডঅফ ও অগ্রগতির খাতা

শেষ হালনাগাদ: `২৫ ডিসেম্বর ২০২৬`

## ১. সম্পন্ন ধাপসমূহ
| ধাপ | অবস্থা | মূল ফাইল / পরিবর্তন | পরীক্ষা |
| :--- | :--- | :--- | :--- |
| `০০-ভিত্তি` | সম্পন্ন | `src/domain/`, `src/services/`, `src/adapters/`, `src/data/`, `src/index.css`, `src/components/DesignPrimitives.tsx` | অ্যাডাপ্টার চুক্তি ১১/১১ পাস |
| `০১-কাঠামো / ০১-সাইটের-আবরণ` | সম্পন্ন | `public/assets/brand-logo.webp`, `src/components/shell/{BrandLogo,AnnouncementBar,SiteHeader,MobileMenu,SiteFooter,shellHelpers}.ts(x)`, `src/components/LayoutShell.tsx`, `src/state/AppContext.tsx` | শেল ইউনিট ৬/৬ পাস |
| `০২-প্রথম-পাতা / ০১-হোমপেজ` | সম্পন্ন | `src/components/home/{homeHelpers.ts,HomeAssets.tsx}`, `src/pages/HomePage.tsx`, `src/adapters/mock/MockTailorAdapter.ts` (`maybeDelayOrFail` চালু) | হোমপেজ ৭/৭ পাস |
| `০৩-ক্যাটালগ / ০১-সকল-পোশাক` | সম্পন্ন | `src/components/catalog/{catalogHelpers.ts,ProductsPageSection.tsx}`, `src/pages/CatalogPages.tsx` (শুধু `ProductsPage`), `docs/handoff/*`, `README.md`, `ARCHITECTURE.md` | ক্যাটালগ ৫/৫ পাস |
| `০৩-ক্যাটালগ / ০২-পোশাকের-বিস্তারিত` | সম্পন্ন | `src/components/catalog/{productDetailHelpers.ts,ProductDetailPageSection.tsx}`, `src/pages/CatalogPages.tsx` (শুধু `ProductDetailPage`), `src/adapters/mock/MockTailorAdapter.ts` (`getProductBySlug` ত্রুটি সিমুলেশন), `docs/handoff/02-পোশাকের-বিস্তারিত-report.md`, `README.md` | বিস্তারিত ৬/৬ পাস |
| `০৩-ক্যাটালগ / ০৩-কাপড়ের-ক্যাটালগ` | সম্পন্ন | `src/components/catalog/{fabricsHelpers.ts,FabricsPageSection.tsx}`, `src/pages/CatalogPages.tsx` (শুধু `FabricsPage` ও অব্যবহৃত ইমপোর্ট অপসারণ), `docs/handoff/03-কাপড়ের-ক্যাটালগ-report.md`, `README.md` | কাপড় ৬/৬ পাস |
| `০৩-ক্যাটালগ / ০৪-মজুরির-তালিকা` + শাখা/হটলাইন | সম্পন্ন | `src/data/brandDirectory.ts`, `src/components/catalog/{pricingHelpers.ts,PricingPageSection.tsx}`, `src/pages/CatalogPages.tsx` (`PricingPage`), `src/components/shell/SiteFooter.tsx`, `src/pages/HomePage.tsx` (`১০-দোকানের-ঠিকানা`), `docs/handoff/04-মজুরির-তালিকা-report.md`, `README.md` | মজুরি ও শাখা ৬/৬ পাস |
| `০৪-কাস্টম-অর্ডার` | সম্পন্ন | `src/components/custom-order/{customOrderHelpers.ts,CustomOrderPageSection.tsx,MeasurePageSection.tsx,MeasurementGuidePageSection.tsx}`, `src/pages/CustomOrderPages.tsx`, `src/components/custom-order/__tests__/customOrder.test.ts`, `docs/handoff/04-কাস্টম-অর্ডার-report.md` | কাস্টম অর্ডার ৭/৭ পাস |
| `০৫-চেকআউট` | সম্পন্ন | `src/components/checkout/{checkoutHelpers.ts,CartPageSection.tsx,CheckoutPageSection.tsx,ConfirmationPageSection.tsx,TrackOrderPageSection.tsx}`, `src/pages/CheckoutPages.tsx`, `src/components/checkout/__tests__/checkout.test.ts`, `docs/handoff/05-চেকআউট-report.md`, `README.md` | চেকআউট ৬/৬ পাস |
| `০৬-অ্যাকাউন্ট` | সম্পন্ন | `src/components/account/{accountHelpers.ts,LoginPageSection.tsx,AccountPageSection.tsx}`, `src/pages/{LoginPage,AccountPage}.tsx`, `src/components/account/__tests__/account.test.ts`, `docs/handoff/06-অ্যাকাউন্ট-report.md`, `README.md` | অ্যাকাউন্ট ৬/৬ পাস |
| `০৭-ডেস্ক` | সম্পন্ন | `src/components/desk/{deskHelpers.ts,DeskPageSection.tsx}`, `src/pages/DeskPage.tsx`, `src/components/desk/__tests__/desk.test.ts`, `docs/handoff/07-ডেস্ক-report.md`, `README.md` | ডেস্ক ৬/৬ পাস |
| `০৮-তথ্য-পাতা` | সম্পন্ন | `src/components/info/{infoHelpers.ts,AboutPageSection.tsx,ContactPageSection.tsx,FaqPageSection.tsx,PolicyPageSection.tsx}`, `src/pages/InfoPages.tsx`, `src/components/info/__tests__/infoPages.test.ts`, `docs/handoff/08-তথ্য-পাতা-report.md`, `README.md` | তথ্য-পাতা ৬/৬ পাস |
| `০৯-গ্যালারি, অ্যাসেট ও কাস্টম ফর্ম` | সম্পন্ন | `.git` (`feat/info-pages-2026-12-25`), `public/assets/tailoring/*` (১৪টি অ্যাসেট), `src/components/{assets,forms,gallery}/*`, `src/pages/GalleryPage.tsx`, `src/App.tsx`, `src/pages/HomePage.tsx` (`০৭-গ্যালারি` লিংক), `docs/handoff/09-গ্যালারি-অ্যাসেট-ও-কাস্টম-ফর্ম-report.md` | অ্যাসেট ৪/৪, সিকিউরিটি ৫/৫ পাস |
| `১০-লগইন JSON ও localStorageStore` | সম্পন্ন | `src/data/auth-users.json`, `src/services/localStorageStore.ts`, `src/services/contracts.ts`, `src/adapters/{mock,frappe}/*`, `src/state/AppContext.tsx`, `src/components/account/LoginPageSection.tsx`, `src/adapters/__tests__/authAndStorage.test.ts`, `docs/handoff/10-লগইন-JSON-ও-লোকালস্টোরেজ-report.md` | অথ/স্টোরেজ ৫/৫ পাস |
| `১১-কাস্টমার-ড্যাশবোর্ড` | সম্পন্ন | `src/components/account/{AddressManagerSection,MoneyReceiptModal,OrderDetailDrawer,AccountPageSection,accountHelpers}.ts(x)`, `src/services/contracts.ts`, `src/adapters/{mock,frappe}/*`, `src/index.css`, `src/components/account/__tests__/account.test.ts`, `docs/handoff/11-কাস্টমার-ড্যাশবোর্ড-report.md` | অ্যাকাউন্ট ১০/১০ পাস |
| `১২-NextJS মাইগ্রেশন ও ডেস্ক সমৃদ্ধকরণ` | সম্পন্ন | `package.json`, `package-lock.json`, `next.config.mjs`, `postcss.config.mjs`, `tsconfig.json`, `src/app/*`, `src/views/*`, `src/components/ClientAppShell.tsx`, `src/state/AppContext.tsx`, `src/components/desk/{DeskPrintModal,MeasurementVerifyPanel,InventoryFormsPanel,DeskPageSection,deskHelpers}.ts(x)`, `/checkout`·`/custom-order`·`/measure` কাস্টম ফর্ম রূপান্তর, `docs/handoff/12-NextJS-মাইগ্রেশন-ও-ডেস্ক-সমৃদ্ধকরণ-report.md` | ১৫/১৫ টেস্ট সুইট, `tsc`, `next build` (২৮/২৮) ও `npm ci --dry-run` পাস |
| `১৩-ক্যাটালগ সিলেক্ট ও Vercel কনফিগ` | সম্পন্ন | `vercel.json` (`framework: "nextjs"`), `package.json` (`clean` থেকে `dist` অপসারণ), `src/components/catalog/{ProductsPageSection,PricingPageSection,FabricsPageSection}.tsx` (শেষ ৬টি `<select>` → `CustomSelect`), `docs/handoff/13-ক্যাটালগ-সিলেক্ট-ও-Vercel-কনফিগ-report.md` | ১৫/১৫ টেস্ট সুইট, `tsc` ও `next build` (২৮/২৮) পাস |
| `১৪-৩ রোল ড্যাশবোর্ড, ২৮ কাপড়ের ছবি, ১২ নতুন পোশাক, SEO ও অ্যানিমেশন` | সম্পন্ন | `src/data/{admin,employee,customer,auth-users}.json`, `src/services/roleData.ts`, `src/components/{admin/AdminDashboardSection,employee/EmployeeDashboardSection}.tsx`, `src/app/{admin,employee}/page.tsx`, `public/assets/fabrics/` (২৮টি অ্যাসেট), `src/data/seed.ts` (`P5`–`P16`, `F5`–`F12`), `src/lib/seo.ts`, `src/app/icon.svg`, ২৪টি রুটে `metadata`/JSON-LD, `src/index.css` অ্যানিমেশন, হার্ডেন্ড `fieldSecurity.ts`, `docs/handoff/14-রোল-ড্যাশবোর্ড-কাপড়-SEO-ও-অ্যানিমেশন-report.md` | ১৬/১৬ টেস্ট সুইট, `tsc` ও `next build` (৪৩/৪৩) পাস |
| `১৫-পূর্ণাঙ্গ অডিট, ENV ও SEO ফিক্স` | সম্পন্ন | `.env`/`.env.local`/`.env.example` (১১ চলক; `.env` ও `.env.local` গিটইগনোরে সুরক্ষিত), `src/services/index.ts` (`NEXT_PUBLIC_DATA_ADAPTER` + খালি URL ফলব্যাক), `src/lib/seo.ts` (`metadataBase` ফিক্স), `src/components/checkout/CheckoutPageSection.tsx` (লেজি `idempotencyKey`), `src/components/account/LoginPageSection.tsx` (রোল-ভিত্তিক কুইক-সিলেক্ট রাউটিং), `docs/handoff/15-পূর্ণাঙ্গ-অডিট-ENV-ও-SEO-ফিক্স-report.md` | ১৬/১৬ টেস্ট সুইট, `tsc` ও `next build` (৪৩/৪৩, ০ ওয়ার্নিং) পাস |

## ২. অগ্রগতি (%) ও বাকি UI তালিকা
- **পাবলিক পেজ:** **১০০%** সম্পন্ন (সম্পূর্ণ নেটিভ `<select>`/`<input type="date">`-মুক্ত; ১৬টি পোশাক ও ১২টি কাপড়; ০টি ব্রোকেন লিংক/মিসিং অ্যাসেট)।
- **ড্যাশবোর্ড ও অথ (ডেমো MVP):** **১০০%** সম্পন্ন (`/admin`, `/employee`, `/account`, `/desk` এবং ইমেইল/পিন `/login`)।
- **Next.js App Router, SEO/`metadataBase`/Favicon ও `.env` প্রস্তুতি:** **১০০%** সম্পন্ন (শূন্য বিল্ড ওয়ার্নিং)।
- **সামগ্রিক ফ্রন্টএন্ড (ডেমো UI):** **~৯৯%** সম্পন্ন।
- **পরবর্তী UI / QA কাজ:**
  - অফিসিয়াল Facebook Page-এর চূড়ান্ত URL যাচাই বাকি (`লিঙ্ক যাচাইসাপেক্ষ` দেখানো হচ্ছে)।
  - ব্রাউজারে `৩৬০`, `৭৬৮` ও `১৪৪০` px লাইভ স্ক্রিনশট, প্রিন্ট প্রিভিউ ও ম্যানুয়াল কিবোর্ড (`Arrow`/`Enter`/`Esc`/`Tab`) QA বাকি।
  - ভবিষ্যতে ব্যাকএন্ড পর্বে `FrappeTailorAdapter` ও বাস্তব সার্ভার অথেনটিকেশন সংযোগ।

## ৩. স্থায়ী নিয়ম (ভাঙা নিষিদ্ধ)
1. **এক ধাপে একটিই কাজ** — নির্দেশনা ছাড়া অন্য রুট বা ড্যাশবোর্ড ফাইল বদলানো যাবে না।
2. **`L05` (বাসায় গিয়ে মাপ) সম্পূর্ণ বাদ** — মাপ দেওয়ার পদ্ধতি কেবল ২টি: অনলাইনে নিজে বা সরাসরি দোকানে।
3. **একক উৎস:** `src/data/নমুনা-তথ্য.json`, `src/data/মাপের-ছক.json`, `src/data/brandDirectory.ts`, `src/data/auth-users.json`, `src/data/admin.json`, `src/data/employee.json` এবং `src/data/customer.json` (`J06` চালু নয়)।
4. **স্টোরেজ ও নেটওয়ার্ক নিয়ম:** UI থেকে সরাসরি `fetch` নিষিদ্ধ; `localStorage` কেবল কেন্দ্রীয় `src/services/localStorageStore.ts`-এর মাধ্যমে (`MockTailorAdapter` ও `AppContext` ড্রাফট)।
5. **কোনো কল্পিত রিভিউ, তারকা, লিঙ্ক বা দাম নয়।**

## ৪. যাচাইয়ের কমান্ডসমূহ
```bash
npm run lint
npm run build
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
