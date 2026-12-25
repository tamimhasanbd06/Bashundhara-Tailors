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

## ২. বাকি ধাপসমূহ (অপরিবর্তিত / পরবর্তী কাজ)
- আলাদা `/gallery` রুট এখনো যোগ করা হয়নি (বর্তমানে হোমপেজের `নকশা দেখুন` নিরাপদভাবে `/products`-এ যায়)।
- অফিসিয়াল Facebook Page-এর চূড়ান্ত URL যাচাই বাকি (`লিঙ্ক যাচাইসাপেক্ষ` দেখানো হচ্ছে)।
- ব্রাউজারে `৩৬০`, `৭৬৮` ও `১৪৪০` px লাইভ স্ক্রিনশট ও ম্যানুয়াল কিবোর্ড (`Esc`/`Tab`) যাচাই বাকি।
- বাইরে প্রোডাকশন বিল্ডের জন্য Vite → Next.js App Router (`src/app/`) স্থানান্তর (বিস্তারিত `ARCHITECTURE.md`-এ)।

## ৩. স্থায়ী নিয়ম (ভাঙা নিষিদ্ধ)
1. **এক ধাপে একটিই কাজ** — নির্দেশনা ছাড়া অন্য রুট বা ড্যাশবোর্ড ফাইল বদলানো যাবে না।
2. **`L05` (বাসায় গিয়ে মাপ) সম্পূর্ণ বাদ** — মাপ দেওয়ার পদ্ধতি কেবল ২টি: অনলাইনে নিজে বা সরাসরি দোকানে।
3. **একক উৎস:** `src/data/নমুনা-তথ্য.json` ও `src/data/মাপের-ছক.json` (`src/data/brandDirectory.ts` কেবল শাখা/হটলাইন পরিচিতির জন্য; `J06` চালু নয়)।
4. **UI থেকে সরাসরি `fetch` / `localStorage` নিষিদ্ধ** — কেবল `tailorService` পোর্ট ব্যবহার।
5. **কোনো কল্পিত রিভিউ, তারকা, লিঙ্ক বা দাম নয়।**

## ৪. যাচাইয়ের কমান্ডসমূহ
```bash
npm run lint
npm run build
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
