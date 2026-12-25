# কাজের রিপোর্ট — ০৪-কাস্টম-অর্ডার

## ১. ধাপ ও নির্বাচিত ফিচার
`২-ফ্রন্টএন্ড/০৪-কাস্টম-অর্ডার` (`/custom-order`, `/measure`, `/measurement-guide` — উপাদান: পরিধানকারী ও পোশাক, কাপড়ের উৎস, নকশা বাছাই, রেফারেন্স ছবি ও নোট, সংক্ষিপ্ত বিল, মাপ প্রদানের পদ্ধতি, মাপের ফর্ম ও নির্দেশিকা; সেবা: `listProducts`, `listFabrics`, `listWearers`, `getDesignOptions`, `getMeasurementTemplate`, `listMeasurements`, `addToCart`)। **`L05` (বাসায় গিয়ে মাপ) সম্পূর্ণ বাদ**; অনুমোদিত পথ কেবল ২টি: অনলাইনে নিজে (আগের বা নতুন মাপ) এবং সরাসরি দোকানে এসে।

## ২. আগের সংস্করণ / নতুন সংস্করণ
- **আগের সংস্করণ:** `src/pages/CustomOrderPages.tsx`-এ তিনটি পেজই ইনলাইন ছিল; কাপড়ের স্টক/প্রকাশনা যাচাই, ছবির খালি/বড় ফাইল ভ্যালিডেশন, মাপের সীমা (`minIn`–`maxIn`) ও একক-ভিত্তিক ফিল্ড ত্রুটি, লোডিং/ত্রুটি-পুনঃচেষ্টা UI এবং সংস্করণ নির্বাচন ছিল না।
- **নতুন সংস্করণ:**
  - `src/components/custom-order/customOrderHelpers.ts`: বিশুদ্ধ সহায়ক ফাংশন (কাপড় নির্বাচনযোগ্যতা, ছবির ধরন/আকার যাচাই, মজুরি/কাপড়/বাড়তি কাজের হিসাব, ইঞ্চি ↔ সেমি রূপান্তর, বাংলা/ইংরেজি সংখ্যা ও সীমা ভ্যালিডেশন, `APPROVED_CUSTOM_ORDER_MODES`)।
  - `src/components/custom-order/CustomOrderPageSection.tsx`: URL query (`productId`, `fabricId`, `source`) সিঙ্ক, পোশাক বদলালে পুরনো মাপ/নকশা রিসেট, পণ্যের স্প্রাইট টাইল (`ProductSpriteTile`), স্টকহীন কাপড় বন্ধ, রেফারেন্স ছবি প্রিভিউ ও মুছে ফেলা, এবং সংক্ষিপ্ত বিল।
  - `src/components/custom-order/MeasurePageSection.tsx`: ২টি অনুমোদিত পদ্ধতি (`L05` বাদ), আগের মাপের সংস্করণ নির্বাচন, ইঞ্চি ↔ সেমি টগল ও ফিল্ড-ভিত্তিক ত্রুটি, লোডিং/ত্রুটি-পুনঃচেষ্টা UI এবং `tailorService.addToCart`-এর মাধ্যমে ব্যাগে যোগ।
  - `src/components/custom-order/MeasurementGuidePageSection.tsx`: পোশাকের ধরন ট্যাব (`panjabi`, `jubba`, `pajama`), ইঞ্চি ↔ সেমি টগল এবং `মাপের-ছক.json`-ভিত্তিক নির্দেশিকা।
  - `src/pages/CustomOrderPages.tsx`: তিনটি রুটকে সংশ্লিষ্ট মডুলার সেকশন কম্পোনেন্টে ডেলিগেট করে পরিষ্কার করা হয়েছে।

## ৩. পরিবর্তিত ফাইল ও যুক্তি
- `src/pages/CustomOrderPages.tsx`: ইনলাইন কোড সরিয়ে `CustomOrderPageSection`, `MeasurementGuidePageSection` ও `MeasurePageSection`-এ ডেলিগেট।
- `src/components/custom-order/CustomOrderPageSection.tsx`: URL প্যারামিটার দিয়ে পোশাক বদলালে পুরনো `measurementValues` ও ভিন্ন ক্যাটাগরির `design` রিসেট।
- `src/components/custom-order/__tests__/customOrder.test.ts` (নতুন): ৭টি ইউনিট ও অ্যাডাপ্টার সংযোগ পরীক্ষা।
- `docs/handoff/04-কাস্টম-অর্ডার-report.md` ও `docs/handoff/STATUS.md`: কাজের রিপোর্ট ও অগ্রগতির খাতা হালনাগাদ।

## ৪. কমান্ড এবং পরিবেশ
- `npm run lint` (`tsc --noEmit`)
- `npm run build` (`vite build`)
- `npx tsx src/components/custom-order/__tests__/customOrder.test.ts`
- `npx tsx src/components/catalog/__tests__/pricingPage.test.ts`
- `npx tsx src/adapters/__tests__/adapter.contract.test.ts`
- `grep -rnIE 'localStorage|sessionStorage|\bfetch\(' src/components/custom-order src/pages/CustomOrderPages.tsx`

## ৫. পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ
| পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ |
| :--- | :--- | :--- | :--- | :--- |
| বিল্ড ও টাইপচেক | কোনো ত্রুটি ছাড়াই সম্পন্ন | `vite build` ও `tsc --noEmit` পাস | সফল | টুল আউটপুট সফল |
| কাস্টম অর্ডার ইউনিট ও সংযোগ পরীক্ষা | ৭/৭ পাস (`L05` বাদ, স্টক, ছবি, হিসাব, একক, ভ্যালিডেশন, ব্যাগে যোগ) | ৭/৭ পাস | সফল | `customOrder.test.ts` PASS |
| রিগ্রেশন পরীক্ষা | আগের পরীক্ষাগুলো পাস | মজুরি/শাখা ৬/৬ ও অ্যাডাপ্টার ১১/১১ পাস | সফল | `pricingPage.test.ts`, `adapter.contract.test.ts` PASS |
| UI-তে সরাসরি `fetch`/`localStorage` | শূন্য কোড ব্যবহার | ০ ব্যবহার (শুধু নিষেধাজ্ঞা মন্তব্য) | সফল | grep CLEAN |
| ৩৬০/৭৬৮/১৪৪০ px ব্রাউজার রান | ওভারফ্লো নেই | এই টার্মিনালে স্বয়ংক্রিয় ব্রাউজার রান নেই | চালানো হয়নি | রেসপন্সিভ গ্রিড (`sm:/lg:`) ব্যবহৃত |

## ৬. মোবাইল ও ডেস্কটপের প্রমাণ
- স্বয়ংক্রিয় স্ক্রিনশট এই পরিবেশে ক্যাপচার করা যায়নি।
- কাস্টম অর্ডার পেজ মোবাইলে ১ কলাম ও ডেস্কটপে (`lg:`) ৩ কলাম (বামে ২ কলাম ফর্ম + ডানে sticky বিল); মাপের পদ্ধতি ও ছক মোবাইলে ১ কলাম ও `sm:`/`md:`-এ ২–৩ কলাম।

## ৭. বাকি ত্রুটি ও পূর্বাবস্থায় ফেরার উপায়
- AI Studio Build কন্টেইনার Vite-নির্ভর হওয়ায় বাইরে প্রোডাকশন বিল্ডের জন্য Next.js App Router স্থানান্তর গাইড `ARCHITECTURE.md`-এ আছে।
- পূর্বাবস্থায় ফেরার উপায়: GitHub-এ আগের কমিটে রিসেট অথবা `src/pages/CustomOrderPages.tsx` আগের ইনলাইন সংস্করণে ফিরিয়ে `src/components/custom-order/` সরানো।

## ৮. পরবর্তী অনুমোদিত ধাপ
- প্রস্তাবিত কমিট মেসেজ: `feat(custom-order): modularize custom order, measure, and guide pages with validation and tests (04-কাস্টম-অর্ডার)`
- পরবর্তী একক ধাপ: `০৫-চেকআউট` (`src/pages/CheckoutPages.tsx`)।
