# কাজের রিপোর্ট — ০৮-তথ্য-পাতা

## ১. ধাপ ও নির্বাচিত ফিচার
`২-ফ্রন্টএন্ড/০৮-তথ্য-পাতা` (`/about`, `/contact`, `/faq`, `/privacy-policy`, `/terms`, `/return-policy` — উপাদান: ব্র্যান্ড পরিচিতি, ৩টি অনুমোদিত শাখা ও হটলাইন তালিকা, সময়সূচি/সাইট তথ্য সারি, বিষয়ভিত্তিক ছাঁকনি ও অনুসন্ধানসহ অ্যাক্সেসিবল প্রশ্নোত্তর অ্যাকর্ডিয়ন, খসড়া নীতিমালা সুইচার ও যাচাইসাপেক্ষ অল্টারেশন নোট; সেবা: `listFaqs`, `getPolicy`)। কোনো বাস্তব ডাটাবেজ বা ব্যাকএন্ড নেই, `J06` (মাল্টি-ব্রাঞ্চ গুদাম/ক্যাশ) চালু নয় এবং **`L05` (বাসায় গিয়ে মাপ) সম্পূর্ণ বাদ**।

## ২. আগের সংস্করণ / নতুন সংস্করণ
- **আগের সংস্করণ:** `src/pages/InfoPages.tsx`-এ ৪টি পেজের কোড একক ফাইলে ইনলাইন ছিল; `/contact`-এ অনুমোদিত ৩টি শাখা ও হটলাইন (`BRAND_DIRECTORY`) যুক্ত ছিল না, `/faq`-এ অনুসন্ধান, লোডিং স্কেলেটন, ত্রুটি/পুনঃচেষ্টা UI ও শূন্য ফলাফল রিসেট ছিল না, এবং `/privacy-policy`, `/terms`, `/return-policy`-তে নীতিমালা সুইচার, ত্রুটি/পুনঃচেষ্টা ও `not-found` অবস্থা ছিল না।
- **নতুন সংস্করণ:**
  - `src/components/info/infoHelpers.ts`: বিশুদ্ধ সহায়ক (`FAQ_TOPICS`, `POLICY_NAV_LINKS`, `filterFaqs`, `getUniqueHotlines`, `getVisibleSiteContactRows`, `L05`-মুক্ত `getApprovedMeasurementNoteBn`)।
  - `src/components/info/AboutPageSection.tsx`: `BRAND_DIRECTORY`-নির্ভর ব্র্যান্ড পরিচিতি, ৩টি মূল নীতি কার্ড (`L05`-মুক্ত মাপ পদ্ধতি, স্বচ্ছ কাপড়/হিসাব, ৩টি অনুমোদিত শাখা), মালিকের অনুমোদনসাপেক্ষ তথ্য নোট ও `DemoNotice`।
  - `src/components/info/ContactPageSection.tsx`: ৩টি অনুমোদিত শাখা ও ক্লিকযোগ্য `toTelHref` হটলাইন, অনন্য দ্রুত কল বাটন, `যাচাইসাপেক্ষ` Facebook Page নোট, এবং অনুপস্থিত মান কল্পনা না করে সৎ `site` সময়সূচি সারি।
  - `src/components/info/FaqPageSection.tsx`: `tailorService.listFaqs()`-এর লোডিং/ত্রুটি/পুনঃচেষ্টা UI, বিষয়ভিত্তিক ছাঁকনি (`aria-pressed`) ও বাংলা/ইংরেজি অনুসন্ধান, শূন্য ফলে রিসেট বাটন, এবং `aria-expanded` / `aria-controls` / `role="region"` অ্যাক্সেসিবল অ্যাকর্ডিয়ন।
  - `src/components/info/PolicyPageSection.tsx`: ৩টি খসড়া নীতিমালার নেভিগেশন বার (`aria-current="page"`), লোডিং/ত্রুটি/পুনঃচেষ্টা/`not-found` অবস্থা, খসড়া ব্যানার এবং `return-policy`-তে যাচাইসাপেক্ষ অল্টারেশন নোট।
  - `src/pages/InfoPages.tsx`: সংশ্লিষ্ট মডুলার সেকশন কম্পোনেন্টে ডেলিগেট করা পাতলা রুট র‍্যাপার।

## ৩. পরিবর্তিত ফাইল ও যুক্তি
- `src/components/info/infoHelpers.ts` (নতুন): বিশুদ্ধ FAQ ছাঁকনি, নীতিমালা লিঙ্ক, হটলাইন ডিডুপ্লিকেশন, সাইট যোগাযোগ সারি ও `L05`-মুক্ত নোট।
- `src/components/info/AboutPageSection.tsx` (নতুন): মডুলার `/about` সেকশন।
- `src/components/info/ContactPageSection.tsx` (নতুন): `BRAND_DIRECTORY` শাখা ও হটলাইনসহ মডুলার `/contact` সেকশন।
- `src/components/info/FaqPageSection.tsx` (নতুন): অনুসন্ধান, ছাঁকনি ও ত্রুটি/পুনঃচেষ্টাসহ মডুলার `/faq` সেকশন।
- `src/components/info/PolicyPageSection.tsx` (নতুন): নীতিমালা সুইচার ও খসড়া গার্ডসহ মডুলার নীতিমালা সেকশন।
- `src/pages/InfoPages.tsx`: ইনলাইন কোড সরিয়ে মডুলার ডেলিগেট।
- `src/components/info/__tests__/infoPages.test.ts` (নতুন): ৬টি ইউনিট ও `MockTailorAdapter` পরীক্ষা।
- `docs/handoff/08-তথ্য-পাতা-report.md`, `docs/handoff/STATUS.md`, `README.md`: ৮-অংশের রিপোর্ট, হ্যান্ডঅফ খাতা, কমিট ইতিহাস ও পরীক্ষার কমান্ড হালনাগাদ।

## ৪. কমান্ড এবং পরিবেশ
- `npm run lint` (`tsc --noEmit`) ও `npm run build` (`vite build`)
- `npx tsx src/components/info/__tests__/infoPages.test.ts`
- `npx tsx src/components/desk/__tests__/desk.test.ts`
- `npx tsx src/components/account/__tests__/account.test.ts`
- `npx tsx src/adapters/__tests__/adapter.contract.test.ts`
- `grep -rnIE 'localStorage|sessionStorage|\bfetch\(' src/components/info src/pages/InfoPages.tsx`
- **Git পরিবেশ নোট:** `git status` → `fatal: not a git repository` (এই প্রিভিউ কন্টেইনারে `.git` নেই; নতুন ব্রাঞ্চ `feat/info-pages-2026-12-25` স্থানীয়/GitHub প্যানেল থেকে তৈরি করে পুশ করতে হবে)।

## ৫. পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ
| পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ |
| :--- | :--- | :--- | :--- | :--- |
| বিল্ড ও টাইপচেক | কোনো ত্রুটি ছাড়াই সম্পন্ন | `vite build` ও `tsc --noEmit` পাস | সফল | টুল আউটপুট সফল |
| তথ্য-পাতা ইউনিট ও অ্যাডাপ্টার পরীক্ষা | ৬/৬ পাস (`BRAND_DIRECTORY`, সৎ ফলব্যাক, `L05` বাদ, FAQ ছাঁকনি, FAQ `L05` নোট, ৩টি খসড়া নীতিমালা ও অজানা স্লাগ `null`) | ৬/৬ পাস | সফল | `ALL 6 INFO PAGES TESTS PASSED` |
| রিগ্রেশন পরীক্ষা | আগের পরীক্ষাগুলো পাস | ডেস্ক ৬/৬, অ্যাকাউন্ট ৬/৬, অ্যাডাপ্টার ১১/১১ পাস | সফল | সব PASS |
| UI-তে সরাসরি `fetch`/`localStorage` | শূন্য কোড ব্যবহার | ০ ম্যাচ (মন্তব্যসহ সম্পূর্ণ শূন্য) | সফল | `CLEAN` |
| ৩৬০/৭৬৮/১৪৪০ px ব্রাউজার রান | ওভারফ্লো নেই | এই টার্মিনালে স্বয়ংক্রিয় ব্রাউজার রান নেই | চালানো হয়নি | রেসপন্সিভ `sm:/md:` গ্রিড ও ≥`44px` স্পর্শক্ষেত্র ব্যবহৃত |

## ৬. মোবাইল ও ডেস্কটপের প্রমাণ
- স্বয়ংক্রিয় স্ক্রিনশট এই পরিবেশে ক্যাপচার করা যায়নি।
- শাখা কার্ড ও `/about` নীতি কার্ড মোবাইলে ১ কলাম এবং `md:`-এ ৩ কলাম; `/contact` সময়সূচি সারি মোবাইলে উল্লম্ব ও `sm:`-এ পাশাপাশি; সব বাটন, হটলাইন লিঙ্ক ও FAQ অ্যাকর্ডিয়ন ট্রিগারে ন্যূনতম `44px` স্পর্শক্ষেত্র সংরক্ষিত।

## ৭. বাকি ত্রুটি ও পূর্বাবস্থায় ফেরার উপায়
- দোকানের বিস্তারিত ইতিহাস, অনুমোদিত ছবি, অফিসিয়াল Facebook Page URL, চূড়ান্ত নীতিমালা ও সময়সূচি মালিকের অনুমোদনের অপেক্ষায় আছে (`draft`/যাচাইসাপেক্ষ অবস্থায় রাখা হয়েছে)।
- এই প্রিভিউ কন্টেইনারে `.git` না থাকায় এখান থেকে `feat/info-pages-2026-12-25` ব্রাঞ্চ তৈরি/পুশ করা যায়নি।
- AI Studio Build কন্টেইনার Vite-নির্ভর হওয়ায় বাইরে প্রোডাকশন বিল্ডের জন্য Next.js App Router স্থানান্তর গাইড `ARCHITECTURE.md`-এ রাখা আছে।
- পূর্বাবস্থায় ফেরার উপায়: GitHub-এ আগের কমিটে রিসেট অথবা `src/pages/InfoPages.tsx` আগের অবস্থায় ফিরিয়ে `src/components/info/` সরানো।

## ৮. পরবর্তী অনুমোদিত ধাপ ও ব্রাঞ্চ/কমিট নির্দেশনা
- প্রস্তাবিত ব্রাঞ্চ: `feat/info-pages-2026-12-25`
- প্রস্তাবিত কমিট মেসেজ: `feat(info): modularize about, contact, faq, and policy pages with branch directory, search, accessibility, and tests (08-তথ্য-পাতা)`
- ব্রাঞ্চ ও পুশ কমান্ড (স্থানীয় ক্লোন বা GitHub প্যানেলে):
  ```bash
  git checkout -b feat/info-pages-2026-12-25
  git add src/components/info src/pages/InfoPages.tsx docs/handoff/08-তথ্য-পাতা-report.md docs/handoff/STATUS.md README.md
  git commit -m "feat(info): modularize about, contact, faq, and policy pages with branch directory, search, accessibility, and tests (08-তথ্য-পাতা)"
  git push -u origin feat/info-pages-2026-12-25
  ```
- **বাকি কাজ:** আলাদা `/gallery` রুট, অফিসিয়াল Facebook Page URL যাচাই, ৩৬০/৭৬৮/১৪৪০ px লাইভ ব্রাউজার স্ক্রিনশট/কিবোর্ড যাচাই, এবং প্রোডাকশনের জন্য Next.js App Router স্থানান্তর (`ARCHITECTURE.md`)।
