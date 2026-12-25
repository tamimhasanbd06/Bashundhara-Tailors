# কাজের রিপোর্ট — ০৬-অ্যাকাউন্ট

## ১. ধাপ ও নির্বাচিত ফিচার
`২-ফ্রন্টএন্ড/০৬-অ্যাকাউন্ট` (`/login`, `/account` — উপাদান: ডেমো ভূমিকা নির্বাচন, গ্রাহক ও কর্মী প্রবেশদ্বার, সেশন সারাংশ, আমার অর্ডার, সদস্য তালিকা ও যোগ, মাপের খাতা, প্রোফাইল; সেবা: `switchDemoRole`, `logout`, `resetDemoData`, `listMyOrders`, `listWearers`, `saveWearer`, `listMeasurements`, `getMeasurementTemplate`)। কোনো বাস্তব ডাটাবেজ বা ব্যাকএন্ড অথেনটিকেশন নেই এবং **`L05` (বাসায় গিয়ে মাপ) সম্পূর্ণ বাদ**।

## ২. আগের সংস্করণ / নতুন সংস্করণ
- **আগের সংস্করণ:** `LoginPage.tsx` ও `AccountPage.tsx`-এ সব কোড ইনলাইন ছিল; `?next=` রিডাইরেক্টে রোল-সামঞ্জস্য যাচাই ছিল না, `AccountPage`-এ `loadData()` ত্রুটি/পুনঃচেষ্টা UI ছিল না, মাপের খাতায় ইংরেজি কোড (`v.code`) দেখাত ও একক টগল (`ইঞ্চি ↔ সেমি`) ছিল না, এবং সদস্যের পাশে `অর্ডার করুন` বাটনে সেই সদস্য প্রি-সিলেক্ট হতো না।
- **নতুন সংস্করণ:**
  - `src/components/account/accountHelpers.ts`: বিশুদ্ধ সহায়ক ফাংশন (২ গ্রাহক ও ১১ কর্মী তালিকা, ওপেন-রিডাইরেক্ট ও ক্রস-রোল ডেড-এন্ড প্রতিরোধী `resolvePostLoginTarget`, বাতিল অর্ডার বাদ দিয়ে `summarizeCustomerOrders`, সদস্যের নাম যাচাই `validateNewWearerName`, `L05`-মুক্ত মাপের নোট)।
  - `src/components/account/LoginPageSection.tsx`: বর্তমান সক্রিয় ভূমিকা হাইলাইট, ত্রুটি হ্যান্ডলিংসহ `switchRole`/`logout`/`resetDemo`, `DemoNotice` ও নিরাপদ রিডাইরেক্ট।
  - `src/components/account/AccountPageSection.tsx`: লোডিং স্কেলেটন ও ত্রুটি-পুনঃচেষ্টা UI, `MoneyText`, `role="tabpanel"` অ্যাক্সেসিবিলিটি, `মাপের-ছক.json` থেকে বাংলা মাপের নাম + ইঞ্চি/সেমি টগল, সদস্যের `অর্ডার করুন` বাটনে `draft.wearerId`/`wearerNameBn` প্রি-সিলেক্ট, ইনলাইন সদস্য নাম ভ্যালিডেশন ও `C1`/`C2` বিচ্ছিন্নতা।
  - `src/pages/LoginPage.tsx` ও `src/pages/AccountPage.tsx`: সংশ্লিষ্ট মডুলার সেকশন কম্পোনেন্টে ডেলিগেট করে পরিষ্কার করা হয়েছে।

## ৩. পরিবর্তিত ফাইল ও যুক্তি
- `src/components/account/accountHelpers.ts` (নতুন): বিশুদ্ধ রোল/রিডাইরেক্ট/হিসাব/ভ্যালিডেশন সহায়ক।
- `src/components/account/LoginPageSection.tsx` (নতুন): `/login` পেজ সেকশন।
- `src/components/account/AccountPageSection.tsx` (নতুন): `/account` পেজ সেকশন।
- `src/pages/LoginPage.tsx` ও `src/pages/AccountPage.tsx`: ইনলাইন কোড সরিয়ে মডুলার ডেলিগেট।
- `src/components/account/__tests__/account.test.ts` (নতুন): ৬টি ইউনিট ও বিচ্ছিন্নতা পরীক্ষা।
- `docs/handoff/06-অ্যাকাউন্ট-report.md`, `docs/handoff/STATUS.md`, `README.md`: রিপোর্ট, হ্যান্ডঅফ খাতা ও কমিট ইতিহাস হালনাগাদ।

## ৪. কমান্ড এবং পরিবেশ
- `npm run lint` (`tsc --noEmit`) ও `npm run build` (`vite build`)
- `npx tsx src/components/account/__tests__/account.test.ts`
- `npx tsx src/components/checkout/__tests__/checkout.test.ts`
- `npx tsx src/components/custom-order/__tests__/customOrder.test.ts`
- `npx tsx src/adapters/__tests__/adapter.contract.test.ts`
- `grep -rnIE 'localStorage|sessionStorage|\bfetch\(' src/components/account src/pages/LoginPage.tsx src/pages/AccountPage.tsx`

## ৫. পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ
| পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ |
| :--- | :--- | :--- | :--- | :--- |
| বিল্ড ও টাইপচেক | কোনো ত্রুটি ছাড়াই সম্পন্ন | `vite build` ও `tsc --noEmit` পাস | সফল | টুল আউটপুট সফল |
| অ্যাকাউন্ট ইউনিট ও বিচ্ছিন্নতা পরীক্ষা | ৬/৬ পাস (রিডাইরেক্ট, রোল, নাম যাচাই, `L05` বাদ, সারাংশ, `C1`/`C2` ও অতিথি বিচ্ছিন্নতা) | ৬/৬ পাস | সফল | `account.test.ts` PASS |
| রিগ্রেশন পরীক্ষা | আগের পরীক্ষাগুলো পাস | চেকআউট ৬/৬, কাস্টম অর্ডার ৭/৭, অ্যাডাপ্টার ১১/১১ পাস | সফল | সব PASS |
| UI-তে সরাসরি `fetch`/`localStorage` | শূন্য কোড ব্যবহার | ০ ব্যবহার (শুধু নিষেধাজ্ঞা মন্তব্য) | সফল | grep CLEAN |
| ৩৬০/৭৬৮/১৪৪০ px ব্রাউজার রান | ওভারফ্লো নেই | এই টার্মিনালে স্বয়ংক্রিয় ব্রাউজার রান নেই | চালানো হয়নি | রেসপন্সিভ `sm:/md:/lg:` গ্রিড ব্যবহৃত |

## ৬. মোবাইল ও ডেস্কটপের প্রমাণ
- স্বয়ংক্রিয় স্ক্রিনশট এই পরিবেশে ক্যাপচার করা যায়নি।
- ট্যাব বারে `overflow-x-auto`; সারাংশ কার্ড মোবাইলে ২ কলাম ও `lg:`-এ ৪ কলাম; সদস্য ফর্ম ও তালিকা মোবাইলে ১ কলাম ও `lg:`-এ ৩ কলাম; মাপের খাতা `md:`-এ ২ কলাম।

## ৭. বাকি ত্রুটি ও পূর্বাবস্থায় ফেরার উপায়
- এটি ডেমো প্রবেশদ্বার; বাস্তব মোবাইল ওটিপি ও সার্ভার অথেনটিকেশন ভবিষ্যতে `FrappeTailorAdapter`-এ যুক্ত হবে।
- AI Studio Build কন্টেইনার Vite-নির্ভর হওয়ায় বাইরে প্রোডাকশন বিল্ডের জন্য Next.js App Router স্থানান্তর গাইড `ARCHITECTURE.md`-এ রাখা আছে।
- পূর্বাবস্থায় ফেরার উপায়: GitHub-এ আগের কমিটে রিসেট অথবা `LoginPage.tsx` ও `AccountPage.tsx` আগের অবস্থায় ফিরিয়ে `src/components/account/` সরানো।

## ৮. পরবর্তী অনুমোদিত ধাপ
- প্রস্তাবিত কমিট মেসেজ: `feat(account): modularize demo login and customer account with role-safe redirects, unit toggle, and isolation tests (06-অ্যাকাউন্ট)`
- পরবর্তী একক ধাপ: `০৭-ডেস্ক` (`src/pages/DeskPage.tsx`)।
