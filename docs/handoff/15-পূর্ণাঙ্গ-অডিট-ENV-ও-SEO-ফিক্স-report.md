# ১৫ — পূর্ণাঙ্গ অডিট, `.env` কনফিগারেশন, Vercel Env নির্দেশিকা ও ডিফেক্ট ফিক্স (`কাজের-রিপোর্ট.txt`)

তারিখ: `২৫ ডিসেম্বর ২০২৬`
ব্রাঞ্চ: `main` ও `feat/info-pages-2026-12-25`

## ১. কাজের সারসংক্ষেপ
পুরো প্রজেক্টের ২৪টি রুট, ৪৫টি অ্যাসেট রেফারেন্স, সব অভ্যন্তরীণ লিংক, `.env` নিরাপত্তা, Vercel CLI অবস্থা, RBAC, ফর্ম সিকিউরিটি, হাইড্রেশন ও SEO অডিট করে পাওয়া ডিফেক্টগুলো ফিক্স করা হয়েছে এবং ১৬/১৬ টেস্ট সুইট + প্রোডাকশন বিল্ড শূন্য ওয়ার্নিংয়ে পাস করানো হয়েছে।

## ২. পাওয়া ডিফেক্ট ও করা ফিক্সসমূহ
- **ডিফেক্ট ১ (SEO `metadataBase` ওয়ার্নিং):** `src/lib/seo.ts`-এ `metadataBase` না থাকায় OpenGraph/Twitter ছবি `http://localhost:8080` হিসেবে রিজলভ হচ্ছিল → `metadataBase: new URL(SITE_URL)` যুক্ত করে বিল্ড ওয়ার্নিং শূন্য করা হয়েছে।
- **ডিফেক্ট ২ (রেন্ডার-টাইম `Date.now()`/`Math.random()`):** `src/components/checkout/CheckoutPageSection.tsx`-এ `keyRef` রেন্ডারের সময় র‍্যান্ডম মান তৈরি করছিল → লেজি ইনিশিয়ালাইজেশন (`handleSubmit`-এ) দিয়ে SSR/হাইড্রেশন নির্ভুল করা হয়েছে।
- **ডিফেক্ট ৩ (`.env` অ্যাডাপ্টার ফলব্যাক):** `src/services/index.ts` কেবল `NEXT_PUBLIC_DATA_SOURCE` পড়ছিল এবং খালি `NEXT_PUBLIC_FRAPPE_BASE_URL=` হলে ফাঁকা স্ট্রিং পাস করত → `NEXT_PUBLIC_DATA_SOURCE || NEXT_PUBLIC_DATA_ADAPTER` এবং `envFrappeBaseUrl?.trim() || '/api'` যুক্ত করা হয়েছে।
- **ডিফেক্ট ৪ (লগইন কুইক-সিলেক্ট RBAC রাউটিং):** `src/components/account/LoginPageSection.tsx`-এর `handleSelect` মালিক/ম্যানেজার/কর্মীদের পুরোনো `/desk`-এ পাঠাচ্ছিল → এখন রোল অনুযায়ী সরাসরি `/admin`, `/employee` বা `/account`-এ পাঠায়।
- **`.env` সিঙ্ক:** `.env`, `.env.local` ও `.env.example`-এ ১১টি অনুরোধকৃত ভেরিয়েবল বসানো হয়েছে। `.gitignore`-এ `.env*` ও `!.env.example` নিয়মে `.env` ও `.env.local` সম্পূর্ণ গিট-বহির্ভূত (`git ls-files` যাচাইকৃত)।

## ৩. Vercel CLI ও Environment Variables সিঙ্ক অবস্থা
- এই কনটেইনারে **Vercel CLI (`vercel`) ইনস্টল বা অথেনটিকেটেড নয়** (`NO_GLOBAL_VERCEL`), তাই রিমোট Vercel প্রজেক্টে সরাসরি সিঙ্ক করা যায়নি।
- আপনার লোকাল টার্মিনাল থেকে `Production`, `Preview` ও `Development`-এ সেট করার কমান্ড নিচে দেওয়া হলো (`README.md`-এও সংরক্ষিত)।

## ৪. পূর্ণাঙ্গ অডিট ফলাফল
- **রুট ও Metadata:** ২৪/২৪ রুট (`/` থেকে `/track-order`, `/admin`, `/employee`, `/account`, `/desk`, `/products/[slug]`) — **০টি মিসিং Metadata**।
- **অ্যাসেট (`public/assets/`):** ৪৫/৪৫ রেফারেন্সকৃত অ্যাসেট — **০টি মিসিং ফাইল**।
- **অভ্যন্তরীণ লিংক:** **০টি ব্রোকেন লিংক**।
- **ফর্ম ও স্টোরেজ নিরাপত্তা:** **০টি নেটিভ `<select>`**, **০টি `<input type="date">`**, **০টি সরাসরি `fetch()`** (UI/services), **`localStorage` কেবল `src/services/localStorageStore.ts`-এ সীমাবদ্ধ**।
- **`L05` নীতি:** সব উল্লেখ কেবল `"বাসায় গিয়ে মাপ সেবা নেই"` ডিসক্লেইমার ও `excluded` ফ্ল্যাগে সীমাবদ্ধ।
- **হাইড্রেশন ও সিকিউরিটি:** `window.*` কেবল `useEffect`/ইভেন্ট হ্যান্ডলারে সীমাবদ্ধ; `CheckoutPageSection` রেন্ডার-টাইম র‍্যান্ডম ফিক্সড; `fieldSecurity.ts`-এ প্রোটোকল/ইভেন্ট স্ট্রিপিং সক্রিয়।

## ৫. যাচাইয়ের ফলাফল
- `git check-ignore -v .env .env.local` — **সুরক্ষিত (ট্র্যাক করা নেই)**।
- `npx tsc --noEmit` — **পাস (০ এরর)**।
- ১৬/১৬ টেস্ট সুইট — **পাস (১০০%)**।
- `NODE_ENV=production npx next build` — **পাস (৪৩/৪৩ স্ট্যাটিক/SSG রুট, ০ ওয়ার্নিং)**।

## ৬. সম্পন্ন অংশ (%)
- **পাবলিক পেজ (১৬টি পোশাক, ১২টি কাপড়, গ্যালারি, তথ্য-পাতা):** **১০০%**
- **৩টি ড্যাশবোর্ড ও RBAC অথ (`/admin`, `/employee`, `/account`, `/desk`, `/login`):** **১০০% (ডেমো MVP)**
- **SEO, `metadataBase`, JSON-LD, Favicon ও `.env` সুরক্ষা:** **১০০%**
- **সামগ্রিক ফ্রন্টএন্ড (ডেমো UI):** **~৯৯%**

## ৭. পরবর্তী UI / QA তালিকা
- অফিসিয়াল Facebook Page-এর চূড়ান্ত URL যাচাই (`লিঙ্ক যাচাইসাপেক্ষ` দেখানো হচ্ছে)।
- প্রকৃত ব্রাউজারে `৩৬০px`/`৭৬৮px`/`১৪৪০px` স্ক্রিনশট ও কিবোর্ড/প্রিন্ট ম্যানুয়াল QA (এই কনটেইনারে স্বয়ংক্রিয় ব্রাউজার স্ক্রিনশট নেওয়া হয়নি)।
- আপনার লোকাল মেশিন থেকে Vercel-এ Environment Variables সিঙ্ক।
- ভবিষ্যতে ব্যাকএন্ড পর্বে `FrappeTailorAdapter` সংযোগ।

## ৮. Git ও রিমোট পুশ নোট
- এই কনটেইনারে GitHub `origin` রিমোট কনফিগার করা নেই; কমিট স্থানীয়ভাবে `main` ও `feat/info-pages-2026-12-25` ব্রাঞ্চে রাখা হয়েছে (`.env`, `.env.local` ও `bun.lock` কমিটের বাইরে)।
