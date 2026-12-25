# ১৩ — ক্যাটালগ কাস্টম সিলেক্ট ও Vercel কনফিগ রিপোর্ট

তারিখ: `২৫ ডিসেম্বর ২০২৬`  
ব্রাঞ্চ: `feat/info-pages-2026-12-25`

## ১. এই ধাপে কী করা হয়েছে
- ক্যাটালগ পাতার বাকি **৬টি নেটিভ `<select>`** উপাদানকে কিবোর্ড-অ্যাক্সেসিবল ও `≥44px` স্পর্শক্ষেত্রযুক্ত `CustomSelect` কম্পোনেন্টে রূপান্তর করা হয়েছে:
  - `src/components/catalog/ProductsPageSection.tsx` (৪টি): `bt-sort-mobile`, `bt-catalog-cat`, `bt-catalog-color`, `bt-catalog-sort` (পাশাপাশি অনুসন্ধান লেবেল টাইপোগ্রাফি সমতায় আনা হয়েছে)।
  - `src/components/catalog/PricingPageSection.tsx` (১টি): `bt-pricing-product`।
  - `src/components/catalog/FabricsPageSection.tsx` (১টি): `bt-fabric-color`।
- প্রজেক্টের রুটে `vercel.json` তৈরি করে `{ "framework": "nextjs" }` সেট করা হয়েছে, যাতে Vercel আর `No Output Directory named "dist" found` ত্রুটি না দেয়।
- `package.json`-এর `clean` স্ক্রিপ্ট থেকে অব্যবহৃত `dist` রেফারেন্স সরানো হয়েছে (`rm -rf .next out`)।

## ২. মূল ফাইলসমূহ
- নতুন: `vercel.json`, `docs/handoff/13-ক্যাটালগ-সিলেক্ট-ও-Vercel-কনফিগ-report.md`
- হালনাগাদ: `package.json`, `src/components/catalog/ProductsPageSection.tsx`, `src/components/catalog/PricingPageSection.tsx`, `src/components/catalog/FabricsPageSection.tsx`, `docs/handoff/STATUS.md`, `README.md`

## ৩. স্থায়ী নিয়ম ও নিরাপত্তা যাচাই
- পুরো `src/`-এ এখন **০টি** নেটিভ `<select>` বা `<input type="date">` উপাদান আছে (কেবল `CustomSelect.tsx` ও `CustomDatePicker.tsx`-এর মন্তব্যে উল্লেখ রয়েছে)।
- `window.localStorage` কেবল কেন্দ্রীয় `src/services/localStorageStore.ts` ফাইলেই সীমাবদ্ধ।
- `package.json`-এ কোনো `dist` আউটপুট রেফারেন্স নেই।
- `L05` (বাসায় গিয়ে মাপ নেওয়া) সম্পূর্ণ বাদ, কোনো বাস্তব ডাটাবেজ বা UI থেকে সরাসরি `fetch` নেই, এবং একক JSON/ডিরেক্টরি ডেটা উৎস অক্ষুণ্ণ রয়েছে।

## ৪. পরীক্ষা ও বিল্ড ফলাফল
- `npx tsc --noEmit`: পাস (০টি এরর)।
- `NODE_ENV=production npx next build`: পাস (**২৮/২৮** স্ট্যাটিক/SSG রুট)।
- ১৫টি ইউনিট ও কন্ট্র্যাক্ট টেস্ট সুইট: **১৫/১৫ পাস** (`authAndStorage`, `assetsAndGallery`, `fieldSecurity`, `infoPages`, `desk`, `account`, `checkout`, `customOrder`, `pricingPage`, `fabricsPage`, `productDetailPage`, `productsPage`, `homePage`, `layoutShell`, `adapter.contract`)।

## ৫. সম্পন্ন অংশ (শতকরা হিসাব)
- **পাবলিক পেজ:** **১০০%** (সম্পূর্ণ নেটিভ `<select>`/`<input type="date">`-মুক্ত)
- **ড্যাশবোর্ড ও অথ (ডেমো MVP):** **~৯৫%**
- **Next.js App Router ও Vercel প্রস্তুতি:** **১০০%** (`vercel.json`-সহ)
- **সামগ্রিক ফ্রন্টএন্ড (ডেমো UI):** **~৯৮%**

## ৬. পরবর্তী UI ও QA তালিকা
- অফিসিয়াল Facebook Page-এর চূড়ান্ত URL যাচাই (`লিঙ্ক যাচাইসাপেক্ষ`)।
- ব্রাউজারে `৩৬০`, `৭৬৮` ও `১৪৪০` px লাইভ স্ক্রিনশট, প্রিন্ট প্রিভিউ এবং কিবোর্ড নেভিগেশন (`Arrow`/`Enter`/`Esc`/`Tab`) ম্যানুয়াল QA।
- ভবিষ্যতে ব্যাকএন্ড পর্বে `FrappeTailorAdapter` সংযোগ।

## ৭. সীমাবদ্ধতা ও সৎ ঘোষণা
- এই কন্টেইনারে স্বয়ংক্রিয় ব্রাউজার স্ক্রিনশট নেওয়া হয়নি।
- এই কন্টেইনারে `origin` গিট রিমোট কনফিগার করা নেই; তাই কমিট কেবল স্থানীয় `feat/info-pages-2026-12-25` ব্রাঞ্চে সংরক্ষিত রয়েছে।

## ৮. GitHub পুশ ও মার্জ কমান্ড
```bash
git push -u origin feat/info-pages-2026-12-25
git checkout main && git merge feat/info-pages-2026-12-25 && git push origin main
```
