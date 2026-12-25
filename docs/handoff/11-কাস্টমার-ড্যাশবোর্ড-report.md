# ১১-কাস্টমার-ড্যাশবোর্ড — কাজের রিপোর্ট

তারিখ: `২৫ ডিসেম্বর ২০২৬`  
ব্রাঞ্চ: `feat/info-pages-2026-12-25`

## ১. সারসংক্ষেপ
গ্রাহক ড্যাশবোর্ড (`/account`) সমৃদ্ধ করা হয়েছে। এখন একজন গ্রাহক নিজের অর্ডারের বিস্তারিত স্লাইড-ওভার ড্রয়ারে দেখতে পারবেন, প্রতিটি জমার একক অর্থ রসিদ বা সম্পূর্ণ অর্ডার স্লিপ প্রিন্ট করতে পারবেন, ডেলিভারি ঠিকানা যোগ/সম্পাদনা/মুছা/প্রাইমারি নির্ধারণ করতে পারবেন এবং সদস্য অনুযায়ী মাপের ইতিহাস (সর্বশেষ সংস্করণ আগে) ছাঁকতে পারবেন।

## ২. পরিবর্তিত ও নতুন ফাইল
- **নতুন:** `src/components/account/AddressManagerSection.tsx` — ডেলিভারি ঠিকানা CRUD (যোগ, সম্পাদনা, মুছে ফেলা নিশ্চিতকরণ ও প্রাইমারি নির্বাচন)। কাস্টম ইনপুট, কাস্টম জেলা ড্রপডাউন (`BD_DISTRICT_OPTIONS`) ও বাংলা মোবাইল নম্বর মাস্কিং ব্যবহার করা হয়েছে।
- **নতুন:** `src/components/account/MoneyReceiptModal.tsx` — প্রিন্টযোগ্য একক অর্থ রসিদ ও পূর্ণ অর্ডার স্লিপ (`@media print`, `BRAND_DIRECTORY` শিরোনাম, `নমুনা রসিদ` ব্যানার, `L05`-মুক্ত মাপ নোট, `Esc` ও ফোকাস ফেরত)।
- **নতুন:** `src/components/account/OrderDetailDrawer.tsx` — কিবোর্ড-বান্ধব (`Esc` ও ফোকাস ফেরত) অর্ডার ডিটেইল ড্রয়ার; পোশাকভিত্তিক অগ্রগতি, কাপড়/ট্যাগ, মাপ পদ্ধতি, ডিজাইন স্ন্যাপশট ও পেমেন্ট ইতিহাস থেকে সরাসরি রসিদ খোলার সুবিধা।
- **আপডেট:** `src/services/contracts.ts`, `src/adapters/mock/MockTailorAdapter.ts`, `src/adapters/frappe/FrappeTailorAdapter.ts` — `listAddresses`, `saveAddress`, `deleteAddress` যুক্ত (কঠোর গ্রাহক বিচ্ছিন্নতা, ইনপুট স্যানিটাইজেশন ও `FrappeTailorAdapter`-এ নিরাপদ fail-closed)।
- **আপডেট:** `src/components/account/accountHelpers.ts`, `src/components/account/AccountPageSection.tsx`, `src/index.css` — `ঠিকানা` ট্যাব, `getMeasurementModeLabelBn`, `validateAddressForm`, `groupMeasurementsByWearerAndGarment`, প্রিন্ট মোডাল স্টাইল ও সদস্য সুইচে ড্রয়ার/মোডাল রিসেট।
- **টেস্ট:** `src/components/account/__tests__/account.test.ts` — ৬টি থেকে বাড়িয়ে ১০টি পরীক্ষায় উন্নীত।

## ৩. নিরাপত্তা ও ডেটা বিচ্ছিন্নতা
- অন্য গ্রাহকের ঠিকানা দেখা, সম্পাদনা বা মুছে ফেলা সম্পূর্ণ ব্লক (`C1`/`C2` বিচ্ছিন্নতা, `FORBIDDEN` ও `UNAUTHENTICATED` গার্ড)।
- ঠিকানা ফর্মে বাংলা/ইংরেজি অঙ্কসহ বাংলাদেশি মোবাইল যাচাই, HTML/script স্যানিটাইজেশন ও জেলা হুইটলিস্ট প্রয়োগ।
- কোনো UI ফাইল থেকে সরাসরি `fetch` বা `localStorage` ব্যবহার করা হয়নি (`window.localStorage` কেবল `src/services/localStorageStore.ts`-এ সীমাবদ্ধ)।
- কোনো `dangerouslySetInnerHTML` বা নেটিভ `<select>` / `<input type="date">` ব্যবহার করা হয়নি।

## ৪. মাপের নীতি (`L05`)
- `L05` (বাসায় গিয়ে মাপ নেওয়া) সম্পূর্ণ বাদ রাখা হয়েছে।
- `getMeasurementModeLabelBn` ও রসিদ/ড্রয়ার নোটে অনুমোদিত পথ কেবল অনলাইনে নিজে মাপ দেওয়া অথবা দোকানে এসে মাপ দেওয়া।

## ৫. যাচাইয়ের ফলাফল
- `src/components/account/__tests__/account.test.ts`: **১০/১০ পাস**
- `src/adapters/__tests__/authAndStorage.test.ts`: **৫/৫ পাস**
- `src/adapters/__tests__/adapter.contract.test.ts`: **১১/১১ পাস**
- `src/components/desk/__tests__/desk.test.ts`: **৬/৬ পাস**
- `src/components/info/__tests__/infoPages.test.ts`: **৬/৬ পাস**
- `src/components/assets/__tests__/assetsAndGallery.test.ts`: **৪/৪ পাস**
- `src/components/forms/__tests__/fieldSecurity.test.ts`: **৫/৫ পাস**
- `tsc --noEmit` ও `vite build`: **পাস** (০ ত্রুটি)
- `localStorage` grep যাচাই: কেবল `src/services/localStorageStore.ts`-এ পাওয়া গেছে।

## ৬. অগ্রগতি (%) ও বাকি UI তালিকা
- **পাবলিক পেজ:** **১০০%** সম্পন্ন।
- **ড্যাশবোর্ড ও অথ (ডেমো MVP):** **~৮৫%** সম্পন্ন (`/login` JSON পিন ফর্ম, কেন্দ্রীয় `localStorageStore`, সমৃদ্ধ `/account` এবং বেসিক `/desk`)।
- **সামগ্রিক ফ্রন্টএন্ড (ডেমো UI):** **~৯৩%** সম্পন্ন।
- **পরবর্তী UI তালিকা:**
  1. **স্টাফ/অ্যাডমিন ড্যাশবোর্ড (`/desk`) সমৃদ্ধকরণ:** মাপ যাচাই প্যানেল, ক্রেতার কাপড় হেফাজত এন্ট্রি/ফেরত, নতুন রোল এন্ট্রি, প্রিন্টযোগ্য কার্যপত্র ও অর্থ রসিদ।
  2. **কাস্টম ফর্ম কিট সম্প্রসারণ:** `/custom-order`, `/checkout` ও `/desk`-এর বিদ্যমান ইনলাইন ইনপুট/সিলেক্ট/তারিখ ফিল্ডগুলো কাস্টম ফর্ম কিটে (`CustomInput`, `CustomSelect`, `CustomDatePicker`, `CustomTextarea`) রূপান্তর।
  3. **চূড়ান্ত তথ্য ও লাইভ QA:** অফিসিয়াল Facebook Page URL যাচাই, প্রকৃত ব্রাউজারে `৩৬০`, `৭৬৮` ও `১৪৪০` px লাইভ স্ক্রিনশট/কিবোর্ড যাচাই।
  4. **বাইরের প্রোডাকশন বিল্ড:** Vite → Next.js App Router (`src/app/`) স্থানান্তর (`ARCHITECTURE.md` অনুযায়ী)।

## ৭. সীমাবদ্ধতা ও নোট
- এই কনটেইনারে স্বয়ংক্রিয় ব্রাউজার স্ক্রিনশট নেওয়ার সুবিধা নেই; ম্যানুয়াল প্রিন্ট প্রিভিউ ও রেসপনসিভ স্ক্রিনশট যাচাই বাকি।
- Git রিমোট `origin` এই কনটেইনারে কনফিগার করা নেই; লোকাল ব্রাঞ্চে (`feat/info-pages-2026-12-25`) সব কমিট সংরক্ষিত আছে।

## ৮. পরবর্তী একমাত্র ধাপ
স্টাফ/অ্যাডমিন ড্যাশবোর্ড (`/desk`) সমৃদ্ধকরণ — মাপ যাচাই প্যানেল, ক্রেতার কাপড় হেফাজত এন্ট্রি/ফেরত, নতুন রোল এন্ট্রি এবং প্রিন্টযোগ্য কার্যপত্র/অর্থ রসিদ।
