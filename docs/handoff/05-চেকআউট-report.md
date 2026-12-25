# কাজের রিপোর্ট — ০৫-চেকআউট

## ১. ধাপ ও নির্বাচিত ফিচার
`২-ফ্রন্টএন্ড/০৫-চেকআউট` (`/cart`, `/checkout`, `/confirmation`, `/track-order` — উপাদান: পোশাকের সারি ও সারাংশ, যোগাযোগ ও ডেলিভারি, চাহিদার তারিখ, কোটেশন, অনুমোদন ও জমা, নিশ্চিতকরণ ফলাফল, অর্ডার যাচাই ও অগ্রগতি; সেবা: `previewQuote`, `removeFromCart`, `submitOrderRequest`, `trackOrder`)। **`L05` (বাসায় গিয়ে মাপ) সম্পূর্ণ বাদ**; মাপ দেওয়ার অনুমোদিত পথ কেবল অনলাইনে নিজে বা দোকানে এসে।

## ২. আগের সংস্করণ / নতুন সংস্করণ
- **আগের সংস্করণ:** চারটি পেজই `src/pages/CheckoutPages.tsx`-এ ইনলাইন ছিল; `previewQuote`/`removeFromCart`/`trackOrder`-এর ত্রুটি ও পুনঃচেষ্টা UI, ফিল্ড-ভিত্তিক ভ্যালিডেশন, `track-order`-এ কোটেশন কোড (`Q-x`) যাচাইয়ের ইঙ্গিত/ভ্যালিডেশন, `confirmation`-এ অ্যাক্সেসিবল কপি স্ট্যাটাস ও খালি অর্ডার আইডি ফলব্যাক ছিল না।
- **নতুন সংস্করণ:**
  - `src/components/checkout/checkoutHelpers.ts`: বিশুদ্ধ সহায়ক ফাংশন (সারির মোট হিসাব, `L05`-মুক্ত মাপের লেবেল, ডেলিভারি অপশন, বাংলা/ইংরেজি মোবাইল ও তারিখের ফিল্ড ভ্যালিডেশন, অর্ডার অনুসন্ধান যাচাই)।
  - `src/components/checkout/CartPageSection.tsx`: লোডিং/খালি/ত্রুটি-পুনঃচেষ্টা UI, কাপড়ের নোট/মাপের সংস্করণ/রেফারেন্স ছবি প্রদর্শন, নিরাপদ মুছে ফেলা (`removeFromCart`) এবং ডেলিভারি ছাড়া মোট।
  - `src/components/checkout/CheckoutPageSection.tsx`: ফিল্ড-ভিত্তিক ত্রুটি (`role="alert"`, `aria-invalid`), বাংলা/ইংরেজি মোবাইল নম্বর নরমালাইজেশন, `idempotencyKey` ভিত্তিক ডাবল-সাবমিট প্রতিরোধ, `previewQuote` ত্রুটি/পুনঃচেষ্টা UI এবং নমুনা ডেলিভারি ফি (`৳ ১২০`) ও অ-পরিশোধিত অনুরোধের স্পষ্ট নোট।
  - `src/components/checkout/ConfirmationPageSection.tsx`: `অনুরোধ প্রাপ্ত` (এখনো `পরিশোধিত` নয়) বার্তা, অ্যাক্সেসিবল কপি বাটন (`aria-live="polite"`), কপি ব্যর্থতার ফলব্যাক ও খালি অর্ডার নম্বর গার্ড।
  - `src/components/checkout/TrackOrderPageSection.tsx`: `Q-কোড`/মোবাইল শেষ ৪ অঙ্ক ভ্যালিডেশন, লোডিং ও ত্রুটি অবস্থা, গ্রাহক ডেটা বিচ্ছিন্নতা নোট এবং মোট/পরিশোধিত/বাকি ও পিসভিত্তিক অগ্রগতি প্রদর্শন।
  - `src/pages/CheckoutPages.tsx`: চারটি রুটকে মডুলার সেকশন কম্পোনেন্টে ডেলিগেট করে পরিষ্কার করা হয়েছে।

## ৩. পরিবর্তিত ফাইল ও যুক্তি
- `src/components/checkout/checkoutHelpers.ts` (নতুন): বিশুদ্ধ হিসাব, `L05`-মুক্ত লেবেল ও ভ্যালিডেশন লজিক।
- `src/components/checkout/CartPageSection.tsx` (নতুন): `/cart` পেজ সেকশন।
- `src/components/checkout/CheckoutPageSection.tsx` (নতুন): `/checkout` পেজ সেকশন।
- `src/components/checkout/ConfirmationPageSection.tsx` (নতুন): `/confirmation` পেজ সেকশন।
- `src/components/checkout/TrackOrderPageSection.tsx` (নতুন): `/track-order` পেজ সেকশন।
- `src/pages/CheckoutPages.tsx`: ইনলাইন কোড সরিয়ে ৪টি সেকশন কম্পোনেন্টে ডেলিগেট।
- `src/components/checkout/__tests__/checkout.test.ts` (নতুন): ৬টি ইউনিট ও `MockTailorAdapter` ইন্টিগ্রেশন পরীক্ষা।
- `docs/handoff/05-চেকআউট-report.md`, `docs/handoff/STATUS.md`, `README.md`: রিপোর্ট, হ্যান্ডঅফ খাতা ও কমিট ইতিহাস হালনাগাদ।

## ৪. কমান্ড এবং পরিবেশ
- `npm run lint` (`tsc --noEmit`)
- `npm run build` (`vite build`)
- `npx tsx src/components/checkout/__tests__/checkout.test.ts`
- `npx tsx src/components/custom-order/__tests__/customOrder.test.ts`
- `npx tsx src/components/catalog/__tests__/pricingPage.test.ts`
- `npx tsx src/adapters/__tests__/adapter.contract.test.ts`
- `grep -rnIE 'localStorage|sessionStorage|\bfetch\(' src/components/checkout src/pages/CheckoutPages.tsx`

## ৫. পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ
| পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ |
| :--- | :--- | :--- | :--- | :--- |
| বিল্ড ও টাইপচেক | কোনো ত্রুটি ছাড়াই সম্পন্ন | `vite build` ও `tsc --noEmit` পাস | সফল | টুল আউটপুট সফল |
| চেকআউট ইউনিট ও সংযোগ পরীক্ষা | ৬/৬ পাস (হিসাব, `L05` বাদ, ডেলিভারি ফি, ভ্যালিডেশন, ডাবল-সাবমিট, বিচ্ছিন্নতা) | ৬/৬ পাস | সফল | `checkout.test.ts` PASS |
| রিগ্রেশন পরীক্ষা | আগের পরীক্ষাগুলো পাস | কাস্টম অর্ডার ৭/৭, মজুরি/শাখা ৬/৬, অ্যাডাপ্টার ১১/১১ পাস | সফল | সব PASS |
| UI-তে সরাসরি `fetch`/`localStorage` | শূন্য কোড ব্যবহার | ০ ব্যবহার (শুধু নিষেধাজ্ঞা মন্তব্য) | সফল | grep CLEAN |
| ৩৬০/৭৬৮/১৪৪০ px ব্রাউজার রান | ওভারফ্লো নেই | এই টার্মিনালে স্বয়ংক্রিয় ব্রাউজার রান নেই | চালানো হয়নি | রেসপন্সিভ `sm:/lg:` গ্রিড ব্যবহৃত |

## ৬. মোবাইল ও ডেস্কটপের প্রমাণ
- স্বয়ংক্রিয় স্ক্রিনশট এই পরিবেশে ক্যাপচার করা যায়নি।
- ব্যাগ ও চেকআউট পেজ মোবাইলে ১ কলাম ও ডেস্কটপে (`lg:`) ৩ কলাম (বামে ফর্ম/তালিকা + ডানে sticky সারাংশ/কোটেশন); অর্ডার অনুসন্ধান ফর্ম মোবাইলে ১ কলাম ও `sm:`-এ ৩ কলাম।

## ৭. বাকি ত্রুটি ও পূর্বাবস্থায় ফেরার উপায়
- AI Studio Build কন্টেইনার Vite-নির্ভর হওয়ায় বাইরে প্রোডাকশন বিল্ডের জন্য Next.js App Router স্থানান্তর গাইড `ARCHITECTURE.md`-এ রাখা হয়েছে।
- কোনো বাস্তব পেমেন্ট গেটওয়ে বা ডাটাবেজ যুক্ত নয়; সব তথ্য `নমুনা-তথ্য.json`, `মাপের-ছক.json` ও `MockTailorAdapter` থেকে আসে।
- পূর্বাবস্থায় ফেরার উপায়: GitHub-এ আগের কমিটে রিসেট অথবা `src/pages/CheckoutPages.tsx` আগের ইনলাইন সংস্করণে ফিরিয়ে `src/components/checkout/` সরানো।

## ৮. পরবর্তী অনুমোদিত ধাপ
- প্রস্তাবিত কমিট মেসেজ: `feat(checkout): modularize cart, checkout, confirmation, and order tracking with validation and isolation tests (05-চেকআউট)`
- পরবর্তী একক ধাপ: `০৬-অ্যাকাউন্ট` (`src/pages/LoginPage.tsx` ও `src/pages/AccountPage.tsx`)।
