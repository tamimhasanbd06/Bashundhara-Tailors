# কাজের রিপোর্ট — ০৩-ক্যাটালগ / ০৩-কাপড়ের-ক্যাটালগ

## ১. ধাপ ও নির্বাচিত ফিচার
`২-ফ্রন্টএন্ড/০৩-ক্যাটালগ/০৩-কাপড়ের-ক্যাটালগ` (`/fabrics`) — উপাদান ০১ (`কাপড়ের-কার্ড`) ও ০২ (`খুচরা-বিক্রি`), ফিচার `A02` ডেমো, সেবা `listFabrics`। `ProductsPage`, `ProductDetailPage`, `PricingPage` ও অন্য কোনো রুট বা ড্যাশবোর্ড ফাইল বদলানো হয়নি।

## ২. আগের সংস্করণ / নতুন সংস্করণ
- **আগের সংস্করণ (`FabricsPage`):** পুরোনো `GarmentArt` SVG ব্যবহৃত হচ্ছিল, URL query সিঙ্ক ছিল না, দৃশ্যমান লেবেল ছিল না, `স্টক শেষ` / অপ্রকাশিত গার্ড ছিল না, নিজের কাপড়ে অর্ডার করার খুচরা নীতি সেকশন ছিল না, এবং `listFabrics` ত্রুটিতে কোনো ত্রুটি/পুনঃচেষ্টা UI ছিল না।
- **নতুন সংস্করণ (`FabricsPageSection`):**
  - `০১-কাপড়ের-কার্ড`: `পণ্যের-ছবি.png`-এর চতুর্থ ঘরের সবুজ বুনন (`fabric`) **কেবল `F1` কাপড়ের জন্য**; অন্য কাপড়ে (`F2`, `F3`, `F4`) ভুল ছবি না দেখিয়ে সঠিক `swatchHex`-সহ `ছবি আসছে` ফলব্যাক।
  - URL-সিঙ্কড রং ছাঁকনি (`?color=...`), দৃশ্যমান লেবেল (`রং অনুযায়ী ছাঁকুন`), `নমুনা-তথ্য.json` `R1` একক উৎস (`F1` দর `৳২৮০ / গজ` ও প্রাপ্য `৭৫ গজ`), ক্রয়মূল্য গোপন, `স্টক শেষ` / `বন্ধ — অর্ডার অযোগ্য` গার্ড এবং শূন্য ফলে `সব রং দেখুন`।
  - `০২-খুচরা-বিক্রি`: `নিজের কাপড়ে অর্ডার করুন` CTA (`/custom-order?source=customer`), দোকানের ও গ্রাহকের কাপড়ের স্পষ্ট নীতি, এবং `L05` (বাসায় গিয়ে মাপ) ছাড়া কেবল ২টি অনুমোদিত মাপ পদ্ধতি (অনলাইনে নিজে বা দোকানে এসে)।

## ৩. পরিবর্তিত ফাইল ও যুক্তি
- `src/components/catalog/fabricsHelpers.ts` (নতুন): `F1`-এ সীমাবদ্ধ ৪র্থ ঘরের sprite নির্বাচন, URL color query পার্স/সিরিয়ালাইজ, স্টক/প্রকাশনা গার্ড, খুচরা/গ্রাহক-কাপড়ের লিংক ও নীতি (`L05` বাদ)।
- `src/components/catalog/FabricsPageSection.tsx` (নতুন): `০১-কাপড়ের-কার্ড`, `০২-খুচরা-বিক্রি` এবং লোডিং/খালি/ত্রুটি-পুনঃচেষ্টা UI।
- `src/pages/CatalogPages.tsx`: কেবল `FabricsPage` এক্সপোর্ট ডেলিগেট করা হয়েছে এবং এখন অব্যবহৃত `GarmentArt` ও `Fabric` ইমপোর্ট সরানো হয়েছে।
- `src/components/catalog/__tests__/fabricsPage.test.ts` (নতুন): ৬টি ইউনিট ও সেবা ত্রুটি পরীক্ষা।
- `docs/handoff/03-কাপড়ের-ক্যাটালগ-report.md`, `docs/handoff/STATUS.md`, `README.md`: হ্যান্ডঅফ খাতা, রিপোর্ট ও কমিট ইতিহাস হালনাগাদ।

## ৪. কমান্ড এবং পরিবেশ
- `npm run lint` (`tsc --noEmit` strict)
- `npm run build` (`vite build`)
- `npx tsx src/components/catalog/__tests__/fabricsPage.test.ts`
- `npx tsx src/components/catalog/__tests__/productDetailPage.test.ts`
- `npx tsx src/components/catalog/__tests__/productsPage.test.ts`
- `npx tsx src/components/home/__tests__/homePage.test.ts`
- `npx tsx src/components/shell/__tests__/layoutShell.test.ts`
- `npx tsx src/adapters/__tests__/adapter.contract.test.ts`
- `grep -rnIE 'localStorage|sessionStorage|\bfetch\(' src/components src/pages`

## ৫. পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ
| পরীক্ষা | প্রত্যাশিত | প্রকৃত | অবস্থা | প্রমাণ |
| :--- | :--- | :--- | :--- | :--- |
| বিল্ড ও টাইপচেক | কোনো ত্রুটি ছাড়াই সম্পন্ন | `vite build` ও `tsc --noEmit` পাস | সফল | টুল আউটপুট সফল |
| `০১-কাপড়ের-কার্ড` (৪র্থ ঘর কেবল `F1`) | `F1`→`fabric`, `F2/F3/F4`→`null` | সব শর্ত পাস | সফল | `fabricsPage.test.ts` PASS |
| `নমুনা-তথ্য.json` `R1` ও ক্রয়মূল্য গোপন | `F1` ২৮০৳ ও ৭৫ গজ; `purchaseRateMinor` নেই | সব শর্ত পাস | সফল | `fabricsPage.test.ts` PASS |
| রং ফিল্টার ও URL query | অনুমোদিত রঙে সিঙ্ক, অজানায় খালি | সব শর্ত পাস | সফল | `fabricsPage.test.ts` PASS |
| স্টক ও প্রকাশনা গার্ড | শূন্য মজুত বা অপ্রকাশিতে অর্ডার বন্ধ | সব শর্ত পাস | সফল | `fabricsPage.test.ts` PASS |
| `০২-খুচরা-বিক্রি` ও `L05` বাদ | নিজের কাপড় লিংক ও কেবল ২টি মাপ পদ্ধতি | সব শর্ত পাস | সফল | `fabricsPage.test.ts` PASS |
| `listFabrics` ত্রুটি ও রিগ্রেশন | `NETWORK` ধরা পড়ে; আগের সব পরীক্ষা পাস | বিস্তারিত ৬/৬, ক্যাটালগ ৫/৫, হোম ৭/৭, শেল ৬/৬, অ্যাডাপ্টার ১১/১১ | সফল | সব PASS |
| UI-তে `fetch`/`localStorage` | শূন্য কোড ব্যবহার | ০ ব্যবহার (শুধু নিষেধাজ্ঞা মন্তব্য ম্যাচ) | সফল | grep CLEAN |
| ৩৬০/৭৬৮/১৪৪০ px ব্রাউজার ও স্ক্রিনশট | ওভারফ্লো নেই | এই টার্মিনালে স্বয়ংক্রিয় ব্রাউজার রান নেই | চালানো হয়নি | রেসপন্সিবল `sm:/lg:` গ্রিড যুক্ত |

## ৬. মোবাইল ও ডেস্কটপের প্রমাণ
- স্বয়ংক্রিয় স্ক্রিনশট এই পরিবেশে ক্যাপচার করা যায়নি।
- ডেস্কটপে (`lg:`) ৪ কলাম, ট্যাবলেটে (`sm:`) ২ কলাম ও মোবাইলে ১ কলাম; প্রতিটি ইনপুট ও বোতামের ন্যূনতম উচ্চতা `৪৪px–৪৮px`।

## ৭. বাকি ত্রুটি ও পূর্বাবস্থায় ফেরার উপায়
- AI Studio Build কন্টেইনার Vite-নির্ভর হওয়ায় Next.js App Router স্থানান্তর গাইড `ARCHITECTURE.md`-এ রাখা হয়েছে; এই ধাপে ফ্রেমওয়ার্ক বদলানো হয়নি।
- পূর্বাবস্থায় ফেরার উপায়: GitHub-এ আগের কমিটে রিসেট অথবা `src/components/catalog/{fabricsHelpers.ts,FabricsPageSection.tsx,__tests__/fabricsPage.test.ts}` সরিয়ে `CatalogPages.tsx`-এর আগের `FabricsPage` ফিরিয়ে আনা।

## ৮. পরবর্তী অনুমোদিত ধাপ
- প্রস্তাবিত কমিট মেসেজ: `feat(catalog): implement fabrics catalog with F1-only weave sprite, URL color filter, and retail policy (03-কাপড়ের-ক্যাটালগ)`
- পরবর্তী একক ধাপ: `০৩-ক্যাটালগ / ০৪-মজুরির-তালিকা` (`/pricing`)।
