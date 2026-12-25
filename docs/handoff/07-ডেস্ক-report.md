# কাজের রিপোর্ট — ০৭-ডেস্ক

## ১. ধাপ ও নির্বাচিত ফিচার
`২-ফ্রন্টএন্ড/০৭-ডেস্ক` (`/desk` — উপাদান: সারাংশ কার্ড, অর্ডার অনুসন্ধান ও অবস্থা ছাঁকনি, পিসভিত্তিক কাজ এগিয়ে নেওয়া, টাকা গ্রহণ ও অতিরিক্ত জমা প্রতিরোধ, কাপড়ের রোল ও বিক্রয়যোগ্য গজ, ক্রেতার নিজস্ব কাপড়ের হেফাজত, সরবরাহকারী তালিকা; সেবা: `getDeskSummary`, `listAllOrders`, `advancePieceStatus`, `recordPayment`, `listRolls`, `listCustody`, `listSuppliers`)। কোনো বাস্তব ডাটাবেজ বা ব্যাকএন্ড নেই এবং **`L05` (বাসায় গিয়ে মাপ) সম্পূর্ণ বাদ**।

## ২. আগের সংস্করণ / নতুন সংস্করণ
- **আগের সংস্করণ:** `src/pages/DeskPage.tsx`-এ সব কোড একক ফাইলে ইনলাইন ছিল; `loadDesk` `useCallback`-এ `payOrderId` ডিপেনডেন্সির কারণে অনাকাঙ্ক্ষিত রি-ফেচ ঝুঁকি ছিল, অর্ডার অনুসন্ধান ও অবস্থা ছাঁকনি ছিল না, এবং টাকা গ্রহণে বাংলা/ইংরেজি অঙ্ক ও অতিরিক্ত জমার ইনলাইন পূর্ব-যাচাই আলাদা মডিউলে ছিল না।
- **নতুন সংস্করণ:**
  - `src/components/desk/deskHelpers.ts`: বিশুদ্ধ সহায়ক ফাংশন (`PIECE_STATUS_OPTIONS`, `PAYMENT_METHODS`, `DESK_ORDER_STATE_FILTERS`, ভূমিকাভিত্তিক `getDeskPermissions(role)`, `computeAvailableRollYards(roll)`, বাংলা/ইংরেজি অঙ্ক সমর্থিত ও অতিরিক্ত জমা প্রতিরোধী `validatePaymentInput`, `filterDeskOrders`, এবং `L05`-মুক্ত `getPieceMeasurementModeNoteBn`)।
  - `src/components/desk/DeskPageSection.tsx`: মডুলার `/desk` UI—RBAC গার্ড, অর্ডার অনুসন্ধান ও অবস্থা ছাঁকনি (শূন্য ফলে ফিল্টার রিসেট), লোডিং স্কেলেটন ও ত্রুটি/পুনঃচেষ্টা UI, `MoneyText`, `DemoNotice`, `role="tabpanel"` অ্যাক্সেসিবিলিটি, `overflow-x-auto` টেবিল (`min-w-[680px]` / `min-w-[640px]`), ক্রেতার হেফাজত কাপড় (`custody`) ও দোকানের রোল সম্পূর্ণ পৃথক, এবং `loadDesk`-এ `payOrderId` ডিপেনডেন্সি সরিয়ে ফাংশনাল `setPayOrderId` আপডেট।
  - `src/pages/DeskPage.tsx`: `DeskPageSection`-এ ডেলিগেট করা পাতলা রুট র‍্যাপার।

## ৩. পরিবর্তিত ফাইল ও যুক্তি
- `src/components/desk/deskHelpers.ts` (নতুন): RBAC, রোল গজ হিসাব, জমা ভ্যালিডেশন, অর্ডার অনুসন্ধান/ছাঁকনি ও `L05`-মুক্ত নোট।
- `src/components/desk/DeskPageSection.tsx` (নতুন): মডিউলার ও অ্যাক্সেসিবল `/desk` পেজ সেকশন।
- `src/pages/DeskPage.tsx`: ইনলাইন কোড সরিয়ে `DeskPageSection`-এ ডেলিগেট।
- `src/components/desk/__tests__/desk.test.ts` (নতুন): ৬টি ইউনিট ও `MockTailorAdapter` RBAC/জমা পরীক্ষা।
- `docs/handoff/07-ডেস্ক-report.md`, `docs/handoff/STATUS.md`, `README.md`: রিপোর্ট, হ্যান্ডঅফ খাতা ও কমিট ইতিহাস হালনাগাদ।

## ৪. কমান্ড এবং পরিবেশ
- `npm run lint` (`tsc --noEmit`) ও `npm run build` (`vite build`)
- `npx tsx src/components/desk/__tests__/desk.test.ts`
- `npx tsx src/components/account/__tests__/account.test.ts`
- `npx tsx src/components/checkout/__tests__/checkout.test.ts`
- `npx tsx src/adapters/__tests__/adapter.contract.test.ts`
- `grep -rnIE 'localStorage|sessionStorage|\bfetch\(' src/components/desk src/pages/DeskPage.tsx`

## ৫. পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ
| পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ |
| :--- | :--- | :--- | :--- | :--- |
| বিল্ড ও টাইপচেক | কোনো ত্রুটি ছাড়াই সম্পন্ন | `vite build` ও `tsc --noEmit` পাস | সফল | টুল আউটপুট সফল |
| ডেস্ক ইউনিট ও RBAC পরীক্ষা | ৬/৬ পাস (RBAC সীমা, রোল গজ ও `L05`-মুক্ত নোট, জমা ভ্যালিডেশন, অর্ডার ছাঁকনি, কাটিং নিষেধাজ্ঞা, ক্যাশিয়ার জমা ও বকেয়া হ্রাস) | ৬/৬ পাস | সফল | `desk.test.ts` PASS |
| রিগ্রেশন পরীক্ষা | আগের পরীক্ষাগুলো পাস | অ্যাকাউন্ট ৬/৬, চেকআউট ৬/৬, অ্যাডাপ্টার ১১/১১ পাস | সফল | সব PASS |
| UI-তে সরাসরি `fetch`/`localStorage` | শূন্য কোড ব্যবহার | ০ ব্যবহার (শুধু `DeskPageSection.tsx:41`-এ নিষেধাজ্ঞা মন্তব্য) | সফল | grep CLEAN |
| ৩৬০/৭৬৮/১৪৪০ px ব্রাউজার রান | ওভারফ্লো নেই | এই টার্মিনালে স্বয়ংক্রিয় ব্রাউজার রান নেই | চালানো হয়নি | `overflow-x-auto` টেবিল ও রেসপন্সিভ গ্রিড ব্যবহৃত |

## ৬. মোবাইল ও ডেস্কটপের প্রমাণ
- স্বয়ংক্রিয় স্ক্রিনশট এই পরিবেশে ক্যাপচার করা যায়নি।
- সারাংশ কার্ড, অর্ডার অনুসন্ধান/ছাঁকনি ও ট্যাব বারে রেসপন্সিভ গ্রিড ও `overflow-x-auto` যুক্ত; টেবিলে `min-w-[680px]` / `min-w-[640px]` সহ আনুভূমিক স্ক্রল সংরক্ষিত।

## ৭. বাকি ত্রুটি ও পূর্বাবস্থায় ফেরার উপায়
- এটি ডেমো ডেস্ক; বাস্তব মাল্টি-ইউজার লগইন, ক্রস-ডিভাইস সিঙ্ক ও স্থায়ী ডাটাবেজ ভবিষ্যতে `FrappeTailorAdapter`-এ যুক্ত হবে।
- AI Studio Build কন্টেইনার Vite-নির্ভর হওয়ায় বাইরে প্রোডাকশন বিল্ডের জন্য Next.js App Router স্থানান্তর গাইড `ARCHITECTURE.md`-এ রাখা আছে।
- পূর্বাবস্থায় ফেরার উপায়: GitHub-এ আগের কমিটে রিসেট অথবা `DeskPage.tsx` আগের অবস্থায় ফিরিয়ে `src/components/desk/` সরানো।

## ৮. পরবর্তী অনুমোদিত ধাপ
- প্রস্তাবিত কমিট মেসেজ: `feat(desk): modularize staff desk with RBAC permissions, order search/filter, payment validation, and tests (07-ডেস্ক)`
- পরবর্তী একক ধাপ: `০৮-তথ্য-পাতা` (`src/pages/InfoPages.tsx`)।
