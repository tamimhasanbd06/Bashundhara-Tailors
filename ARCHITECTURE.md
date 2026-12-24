# বসুন্ধরা টেইলার্স — স্থাপত্য ও চূড়ান্ত সিদ্ধান্ত

## ১. বাধ্যতামূলক স্ট্যাক যাচাই ও বর্তমান অবস্থা (সৎ অডিট)
- **চূড়ান্ত লক্ষ্য স্থাপত্য:** `Next.js (App Router) + TypeScript (strict)`।
- **বর্তমান রানটাইম (AI Studio Build প্রিভিউ কন্টেইনার):**
  - `react: ^19.0.1`, `react-dom: ^19.0.1`
  - `vite: ^8.3.0`, `@vitejs/plugin-react: ^6.1.1`
  - `tailwindcss: ^4.3.3`, `@tailwindcss/vite: ^4.3.3`
  - `typescript: ^7.0.2` (`tsconfig.json`-এ `"strict": true` সক্রিয়)
  - `lucide-react: ^0.546.0`
- **কেন AI Studio Build প্রিভিউর ভেতরে Vite এখনই সরানো হয়নি:**
  1. এই প্রিভিউ প্ল্যাটফর্মের বিল্ড/হোস্টিং সার্ভার `vite --port=3000 --host=0.0.0.0` ও `vite.config.ts` (`copy-unbundled-src-assets`, `DISABLE_HMR`)-এর ওপর নির্ভরশীল। এখান থেকে Vite মুছে `next dev` বসালে লাইভ প্রিভিউ ও `compile_applet` ভেঙে যাবে।
  2. Next.js App Router-এ (`src/app/...`) স্থানান্তর করতে সব রুট ফাইল একসাথে বদলাতে হবে, যা এক-ধাপ-এক-কাজ নিয়মের বিপরীত।
- **বাস্তব Next.js প্রস্তুতি:**
  - `src/domain`, `src/services`, `src/adapters/mock`, `src/adapters/frappe`, `src/data`, `src/components/*`, এবং `src/pages/*`-এর সমস্ত লজিক ফ্রেমওয়ার্ক-নিরপেক্ষ ও `strict: true`।
  - বাইরে বা প্রোডাকশন রিপোতে Next.js (`output: 'export'`) চালানোর ধাপ:
    1. `next`, `react`, `react-dom`, `tailwindcss`, `typescript`-এর সামঞ্জস্যপূর্ণ সর্বশেষ ভার্সন ইনস্টল করুন।
    2. `src/app/layout.tsx`, `src/app/page.tsx` ও `src/app/<route>/page.tsx` র‍্যাপার বসিয়ে `src/pages/*` কম্পোনেন্ট যুক্ত করুন।
    3. `VITE_DATA_SOURCE` → `NEXT_PUBLIC_DATA_SOURCE` পরিবর্তন করুন।
    4. `src/app/globals.css`-এ `src/index.css` টোকেন ও প্রিন্ট নিয়ম রাখুন।

## ২. স্থায়ী ব্যবসায়িক ও স্থাপত্য সিদ্ধান্তসমূহ
1. **মাপ প্রদানের নীতি (`L05` সম্পূর্ণ বাদ):**
   - **বাসায় গিয়ে মাপ নেওয়া (Home Measurement)** এই প্রকল্পে কখনোই রাখা হবে না।
   - অনুমোদিত দুটি পদ্ধতি: (ক) গ্রাহক নিজে ফ্রন্টএন্ড থেকে মাপ দেবেন (নতুন বা আগের সংরক্ষিত মাপ), অথবা (খ) সরাসরি দোকানে এসে মাপ দিয়ে যাবেন।
2. **একক প্রাথমিক তথ্য উৎস (`০৫-অ্যাসেট`):**
   - `src/data/নমুনা-তথ্য.json` — একমাত্র seed।
   - `src/data/মাপের-ছক.json` — মাপ ফর্মের একমাত্র ছক।
   - `src/index.css` — `ব্র্যান্ড.css` ও `প্রিন্ট.css`-এর টোকেন ও প্রিন্ট নিয়ম।
   - `public/assets/brand-logo.webp` — `লোগোর-দৃশ্য.html` থেকে নিষ্কাশিত অনুমোদিত লোগো (`১৩০px` হেডার / `১১২px` ফুটার)।
   - `public/assets/aistudio/________fa32c63b.png` (`প্রচ্ছদ.png`) ও `public/assets/aistudio/______-____989d9f1c.png` (`পণ্যের-ছবি.png`)।
3. **সেবা স্তরের সীমানা:**
   - UI থেকে সরাসরি `fetch` বা `localStorage` নিষিদ্ধ; কেবল `tailorService` পোর্ট ও `MockTailorAdapter` / `FrappeTailorAdapter` ব্যবহারযোগ্য।
   - অজানা ডেটা সোর্সে অ্যাপ নিরাপদে বন্ধ হবে (`resolveDataSource` fail-closed)।
