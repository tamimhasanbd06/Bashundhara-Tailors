# কাজের রিপোর্ট — ০৯-গ্যালারি, অ্যাসেট ও কাস্টম ফর্ম

## ১. ধাপ ও নির্বাচিত ফিচার
একসঙ্গে সম্পন্ন হয়েছে:
1. **Git রিপোজিটরি ও ব্রাঞ্চ:** `.git` না থাকায় `git init -b main` করে `.gitignore`-এ `.aistudio/` যুক্ত করা হয়েছে এবং `feat/info-pages-2026-12-25` ব্রাঞ্চ তৈরি করে সব কাজ এই ব্রাঞ্চেই কমিট করা হয়েছে।
2. **আলাদা `/gallery` রুট:** হোমপেজের `০৭-গ্যালারি` সেকশনের সব লিংক `/gallery`-তে যুক্ত; ১৪টি নমুনা কার্ডে স্পষ্ট `নমুনা` লেবেল, ক্যাটাগরি ছাঁকনি, কিবোর্ড-বান্ধব (`Esc` ও `ArrowLeft`/`ArrowRight`, ফোকাস ফেরতসহ) বড় ছবি প্রিভিউ মোডাল, এবং `/products` ও `/custom-order` লিংক।
3. **১৪টি নতুন স্থানীয় অ্যাসেট ও টাইপযুক্ত অ্যাসেট সিস্টেম:** `public/assets/tailoring/`-এ ৬টি নতুন ফটো (`.jpg`) ও ৮টি নতুন ওয়াটারমার্কমুক্ত ভেক্টর নকশা/টেক্সচার (`.svg`); `src/components/assets/`-এ `assetManifest.ts` ও `TailorAssetImage.tsx` (`alt`, `referrerPolicy="no-referrer"`, `loading="lazy"`, `onError` ফলব্যাক `ছবি আসছে`)।
4. **কাস্টম ফর্ম, ড্রপডাউন ও বাংলা ডেট পিকার + ফিল্ড-ভিত্তিক সিকিউরিটি:** `src/components/forms/`-এ `CustomInput`, `CustomTextarea`, `CustomSelect` (ডিফল্ট `<select>` ছাড়া), `CustomDatePicker` (ডিফল্ট `<input type="date">` ছাড়া), এবং `fieldSecurity.ts` (HTML/script স্যানিটাইজেশন, বাংলা/ইংরেজি অঙ্কসহ বাংলাদেশি মোবাইল ও মাস্কিং, সংখ্যা/রেঞ্জ গার্ড, ক্যালেন্ডার তারিখ সীমা ও enum হুইটলিস্ট)।

কোনো বাস্তব ডাটাবেজ বা ব্যাকএন্ড নেই, UI থেকে সরাসরি `fetch`/`localStorage` নেই, `Next.js (App Router) + TypeScript (strict: true)` লক্ষ্য স্থাপত্য অক্ষুণ্ণ এবং **`L05` (বাসায় গিয়ে মাপ) স্থায়ীভাবে বাদ**।

## ২. আগের সংস্করণ / নতুন সংস্করণ
- **আগের সংস্করণ:** `.git` রিপোজিটরি ছিল না; `/gallery` রুট ছিল না (হোমপেজ `/products`-এ যেত); `public/assets/`-এ কেবল `brand-logo.webp`, `প্রচ্ছদ.png` ও `পণ্যের-ছবি.png` ছিল; পুনঃব্যবহারযোগ্য কাস্টম ড্রপডাউন/বাংলা ডেট পিকার ও কেন্দ্রীভূত ফিল্ড সিকিউরিটি মডিউল ছিল না।
- **নতুন সংস্করণ:**
  - `.git` + `feat/info-pages-2026-12-25` ব্রাঞ্চ সক্রিয় ও ক্লিন কমিট সম্পন্ন।
  - `public/assets/tailoring/`-এ ১৪টি নতুন স্থানীয় অ্যাসেট (পাঞ্জাবি, কাবলি, জুব্বা, পায়জামা, শার্ট, স্যুট, ফর্মাল প্যান্ট, ৪টি কাপড়ের বুনন, কর্মশালা কাটিং টেবিল, অল্টারেশন ও মাপের খাতা)।
  - `src/components/assets/{assetManifest.ts,TailorAssetImage.tsx,index.ts}` — টাইপযুক্ত রেজিস্ট্রি ও নিরাপদ ইমেজ রেন্ডারার।
  - `src/components/forms/{fieldSecurity.ts,CustomInput.tsx,CustomTextarea.tsx,CustomSelect.tsx,CustomDatePicker.tsx,index.ts}` — ≥`44px` স্পর্শক্ষেত্র ও কিবোর্ড অ্যাক্সেসিবল কাস্টম ফর্ম কিট।
  - `src/components/gallery/GalleryPageSection.tsx` + `src/pages/GalleryPage.tsx` + `src/App.tsx` (`/gallery`) + `src/pages/HomePage.tsx` (`০৭-গ্যালারি` লিংক `/gallery`-তে)।

## ৩. পরিবর্তিত ফাইল ও যুক্তি
- `.gitignore`: `.aistudio/` উপেক্ষা করতে হালনাগাদ।
- `public/assets/tailoring/*` (১৪টি নতুন ফাইল): ৬টি `.jpg` + ৮টি `.svg` (ওয়াটারমার্কমুক্ত, অফলাইন-বান্ধব)।
- `src/components/assets/{assetManifest.ts,TailorAssetImage.tsx,index.ts}` (নতুন): টাইপযুক্ত অ্যাসেট ম্যানিফেস্ট ও ফলব্যাকসহ ইমেজ কম্পোনেন্ট।
- `src/components/forms/{fieldSecurity.ts,CustomInput.tsx,CustomTextarea.tsx,CustomSelect.tsx,CustomDatePicker.tsx,index.ts}` (নতুন): কাস্টম ফর্ম UI ও ফিল্ড-ভিত্তিক সিকিউরিটি ভ্যালিডেশন।
- `src/components/gallery/GalleryPageSection.tsx`, `src/pages/GalleryPage.tsx` (নতুন): আলাদা `/gallery` পেজ, প্রিভিউ মোডাল ও প্রাক-যাচাই ফর্ম।
- `src/App.tsx`: `/gallery` রুট যুক্ত।
- `src/pages/HomePage.tsx`: `০৭-গ্যালারি` বাটন ও কার্ডগুলো `/gallery`-তে সংযুক্ত।
- `src/components/assets/__tests__/assetsAndGallery.test.ts` ও `src/components/forms/__tests__/fieldSecurity.test.ts` (নতুন): অ্যাসেট অস্তিত্ব ও সিকিউরিটি পরীক্ষা।
- `docs/handoff/09-গ্যালারি-অ্যাসেট-ও-কাস্টম-ফর্ম-report.md`, `docs/handoff/STATUS.md`, `README.md`: রিপোর্ট, খাতা ও README হালনাগাদ।

## ৪. কমান্ড এবং পরিবেশ
- `git init -b main && git checkout -b feat/info-pages-2026-12-25`
- `npx tsx src/components/assets/__tests__/assetsAndGallery.test.ts`
- `npx tsx src/components/forms/__tests__/fieldSecurity.test.ts`
- `npx tsx src/components/info/__tests__/infoPages.test.ts`
- `npx tsx src/components/home/__tests__/homePage.test.ts`
- `npx tsx src/components/desk/__tests__/desk.test.ts`
- `npx tsx src/components/account/__tests__/account.test.ts`
- `npx tsx src/adapters/__tests__/adapter.contract.test.ts`
- `npm run build` (`vite build`) ও `npm run lint` (`tsc --noEmit`)
- `grep -rnIE 'localStorage|sessionStorage|\bfetch\(|<select|type="date"|dangerouslySetInnerHTML|innerHTML' src/components/assets src/components/forms src/components/gallery src/pages/GalleryPage.tsx`

## ৫. পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ
| পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ |
| :--- | :--- | :--- | :--- | :--- |
| বিল্ড ও টাইপচেক | কোনো ত্রুটি ছাড়াই সম্পন্ন | `vite build` ও `tsc --noEmit` পাস | সফল | টুল আউটপুট সফল |
| অ্যাসেট ও গ্যালারি পরীক্ষা | ৪/৪ পাস (১৪টি ফাইল বিদ্যমান, অনন্য ID, বাহ্যিক URL ও `L05` মুক্ত) | ৪/৪ পাস | সফল | `ALL 4 ASSET & GALLERY TESTS PASSED` |
| ফিল্ড সিকিউরিটি পরীক্ষা | ৫/৫ পাস (স্যানিটাইজেশন, মোবাইল মাস্কিং, সংখ্যা/রেঞ্জ, তারিখ গার্ড, হুইটলিস্ট) | ৫/৫ পাস | সফল | `ALL 5 FIELD SECURITY TESTS PASSED` |
| রিগ্রেশন পরীক্ষা | আগের সব পরীক্ষা পাস | তথ্য-পাতা ৬/৬, হোমপেজ ৭/৭, ডেস্ক ৬/৬, অ্যাকাউন্ট ৬/৬, অ্যাডাপ্টার ১১/১১ পাস | সফল | সব PASS |
| নিষিদ্ধ কল ও নেটিভ কন্ট্রোল grep | শূন্য কোড ব্যবহার | ০ কার্যকর ব্যবহার (শুধু মন্তব্যে ব্যাখ্যা) | সফল | grep CLEAN |
| ৩৬০/৭৬৮/১৪৪০ px ব্রাউজার রান | ওভারফ্লো নেই | এই টার্মিনালে স্বয়ংক্রিয় ব্রাউজার রান নেই | চালানো হয়নি | রেসপন্সিভ গ্রিড ও ≥`44px` স্পর্শক্ষেত্র ব্যবহৃত |

## ৬. মোবাইল ও ডেস্কটপের প্রমাণ
- স্বয়ংক্রিয় স্ক্রিনশট এই পরিবেশে ক্যাপচার করা যায়নি।
- গ্যালারি গ্রিড মোবাইলে ১, ট্যাবলেটে ২ ও ডেস্কটপে ৩ কলাম (`aspect-[4/3]` অভিন্ন অনুপাত); প্রাক-যাচাই ফর্ম মোবাইলে ১ ও `md:`-এ ২ কলাম; সব বাটন, ড্রপডাউন, ক্যালেন্ডার ও মোডাল বন্ধ বাটনে ≥`44px` স্পর্শক্ষেত্র।

## ৭. বাকি ত্রুটি ও পূর্বাবস্থায় ফেরার উপায়
- Git রিমোট `origin` এখনো যুক্ত নেই; তাই এখান থেকে রিমোটে পুশ করা হয়নি (নিচের কমান্ডে রিমোট যুক্ত করে পুশ করুন)।
- গ্যালারির সব ছবি/নকশা `নমুনা` হিসেবে চিহ্নিত; দোকানের চূড়ান্ত আসল ছবি মালিকের অনুমোদনের পর বদলাতে হবে।
- পূর্বাবস্থায় ফেরার উপায়: `git revert HEAD` অথবা আগের কমিটে চেকআউট।

## ৮. পরবর্তী অনুমোদিত ধাপ ও পুশ নির্দেশনা
- সক্রিয় ব্রাঞ্চ: `feat/info-pages-2026-12-25`
- কমিট মেসেজ: `feat(gallery,assets,forms): add 14 local assets, /gallery route, custom form controls with field security, and git branch setup`
- রিমোট `origin` যুক্ত করে পুশ করার কমান্ড:
  ```bash
  git remote add origin <YOUR_GITHUB_REPO_URL>
  git push -u origin feat/info-pages-2026-12-25
  ```
- **বাকি কাজ:** অফিসিয়াল Facebook Page URL যাচাই, ৩৬০/৭৬৮/১৪৪০ px লাইভ ব্রাউজার স্ক্রিনশট/কিবোর্ড যাচাই, ও প্রোডাকশনের জন্য Next.js App Router স্থানান্তর (`ARCHITECTURE.md`)।
