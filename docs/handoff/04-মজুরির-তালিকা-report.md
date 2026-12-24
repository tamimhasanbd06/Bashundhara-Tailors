# কাজের রিপোর্ট — ০৩-ক্যাটালগ / ০৪-মজুরির-তালিকা ও শাখা/হটলাইন পরিচিতি

## ১. ধাপ ও নির্বাচিত ফিচার
`২-ফ্রন্টএন্ড/০৩-ক্যাটালগ/০৪-মজুরির-তালিকা` (`/pricing` — উপাদান `০১-তালিকা` ও `০২-হিসাব`, ফিচার `A02` ডেমো, সেবা `listProducts`) এবং অনুমোদিত যোগাযোগ/ঠিকানা/ফুটার স্লটে (`০১-সাইটের-আবরণ` ফুটার ও `১০-দোকানের-ঠিকানা`) বসুন্ধরা ফেব্রিক্স অ্যান্ড টেইলার্স-এর ৩টি শাখা, হটলাইন ও পরিচিতি যুক্ত। **`J06` মাল্টি-ব্রাঞ্চ গুদাম/ক্যাশ চালু করা হয়নি**, এবং `নমুনা-তথ্য.json`-এর দাম/রসিদ/seed অপরিবর্তিত।

## ২. আগের সংস্করণ / নতুন সংস্করণ
- **আগের সংস্করণ (`PricingPage`):** সরাসরি `CatalogPages.tsx`-এ ইনলাইন ছিল, বাংলা/ইংরেজি ভুল পরিমাণ বা শূন্য/দশমিকের ভ্যালিডেশন ছিল না, `listProducts` ত্রুটি/পুনঃচেষ্টা UI ছিল না, এবং শাখা ও হটলাইন পরিচিতি ফুটার/হোমপেজের `১০-দোকানের-ঠিকানা`-য় ছিল না।
- **নতুন সংস্করণ:**
  - `০৪-মজুরির-তালিকা` (`PricingPageSection`): রেসপন্সিবল স্ক্রল টেবিল, `নমুনা-তথ্য.json` একক উৎসের মজুরি (`MoneyText`), বাংলা/ইংরেজি পূর্ণসংখ্যা যাচাই (`১–৯৯`), পায়জামায় এমব্রয়ডারি বন্ধ (`প্রযোজ্য নয়`), আলাদা কাপড়/মজুরি নোট, `L05` বাদ দিয়ে ২টি অনুমোদিত মাপ পদ্ধতি, যাচাইসাপেক্ষ ১ বছর ফ্রি অল্টারেশন/রিপ্লেসমেন্ট নীতি নোট, এবং লোডিং/খালি/ত্রুটি-পুনঃচেষ্টা UI।
  - `src/data/brandDirectory.ts`, `SiteFooter.tsx`, `HomePage.tsx` (`১০-দোকানের-ঠিকানা`): ৩টি শাখার নাম, ঠিকানা, `tel:` হটলাইন (`০১৩০২-৫৪৭০৩৮`, `০১৭২১-৮৩৯৮৭৩`, `০১৮৪১-৬৭০৫২২`), প্রতিষ্ঠানের পূর্ণ বাংলা/ইংরেজি নাম, কাস্টম টেইলারিং পরিচিতি, `অফিসিয়াল Facebook Page (লিঙ্ক যাচাইসাপেক্ষ)` এবং যাচাইসাপেক্ষ ১ বছর অল্টারেশন নীতি নোট।

## ৩. পরিবর্তিত ফাইল ও যুক্তি
- `src/data/brandDirectory.ts` (নতুন): শাখা, হটলাইন, ব্র্যান্ড নাম, টেইলারিং পরিধি, Facebook Page ও অল্টারেশন নীতি নোটের একক ফ্রেমওয়ার্ক-নিরপেক্ষ উৎস।
- `src/components/catalog/pricingHelpers.ts` (নতুন): পরিমাণ পার্স/ভ্যালিডেশন, এমব্রয়ডারি ও মজুরি হিসাব, এবং নীতি নোট (`L05` বাদ)।
- `src/components/catalog/PricingPageSection.tsx` (নতুন): `০১-তালিকা`, `০২-হিসাব` ও নীতি নোট।
- `src/pages/CatalogPages.tsx`: শুধু `PricingPage` ডেলিগেট করে অব্যবহৃত ইমপোর্ট পরিষ্কার করা হয়েছে।
- `src/components/shell/SiteFooter.tsx`: ফুটারের নির্ধারিত পরিচিতি ব্যান্ডে ৩টি শাখা, হটলাইন ও নীতি নোট যুক্ত (`getVisibleFooterContacts` অপরিবর্তিত)।
- `src/pages/HomePage.tsx`: কেবল `১০ • দোকানের ঠিকানা` সেকশনে ৩টি শাখা, হটলাইন ও পরিচিতি যুক্ত (অন্যান্য ১০টি সেকশন ও `buildHomeFaqs` অপরিবর্তিত)।
- `src/components/catalog/__tests__/pricingPage.test.ts` (নতুন): ৬টি ইউনিট ও সেবা ত্রুটি পরীক্ষা।
- `docs/handoff/04-মজুরির-তালিকা-report.md`, `docs/handoff/STATUS.md`, `README.md`: হ্যান্ডঅফ খাতা, রিপোর্ট ও কমিট ইতিহাস হালনাগাদ।

## ৪. কমান্ড এবং পরিবেশ
- `npm run lint` (`tsc --noEmit` strict)
- `npm run build` (`vite build`)
- `npx tsx src/components/catalog/__tests__/pricingPage.test.ts`
- `npx tsx src/components/catalog/__tests__/fabricsPage.test.ts`
- `npx tsx src/components/catalog/__tests__/productDetailPage.test.ts`
- `npx tsx src/components/catalog/__tests__/productsPage.test.ts`
- `npx tsx src/components/home/__tests__/homePage.test.ts`
- `npx tsx src/components/shell/__tests__/layoutShell.test.ts`
- `npx tsx src/adapters/__tests__/adapter.contract.test.ts`
- `grep -rnIE 'localStorage|sessionStorage|\bfetch\(' src/components src/pages src/data`

## ৫. পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ
| পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ |
| :--- | :--- | :--- | :--- | :--- |
| বিল্ড ও টাইপচেক | কোনো ত্রুটি ছাড়াই সম্পন্ন | `vite build` ও `tsc --noEmit` পাস | সফল | টুল আউটপুট সফল |
| `০১-তালিকা` (`নমুনা-তথ্য.json`) | পাঞ্জাবি ৮০০, জুব্বা ১৪০০, পায়জামা ৪০০৳ | সব শর্ত পাস | সফল | `pricingPage.test.ts` PASS |
| `০২-হিসাব` (বাংলা/ইংরেজি ভ্যালিডেশন ও গণনা) | অবৈধ মান প্রত্যাখ্যান; পায়জামায় এমব্রয়ডারি ০ | সব শর্ত পাস | সফল | `pricingPage.test.ts` PASS |
| নীতি নোট (`L05` বাদ ও অল্টারেশন) | কেবল অনলাইন/দোকান; ১ বছর যাচাইসাপেক্ষ নোট | সব শর্ত পাস | সফল | `pricingPage.test.ts` PASS |
| শাখা ও হটলাইন তালিকা (`J06` নয়) | ৩টি শাখা, সঠিক হটলাইন ও `tel:` লিংক | সব শর্ত পাস | সফল | `pricingPage.test.ts` PASS |
| `listProducts` ত্রুটি ও রিগ্রেশন | `NETWORK` ধরা পড়ে; আগের সব পরীক্ষা পাস | কাপড় ৬/৬, বিস্তারিত ৬/৬, ক্যাটালগ ৫/৫, হোম ৭/৭, শেল ৬/৬, অ্যাডাপ্টার ১১/১১ | সফল | সব PASS |
| UI/data-তে `fetch`/`localStorage` | শূন্য কোড ব্যবহার | ০ ব্যবহার (শুধু নিষেধাজ্ঞা মন্তব্য ম্যাচ) | সফল | grep CLEAN |
| ৩৬০/৭৬৮/১৪৪০ px ব্রাউজার রান | ওভারফ্লো নেই | এই টার্মিনালে স্বয়ংক্রিয় ব্রাউজার রান নেই | চালানো হয়নি | `overflow-x-auto` টেবিল ও `md:/lg:` গ্রিড যুক্ত |

## ৬. মোবাইল ও ডেস্কটপের প্রমাণ
- স্বয়ংক্রিয় স্ক্রিনশট এই পরিবেশে ক্যাপচার করা যায়নি।
- মজুরির টেবিলে `overflow-x-auto` + `min-w-[640px]`; হিসাব ও নীতি নোট মোবাইলে ১ কলাম ও ডেস্কটপে (`lg:`) ২ কলাম; ফুটার ও `১০-দোকানের-ঠিকানা` শাখা কার্ড মোবাইলে ১ কলাম ও ডেস্কটপে (`md:`) ৩ কলাম।

## ৭. বাকি ত্রুটি ও পূর্বাবস্থায় ফেরার উপায়
- অফিসিয়াল Facebook Page-এর চূড়ান্ত URL সরবরাহ করা হয়নি, তাই অনুমান না করে `লিঙ্ক যাচাইসাপেক্ষ` হিসেবে দেখানো হয়েছে।
- AI Studio Build কন্টেইনার Vite-নির্ভর হওয়ায় Next.js App Router স্থানান্তর গাইড `ARCHITECTURE.md`-এ রাখা হয়েছে।
- পূর্বাবস্থায় ফেরার উপায়: GitHub-এ আগের কমিটে রিসেট অথবা `brandDirectory.ts`, `pricingHelpers.ts`, `PricingPageSection.tsx` ও `pricingPage.test.ts` সরিয়ে আগের `CatalogPages.tsx`, `SiteFooter.tsx` ও `HomePage.tsx` ফিরিয়ে আনা।

## ৮. পরবর্তী অনুমোদিত ধাপ
- প্রস্তাবিত কমিট মেসেজ: `feat(catalog,brand): implement pricing calculator and add Bashundhara branch directory and hotlines to footer and home address (04-মজুরির-তালিকা)`
- পরবর্তী একক ধাপ: `০৩-ক্যাটালগ` সম্পূর্ণ সম্পন্ন; পরবর্তী ধাপ `০৪-কাস্টম-অর্ডার`।
