# কাজের রিপোর্ট — ১০-লগইন-JSON-ও-লোকালস্টোরেজ

## ১. ধাপ ও নির্বাচিত ফিচার
`auth-users.json` ভিত্তিক ডেমো লগইন, কেন্দ্রীয় `localStorageStore` সহায়ক (সেশন/কার্ট/কাস্টম অর্ডার ড্রাফট/অর্ডার স্টেট রিফ্রেশে সংরক্ষণ), `LoginPageSection`-এ মোবাইল/ইমেইল ও ডেমো পিন ফর্ম, এবং পাবলিক পেজ → ড্যাশবোর্ড অগ্রগতির পূর্ণাঙ্গ শতকরা (%) তালিকা ও পরবর্তী UI চেকলিস্ট।

কোনো বাস্তব ডাটাবেজ/ব্যাকএন্ড অথেনটিকেশন নেই, `Next.js (App Router) + TypeScript (strict: true)` লক্ষ্য স্থাপত্য অক্ষুণ্ণ এবং **`L05` (বাসায় গিয়ে মাপ) স্থায়ীভাবে বাদ**।

## ২. আগের সংস্করণ / নতুন সংস্করণ
- **আগের সংস্করণ:** লগইনের ভূমিকাগুলো কেবল `accountHelpers.ts`-এ হার্ডকোড করা ছিল (আলাদা `auth-users.json` বা পিন ফর্ম ছিল না); `MockTailorAdapter` নিজে সরাসরি `window.localStorage` পড়ত এবং `AppContext`-এর `CustomDraft` রিফ্রেশ দিলে হারিয়ে যেত।
- **নতুন সংস্করণ:**
  - `src/data/auth-users.json`: ২টি গ্রাহক ও ১১টি কর্মী ভূমিকা (মোট ১৩টি)—প্রতিটিতে `id`, `role`, `customerId`, `displayNameBn`, `subtitleBn`, `mobile`, `email`, `demoPin`, `permissions[]`, `redirectPath`।
  - `src/services/localStorageStore.ts`: সমগ্র অ্যাপে `window.localStorage` ব্যবহারের একমাত্র কেন্দ্রীয় মডিউল (`bt.demo.v1`, `bt.draft.v1`, `bt.ui.prefs.v1` + SSR/প্রাইভেট-মোড মেমোরি ফলব্যাক)।
  - `src/services/contracts.ts`, `src/adapters/mock/MockTailorAdapter.ts`, `src/adapters/frappe/FrappeTailorAdapter.ts`: `listDemoAuthAccounts()` ও `loginWithCredentials(identifier, pin)` চুক্তি ও বাস্তবায়ন (বাংলা/ইংরেজি অঙ্ক ও `+880` মোবাইল নরমালাইজেশন, `FrappeTailorAdapter`-এ fail-closed)।
  - `src/state/AppContext.tsx`: `CustomDraft` কেন্দ্রীয় স্টোরেজে সংরক্ষিত (অস্থায়ী `blob:` URL বাদ দিয়ে) ও `loginWithCredentials` অ্যাকশন যুক্ত।
  - `src/components/account/LoginPageSection.tsx`: `CustomInput` ভিত্তিক মোবাইল/ইমেইল ও ডেমো পিন ফর্ম, দ্রুত ফিলাপ বাটন ও `auth-users.json`-নির্ভর রোল কার্ডসমূহ।

## ৩. পরিবর্তিত ফাইল ও যুক্তি
- `src/data/auth-users.json` (নতুন): ১৩টি ডেমো ভূমিকার একক প্রবেশ ডেটা উৎস।
- `src/services/localStorageStore.ts` (নতুন): কেন্দ্রীয় নিরাপদ `localStorage` অ্যাডাপ্টার/সহায়ক।
- `src/services/contracts.ts`: `DemoAuthAccountPreview` ও নতুন ২টি অথ মেথড।
- `src/adapters/mock/MockTailorAdapter.ts`: `localStorageStore` ও `auth-users.json` দিয়ে লগইন যাচাই ও সেশন সংরক্ষণ।
- `src/adapters/frappe/FrappeTailorAdapter.ts`: নতুন চুক্তির fail-closed বাস্তবায়ন।
- `src/state/AppContext.tsx`: ড্রাফট পার্সিস্টেন্স ও `loginWithCredentials`।
- `src/components/account/LoginPageSection.tsx`: ডেমো পিন ফর্ম ও JSON-ভিত্তিক রোল কার্ড।
- `src/adapters/__tests__/authAndStorage.test.ts` (নতুন): ৫টি ইউনিট ও চুক্তি পরীক্ষা।
- `docs/handoff/10-লগইন-JSON-ও-লোকালস্টোরেজ-report.md`, `docs/handoff/STATUS.md`, `README.md`: রিপোর্ট, শতাংশ হিসাব ও পরবর্তী UI তালিকা হালনাগাদ।

## ৪. কমান্ড এবং পরিবেশ
- `git remote -v` (ফলাফল: খালি — এই কন্টেইনারে কোনো `origin` রিমোট যুক্ত নেই)
- `npx tsx src/adapters/__tests__/authAndStorage.test.ts`
- `npx tsx src/adapters/__tests__/adapter.contract.test.ts`
- `npx tsx src/components/account/__tests__/account.test.ts`
- `npx tsx src/components/desk/__tests__/desk.test.ts`
- `npx tsx src/components/info/__tests__/infoPages.test.ts`
- `npx tsx src/components/assets/__tests__/assetsAndGallery.test.ts`
- `npx tsx src/components/forms/__tests__/fieldSecurity.test.ts`
- `grep -rnE 'window\.localStorage|\blocalStorage\.' src/`
- `npm run build` (`vite build`) ও `npm run lint` (`tsc --noEmit`)

## ৫. পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ
| পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ |
| :--- | :--- | :--- | :--- | :--- |
| বিল্ড ও টাইপচেক | কোনো ত্রুটি ছাড়াই সম্পন্ন | `vite build` ও `tsc --noEmit` পাস | সফল | টুল আউটপুট সফল |
| অথ ও স্টোরেজ পরীক্ষা | ৫/৫ পাস | ৫/৫ পাস (`auth-users.json`, বাংলা অঙ্ক/`+880`, ভুল পিন ব্লক, `localStorageStore`, `Frappe` fail-closed) | সফল | `ALL 5 AUTH & STORAGE TESTS PASSED` |
| রিগ্রেশন পরীক্ষা | সব আগের পরীক্ষা পাস | অ্যাডাপ্টার ১১/১১, অ্যাকাউন্ট ৬/৬, ডেস্ক ৬/৬, তথ্য-পাতা ৬/৬, অ্যাসেট ৪/৪, সিকিউরিটি ৫/৫ পাস | সফল | সব PASS |
| `localStorage` কেন্দ্রীকরণ grep | কেবল `localStorageStore.ts`-এ | কেবল `src/services/localStorageStore.ts`-এ ৫টি লাইন | সফল | পরিষ্কার |
| ৩৬০/৭৬৮/১৪৪০ px ব্রাউজার রান | ওভারফ্লো নেই | এই টার্মিনালে স্বয়ংক্রিয় ব্রাউজার রান নেই | চালানো হয়নি | রেসপন্সিভ গ্রিড ব্যবহৃত |

## ৬. সম্পন্ন অংশ (%) ও পরবর্তী UI তালিকা
- **পাবলিক পেজসমূহ:** **১০০%** (হোম, ক্যাটালগ, পোশাকের বিস্তারিত, কাপড়, মজুরি, কাস্টম অর্ডার, মাপ/গাইড, চেকআউট/ট্র্যাক, তথ্য-পাতা, গ্যালারি + ১৪টি স্থানীয় অ্যাসেট)।
- **ড্যাশবোর্ড ও অথ (ডেমো MVP):** **~৭৫%** (`/login` JSON পিন ফর্ম, কেন্দ্রীয় `localStorageStore`, `/account` ও `/desk` বেসিক ট্যাব)।
- **সামগ্রিক ফ্রন্টএন্ড (ডেমো UI স্তর):** **~৯০%**।
- **পরবর্তী UI তালিকা:**
  1. `/account` সমৃদ্ধকরণ: প্রিন্টযোগ্য রসিদ ভিউ, অর্ডার ডিটেইল ড্রয়ার, ডেলিভারি ঠিকানা ম্যানেজমেন্ট ও মাপের ইতিহাস সম্পাদনা।
  2. `/desk` সমৃদ্ধকরণ: মাস্টারের মাপ যাচাই প্যানেল, ক্রেতার হেফাজত কাপড় (`custody`) এন্ট্রি/ট্যাগিং ও ফেরত ফর্ম, নতুন রোল মজুত এন্ট্রি এবং প্রিন্টযোগ্য কার্যপত্র/অর্থ রসিদ।
  3. `/custom-order`, `/checkout` ও `/desk`-এর বিদ্যমান ইনলাইন ইনপুট/সিলেক্ট/তারিখ ফিল্ডগুলোকে নতুন কাস্টম ফর্ম কিটে রূপান্তর।
  4. Facebook Page URL ও মালিকের আসল ছবি/নীতিমালা অনুমোদন, লাইভ ব্রাউজার স্ক্রিনশট/কিবোর্ড যাচাই, এবং প্রোডাকশনের জন্য Next.js App Router + `FrappeTailorAdapter` সংযোগ।

## ৭. সীমাবদ্ধতা ও পূর্বাবস্থায় ফেরার উপায়
- এই কন্টেইনারে `origin` রিমোট বা GitHub অথেনটিকেশন না থাকায় এখান থেকে সরাসরি `git push` করা সম্ভব নয়।
- `auth-users.json`-এর পিন কেবল ফ্রন্টএন্ড ডেমোর জন্য; লাইভ প্রোডাকশনে বাস্তব সার্ভার অথেনটিকেশন (`FrappeTailorAdapter`) ব্যবহার করতে হবে।
- পূর্বাবস্থায় ফেরার উপায়: `git revert HEAD`।

## ৮. GitHub পুশ ও পরবর্তী ধাপ নির্দেশনা
- সক্রিয় ব্রাঞ্চ: `feat/info-pages-2026-12-25`
- স্থানীয় টার্মিনালে চালানোর কমান্ড:
  ```bash
  git remote add origin <আপনার_GitHub_রিপো_URL>
  git push -u origin feat/info-pages-2026-12-25
  ```
- পরবর্তী একক ধাপ: **কাস্টমার ড্যাশবোর্ড (`/account`) সমৃদ্ধকরণ** (রসিদ ভিউ, অর্ডার ডিটেইল ও ঠিকানা ম্যানেজমেন্ট)।
