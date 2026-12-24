# কাজের রিপোর্ট — ০৩-ক্যাটালগ / ০২-পোশাকের-বিস্তারিত

## ১. ধাপ ও নির্বাচিত ফিচার
`২-ফ্রন্টএন্ড/০৩-ক্যাটালগ/০২-পোশাকের-বিস্তারিত` (`/products/:slug`) — উপাদান ০১ (`ছবি`), ০২ (`বিবরণ`) ও ০৩ (`করণীয়`), ফিচার `A02` ডেমো, সেবা `catalog.detail` (`getProductBySlug`) ও `measurement.template` (`getMeasurementTemplate`)। `ProductsPage`, `FabricsPage`, `PricingPage` ও অন্য কোনো রুট বা ড্যাশবোর্ড ফাইল বদলানো হয়নি।

## ২. আগের সংস্করণ / নতুন সংস্করণ
- **আগের সংস্করণ (`ProductDetailPage`):** পুরোনো `GarmentArt` SVG ব্যবহৃত হচ্ছিল, বড় ছবির প্রিভিউ মোডাল ছিল না, `মাপের-ছক.json` থেকে আবশ্যিক/ঐচ্ছিক মাপের তালিকা দেখানো হচ্ছিল না, মাপ দেওয়ার অনুমোদিত ২টি পদ্ধতির স্পষ্ট উল্লেখ ছিল না, এবং `getProductBySlug` ত্রুটিতে কোনো ত্রুটি/পুনঃচেষ্টা UI ছিল না।
- **নতুন সংস্করণ (`ProductDetailPageSection`):**
  - `০১-ছবি`: `পণ্যের-ছবি.png`-এর অনুমোদিত ঘর (`P1`→পাঞ্জাবি, `P2`→জুব্বা, `P3`→পায়জামা) এবং অনুমোদিত ঘর না থাকা পণ্যে (`P4` ও ভিন্ন রঙ) ভুল ছবি না দেখিয়ে `ছবি আসছে` ফলব্যাক ও রঙের নমুনা; অনুমোদিত ছবির জন্য কিবোর্ড-সহায়ক (`Esc` বন্ধ ও ফোকাস ফেরত) `বড় করে দেখুন` মোডাল।
  - `০২-বিবরণ`: কোড, ধরন, রংয়ের নমুনা, উপাদান (নমুনা), ফিট, কাপড় ছাড়া আলাদা সেলাই মজুরি (`নমুনা-তথ্য.json`), আনুমানিক কাপড় ও সময়, এবং `মাপের-ছক.json` থেকে উক্ত পোশাকের আবশ্যিক ও ঐচ্ছিক মাপের তালিকা।
  - `০৩-করণীয়`: `নিজের মাপে বানান` (অপ্রকাশিত পণ্যে `বন্ধ — অর্ডার অযোগ্য`), `কাপড়ের ক্যাটালগ দেখুন`, `মাপের নির্দেশিকা`, `L05` (বাসায় গিয়ে মাপ) ছাড়া কেবল ২টি অনুমোদিত মাপ পদ্ধতি (অনলাইনে নিজে অথবা দোকানে এসে), এবং পরিষ্কার লোডিং/৪০৪/ত্রুটি-পুনঃচেষ্টা UI।

## ৩. পরিবর্তিত ফাইল ও যুক্তি
- `src/components/catalog/productDetailHelpers.ts` (নতুন): অনুমোদিত sprite/ফলব্যাক, স্লাগ পরিষ্কার, অর্ডার গার্ড, `custom-order` লিংক, `মাপের-ছক.json` চেকলিস্ট ও ২টি অনুমোদিত মাপ পদ্ধতি।
- `src/components/catalog/ProductDetailPageSection.tsx` (নতুন): `০১-ছবি`, `০২-বিবরণ`, `০৩-করণীয়` সম্পূর্ণ বাস্তবায়ন ও কিবোর্ড-বান্ধব জুম মোডাল।
- `src/pages/CatalogPages.tsx`: কেবল `ProductDetailPage` এক্সপোর্টকে `ProductDetailPageSection`-এ ডেলিগেট করা হয়েছে; `ProductsPage`, `FabricsPage` ও `PricingPage` অপরিবর্তিত।
- `src/adapters/mock/MockTailorAdapter.ts`: `getProductBySlug`-এ `await this.maybeDelayOrFail();` যুক্ত করা হয়েছে (১ লাইন) যাতে `NETWORK` ত্রুটি ও পুনঃচেষ্টা যাচাইযোগ্য হয়।
- `src/components/catalog/__tests__/productDetailPage.test.ts` (নতুন): ৬টি ইউনিট ও সেবা ত্রুটি পরীক্ষা।
- `docs/handoff/02-পোশাকের-বিস্তারিত-report.md`, `docs/handoff/STATUS.md`, `README.md`: হ্যান্ডঅফ খাতা, রিপোর্ট ও কমিট ইতিহাস হালনাগাদ।

## ৪. কমান্ড এবং পরিবেশ
- `npm run lint` (`tsc --noEmit` strict)
- `npm run build` (`vite build`)
- `npx tsx src/components/catalog/__tests__/productDetailPage.test.ts`
- `npx tsx src/components/catalog/__tests__/productsPage.test.ts`
- `npx tsx src/components/home/__tests__/homePage.test.ts`
- `npx tsx src/components/shell/__tests__/layoutShell.test.ts`
- `npx tsx src/adapters/__tests__/adapter.contract.test.ts`
- `grep -rnIE 'localStorage|sessionStorage|\bfetch\(' src/components src/pages`

## ৫. পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ
| পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ |
| :--- | :--- | :--- | :--- | :--- |
| বিল্ড ও টাইপচেক | কোনো ত্রুটি ছাড়াই সম্পন্ন | `vite build` ও `tsc --noEmit` পাস | সফল | টুল আউটপুট সফল |
| `০১-ছবি` (অনুমোদিত ঘর ও ফলব্যাক) | `P1/P2/P3` নিজস্ব ঘর ও `P4`-এ `null` (`ছবি আসছে`) | সব শর্ত পাস | সফল | `productDetailPage.test.ts` PASS |
| `০২-বিবরণ` (`মাপের-ছক.json` ও মজুরি) | পাঞ্জাবি ৩+৫, জুব্বা ৩+৪, পায়জামা ৩+২ মাপ; মজুরি ৮০০/১৪০০/৪০০৳ | সব শর্ত পাস | সফল | `productDetailPage.test.ts` PASS |
| `০৩-করণীয়` (`L05` বাদ ও অর্ডার গার্ড) | কেবল `online` ও `shop` পদ্ধতি; বন্ধ পণ্যে অর্ডার অযোগ্য | সব শর্ত পাস | সফল | `productDetailPage.test.ts` PASS |
| ৪০৪ ও `NETWORK` ত্রুটি | অস্তিত্বহীন স্লাগে `null`; ত্রুটিতে `ServiceError('NETWORK')` | সব শর্ত পাস | সফল | `productDetailPage.test.ts` PASS |
| পূর্ববর্তী রিগ্রেশন পরীক্ষা | সব পূর্ববর্তী পরীক্ষা অক্ষুণ্ণ | ক্যাটালগ ৫/৫, হোম ৭/৭, শেল ৬/৬, অ্যাডাপ্টার ১১/১১ পাস | সফল | সব PASS |
| UI-তে সরাসরি `fetch`/`localStorage` | শূন্য কোড ব্যবহার | ০ ব্যবহার (শুধু একটি নিষেধাজ্ঞা-মন্তব্য লাইন ম্যাচ হয়েছে) | সফল | grep CLEAN |
| ৩৬০/৭৬৮/১৪৪০ px ব্রাউজার ও স্ক্রিনশট | ওভারফ্লো নেই ও `Esc` ফোকাস ফেরত | এই টার্মিনালে স্বয়ংক্রিয় ব্রাউজার রান নেই | চালানো হয়নি | রেসপন্সিবল `md:/sm:` ও `keydown` হ্যান্ডলার যুক্ত |

## ৬. মোবাইল ও ডেস্কটপের প্রমাণ
- স্বয়ংক্রিয় স্ক্রিনশট এই পরিবেশে ক্যাপচার করা যায়নি।
- মোবাইলে (`< md`) এক কলামে ছবি → বিবরণ → করণীয় → মাপের তালিকা; ডেস্কটপে (`md:`) ২ কলাম গ্রিড; জুম মোডালে `max-h-[75vh]` ও ন্যূনতম `৪৪px` স্পর্শক্ষেত্র।

## ৭. বাকি ত্রুটি ও পূর্বাবস্থায় ফেরার উপায়
- AI Studio Build কন্টেইনার Vite রানটাইম-নির্ভর হওয়ায় Next.js App Router স্থানান্তর গাইড `ARCHITECTURE.md`-এ রাখা হয়েছে; এই ধাপে কোনো ফ্রেমওয়ার্ক বদলানো হয়নি।
- পূর্বাবস্থায় ফেরার উপায়: GitHub-এ আগের কমিটে রিসেট অথবা `src/components/catalog/{productDetailHelpers.ts,ProductDetailPageSection.tsx,__tests__/productDetailPage.test.ts}` সরিয়ে `CatalogPages.tsx`-এর `ProductDetailPage` ফিরিয়ে আনা।

## ৮. পরবর্তী অনুমোদিত ধাপ
- প্রস্তাবিত কমিট মেসেজ: `feat(catalog): implement product detail view with approved sprite fallback, measurement checklist, and zoom modal (02-পোশাকের-বিস্তারিত)`
- পরবর্তী একক ধাপ: `০৩-ক্যাটালগ / ০৩-কাপড়ের-ক্যাটালগ` (`/fabrics`) অথবা `০৩-ক্যাটালগ / ০৪-মজুরির-তালিকা` (`/pricing`)।
