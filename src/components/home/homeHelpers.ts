/**
 * বসুন্ধরা টেইলার্স — ০২-প্রথম-পাতা / ০১-হোমপেজ বিশুদ্ধ সহায়ক ফাংশনসমূহ
 * একক উৎস: নমুনা-তথ্য.json (via tailorService)। কোনো কল্পিত হার বা L05 নেই।
 */

import { Fabric, FaqItem, GarmentCategory, Product, SiteInfo } from '../../domain/types';

export const HERO_BANNER_SRC = '/assets/aistudio/________fa32c63b.png';
export const PRODUCT_SPRITE_SRC = '/assets/aistudio/______-____989d9f1c.png';

export type SpriteCell = 'panjabi' | 'jubba' | 'pajama' | 'fabric';

export interface ApprovedReview {
  id: string;
  authorBn: string;
  textBn: string;
  verified: boolean;
  consented: boolean;
  published: boolean;
}

export interface HomeFaqEntry {
  id: string;
  questionBn: string;
  answerBn: string;
}

export const HOME_CATEGORY_CARDS: readonly {
  category: GarmentCategory;
  titleBn: string;
  subBn: string;
  sprite: SpriteCell;
}[] = [
  { category: 'panjabi', titleBn: 'পাঞ্জাবি', subBn: 'ব্যান্ড কলার ও নকশাসহ', sprite: 'panjabi' },
  { category: 'jubba', titleBn: 'জুব্বা', subBn: 'দীর্ঘ কাট ও গোপন প্লাকেট', sprite: 'jubba' },
  { category: 'pajama', titleBn: 'পায়জামা', subBn: 'কোমর ও মুহুরির নিখুঁত মাপ', sprite: 'pajama' },
];

export const HOME_ORDER_STEPS: readonly {
  noBn: string;
  titleBn: string;
  descBn: string;
}[] = [
  { noBn: '০১', titleBn: 'পোশাক বাছুন', descBn: 'পাঞ্জাবি, জুব্বা বা পায়জামার নকশা নির্বাচন করুন।' },
  { noBn: '০২', titleBn: 'মাপ দিন', descBn: 'অনলাইনে নিজে মাপ দিন (নতুন বা আগের মাপ) অথবা দোকানে এসে মাপ দিন।' },
  { noBn: '০৩', titleBn: 'খরচ দেখুন', descBn: 'কাপড়, সেলাই মজুরি ও বাড়তি কাজের আলাদা হিসাব।' },
  { noBn: '০৪', titleBn: 'অনুরোধ পাঠান', descBn: 'দোকান দাম ও সম্ভাব্য তারিখ যাচাই করে নিশ্চিত করবে।' },
];

/**
 * ০৩-নির্বাচিত-ডিজাইন: সর্বোচ্চ ৪টি প্রকাশিত পণ্য (published === true)।
 */
export function selectFeaturedProducts(products: Product[], limit = 4): Product[] {
  const safeLimit = Math.max(0, Math.min(4, limit));
  return products.filter((p) => p.published).slice(0, safeLimit);
}

/**
 * ০৩-নির্বাচিত-ডিজাইন: পণ্যের নিজস্ব ঘর।
 * পণ্যের-ছবি.png-এ গাঢ় সবুজ পাঞ্জাবি (P1), আইভরি জুব্বা (P2), সাদা পায়জামা (P3) আছে।
 * ভিন্ন/নতুন রঙের পণ্যের নিজস্ব ঘর না থাকলে null ফেরত দেবে যাতে 'ছবি আসছে' দেখানো যায়।
 */
export function getProductSpriteCell(product: Product): SpriteCell | null {
  if (product.id === 'P1' && product.category === 'panjabi') return 'panjabi';
  if (product.id === 'P2' && product.category === 'jubba') return 'jubba';
  if (product.id === 'P3' && product.category === 'pajama') return 'pajama';
  return null;
}

/**
 * ০৫-কাপড়ের-সংগ্রহ: চতুর্থ ঘরের সবুজ বুনন কেবল গাঢ় সবুজ (F1) সুতির জন্য;
 * অন্য রঙের কাপড়ে ভুল ছবি দেখানো হবে না।
 */
export function getFabricSpriteCell(fabric: Fabric): SpriteCell | null {
  if (fabric.id === 'F1') return 'fabric';
  return null;
}

/**
 * ০৯-মতামত: সম্মতিসহ যাচাই করা ও প্রকাশযোগ্য মতামত ছাড়া কিছুই দেখানো যাবে না।
 */
export function getApprovedReviews(reviews: ApprovedReview[]): ApprovedReview[] {
  return reviews.filter((r) => r.verified && r.consented && r.published && r.textBn.trim().length > 0);
}

/**
 * ১০-দোকানের-ঠিকানা: যাচাইকৃত ঠিকানা ও ম্যাপ থাকলেই বিস্তারিত দেখানো হবে।
 */
export function hasVerifiedShopLocation(site: SiteInfo | null): boolean {
  return Boolean(site?.mapVerified && site.address && site.address.trim().length > 0);
}

/**
 * ১১-সাধারণ-প্রশ্ন: নির্দেশনা অনুযায়ী প্রথম দুটি প্রশ্ন নিশ্চিত রাখা।
 */
export function buildHomeFaqs(faqsFromService: FaqItem[]): HomeFaqEntry[] {
  const customFabricFaq = faqsFromService.find((q) => q.questionBn.includes('নিজের কাপড়'));
  return [
    {
      id: customFabricFaq?.id ?? 'home-faq-fabric',
      questionBn: 'নিজের কাপড় দেওয়া যাবে?',
      answerBn: customFabricFaq?.answerBn ?? 'অর্ডারে নিজের কাপড় নির্বাচন করুন।',
    },
    {
      id: 'home-faq-measure',
      questionBn: 'আগের মাপ কোথায় পাব?',
      answerBn: 'প্রবেশ করে আমার মাপ খুলুন।',
    },
  ];
}

export interface HeroSlideItem {
  id: string;
  titleBn: string;
  subtitleBn: string;
  imageSrc: string;
  altBn: string;
  ctaLabelBn: string;
  href: string;
  /** মূল সম্পূর্ণ ব্যানার ছবি (বামে খালি ও ডানে মডেল) */
  isFullBanner?: boolean;
  objectPositionClass?: string;
}

export interface CoreGarmentCard {
  id: string;
  nameBn: string;
  nameEn: string;
  descBn: string;
  imageSrc: string;
  altBn: string;
  href: string;
  orderHref: string;
  measureHref: string;
}

export interface WhyChooseFeature {
  id: string;
  titleBn: string;
  descBn: string;
  icon: 'ruler' | 'scissors' | 'layers' | 'clock';
}

/**
 * হোমপেজ হিরো ব্যানারের নতুন সমন্বিত মূল ছবি (ব্যবহারকারীর সংযুক্ত অ্যাসেট)
 */
export const PRIMARY_HERO_SLIDE_SRC = '/assets/aistudio/image_e80eba76.png';

/**
 * হোমপেজ হিরো ৫-সেকেন্ড স্লাইডার — ৪টি বাছাইকৃত হাই-কোয়ালিটি পোশাক ইমেজ
 */
export const HERO_SLIDER_ITEMS: readonly HeroSlideItem[] = [
  {
    id: 'slide-hero-showcase',
    titleBn: 'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স — মূল কালেকশন',
    subtitleBn: 'পাঞ্জাবি, জুব্বা, কোটি, ব্লেজার ও ব্লেজার প্যান্টের সমন্বিত কাস্টম ডিসপ্লে।',
    imageSrc: PRIMARY_HERO_SLIDE_SRC,
    altBn: 'পাঞ্জাবি, জুব্বা, কোটি ও ব্লেজারের সমন্বিত হিরো ব্যানার',
    ctaLabelBn: 'কালেকশন দেখুন',
    href: '/products',
    isFullBanner: true,
    objectPositionClass: 'object-[70%_20%]',
  },
  {
    id: 'slide-panjabi-jubba',
    titleBn: 'ট্র্যাডিশনাল প্রিমিয়াম পাঞ্জাবি ও জুব্বা',
    subtitleBn: 'ব্যান্ড কলার, সূক্ষ্ম সেলাই ও সুতি/লিনেন কাপড়ে আরামদায়ক ফিট।',
    imageSrc: '/assets/tailoring/panjabi-forest-cotton.jpg',
    altBn: 'ট্র্যাডিশনাল প্রিমিয়াম পাঞ্জাবি ও জুব্বা কালেকশন',
    ctaLabelBn: 'পাঞ্জাবি দেখুন',
    href: '/products?category=panjabi',
    objectPositionClass: 'object-center',
  },
  {
    id: 'slide-suit-blazer-koti',
    titleBn: 'কাস্টম স্যুট, ব্লেজার ও কোটি (Waistcoat)',
    subtitleBn: 'স্ট্রাকচার্ড কাঁধ, ফিনিশড লাইনিং ও টেইলর্ড ফরমাল কাট।',
    imageSrc: '/assets/tailoring/suit-navy-blazer.jpg',
    altBn: 'কাস্টম স্যুট, ব্লেজার ও কোটি ডিসপ্লে',
    ctaLabelBn: 'ব্লেজার দেখুন',
    href: '/products?q=ব্লেজার',
    objectPositionClass: 'object-center',
  },
  {
    id: 'slide-formal-blazer-pant',
    titleBn: 'ফরমাল ড্রেস ও ব্লেজার প্যান্ট সেট',
    subtitleBn: 'অফিস ও কর্পোরেট ব্যবহারের জন্য পরিপাটি বিস্পোক টেইলারিং।',
    imageSrc: '/assets/tailoring/shirt-white-bespoke.jpg',
    altBn: 'ফরমাল ড্রেস ও ব্লেজার প্যান্ট সেট',
    ctaLabelBn: 'মাপ দিন',
    href: '/measure',
    objectPositionClass: 'object-center',
  },
];

/**
 * আমাদের ৮টি পোশাক ও টেইলারিং সেবা — হোমপেজের ২য় সেকশন
 */
export const CORE_EIGHT_GARMENTS: readonly CoreGarmentCard[] = [
  {
    id: 'garment-panjabi',
    nameBn: 'পাঞ্জাবি',
    nameEn: 'Panjabi',
    descBn: 'ব্যান্ড কলার, নরম ম্যান্ডারিন বা হালকা এমব্রয়ডারিযুক্ত দৈনন্দিন ও উৎসবের পাঞ্জাবি।',
    imageSrc: '/assets/tailoring/panjabi-forest-cotton.jpg',
    altBn: 'গাঢ় সবুজ সুতি পাঞ্জাবি',
    href: '/products?category=panjabi',
    orderHref: '/custom-order',
    measureHref: '/measure',
  },
  {
    id: 'garment-jubba',
    nameBn: 'জুব্বা',
    nameEn: 'Jubba',
    descBn: 'দীর্ঘ কাট, গোপন প্লাকেট ও আরামদায়ক ফিনিশিংয়ে কাস্টম জুব্বা প্রস্তুতি।',
    imageSrc: '/assets/tailoring/jubba-charcoal-tailored.jpg',
    altBn: 'চারকোল কাস্টম জুব্বা',
    href: '/products?category=jubba',
    orderHref: '/custom-order',
    measureHref: '/measure',
  },
  {
    id: 'garment-pajama',
    nameBn: 'পায়জামা',
    nameEn: 'Pajama',
    descBn: 'কোমর ও মুহুরির নিখুঁত মাপে সুতি, লিনেন ও চুড়িদার কাটের আরামদায়ক পায়জামা।',
    imageSrc: '/assets/tailoring/pajama-ivory-linen.jpg',
    altBn: 'আইভরি লিনেন পায়জামা',
    href: '/products?category=pajama',
    orderHref: '/custom-order',
    measureHref: '/measure',
  },
  {
    id: 'garment-coat',
    nameBn: 'কোট',
    nameEn: 'Coat',
    descBn: 'প্রিন্স কোট ও ফরমাল কোটে মজবুত কাঁধের গঠন ও পরিপাটি লাইনিং।',
    imageSrc: '/assets/fabrics/28-editorial-suiting-denim.jpg',
    altBn: 'কোট তৈরির সুটিং কাপড়',
    href: '/products?q=কোট',
    orderHref: '/custom-order',
    measureHref: '/measure',
  },
  {
    id: 'garment-koti',
    nameBn: 'কোটি',
    nameEn: 'Koti / Waistcoat',
    descBn: 'পাঞ্জাবি বা শার্টের ওপর পরার জন্য নেহরু কলার ভেলভেট ও জ্যাকার্ড কোটি।',
    imageSrc: '/assets/fabrics/26-editorial-velvet-brocade.jpg',
    altBn: 'কোটি তৈরির ভেলভেট ও ব্রোকেড কাপড়',
    href: '/products?q=কোটি',
    orderHref: '/custom-order',
    measureHref: '/measure',
  },
  {
    id: 'garment-blazer',
    nameBn: 'ব্লেজার',
    nameEn: 'Blazer',
    descBn: 'স্মার্ট ফরমাল ও শীতকালীন অনুষ্ঠানের জন্য নিখুঁত ফিটিংয়ের কাস্টম ব্লেজার।',
    imageSrc: '/assets/tailoring/suit-navy-blazer.jpg',
    altBn: 'নেভি কাস্টম ব্লেজার',
    href: '/products?q=ব্লেজার',
    orderHref: '/custom-order',
    measureHref: '/measure',
  },
  {
    id: 'garment-formal-dress',
    nameBn: 'ফরমাল ড্রেস',
    nameEn: 'Formal Dress',
    descBn: 'অফিস ও কর্পোরেট ব্যবহারের জন্য পরিপাটি ফরমাল শার্ট ও প্যান্ট সেট।',
    imageSrc: '/assets/tailoring/shirt-white-bespoke.jpg',
    altBn: 'সাদা কাস্টম ফরমাল শার্ট ও ড্রেস সেট',
    href: '/products?q=ফরমাল ড্রেস',
    orderHref: '/custom-order',
    measureHref: '/measure',
  },
  {
    id: 'garment-blazer-pant',
    nameBn: 'ব্লেজার প্যান্ট',
    nameEn: 'Blazer Pant',
    descBn: 'ব্লেজার ও কোটের সাথে মানানসই ক্রিজ, ওয়েল্ট পকেট ও নিখুঁত কোমরের প্যান্ট।',
    imageSrc: '/assets/tailoring/garment-formal-trouser.svg',
    altBn: 'ব্লেজার প্যান্ট নকশা',
    href: '/products?q=ব্লেজার প্যান্ট',
    orderHref: '/custom-order',
    measureHref: '/measure',
  },
];

/**
 * কেন বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স? — ৪টি পরিষ্কার ফিচার কার্ড
 */
export const WHY_CHOOSE_FEATURES: readonly WhyChooseFeature[] = [
  {
    id: 'fit',
    titleBn: 'সূক্ষ্ম ফিটিং',
    descBn: 'আপনার নিজস্ব ও পরিবারের সদস্যদের মাপ আলাদা সংস্করণে সংরক্ষিত থাকে যেন প্রতিবারই আরামদায়ক ফিটিং পাওয়া যায়।',
    icon: 'ruler',
  },
  {
    id: 'craft',
    titleBn: 'যাচাইকৃত কাটিং ও সেলাই',
    descBn: 'মাপ যাচাইয়ের পর কাটিং শুরু হয় এবং প্রতিটি ধাপে মান পরীক্ষা করে প্রস্তুত করা হয়।',
    icon: 'scissors',
  },
  {
    id: 'custom',
    titleBn: 'কাস্টম ডিজাইন ও নিজস্ব কাপড়',
    descBn: 'কলার, হাতা, বোতাম ও এমব্রয়ডারি পছন্দমতো বেছে নিন—নিজের কাপড় আনলে আলাদা ট্যাগে হিসাব রাখা হয়।',
    icon: 'layers',
  },
  {
    id: 'delivery',
    titleBn: 'নির্ধারিত সময়ে ডেলিভারি',
    descBn: 'অর্ডারের সময় সম্ভাব্য প্রস্তুতির তারিখ জানানো হয় এবং একই অর্ডারের প্রস্তুত পোশাক আংশিক ডেলিভারিতেও সংগ্রহ করা যায়।',
    icon: 'clock',
  },
];

/**
 * বিস্তারিত FAQ — ৮টি প্রয়োজনীয় প্রশ্ন-উত্তর (L05-মুক্ত ও যাচাইসাপেক্ষ তথ্যসহ)
 */
export function buildHomeDetailedFaqs(faqsFromService: FaqItem[]): HomeFaqEntry[] {
  const customFabricFaq = faqsFromService.find((q) => q.questionBn.includes('নিজের কাপড়'));
  return [
    {
      id: 'home-faq-garments',
      questionBn: 'আপনারা কোন কোন ধরনের পোশাক তৈরি করেন?',
      answerBn:
        'আমাদের এখানে ৮ ধরনের প্রধান পোশাক তৈরি করা হয়: পাঞ্জাবি, জুব্বা, পায়জামা, কোট, কোটি (ওয়েস্টকোট), ব্লেজার, ফরমাল ড্রেস (ফরমাল শার্ট/প্যান্ট সেট) এবং ব্লেজার প্যান্ট।',
    },
    {
      id: customFabricFaq?.id ?? 'home-faq-fabric',
      questionBn: 'নিজের কাপড় এনে সেলাই করা যাবে?',
      answerBn:
        customFabricFaq?.answerBn ??
        'হ্যাঁ, অর্ডারে নিজের কাপড় নির্বাচন করুন। কাপড় জমার পর আলাদা ট্যাগ নম্বরে হিসাব রাখা হবে এবং দোকানের স্টকের সঙ্গে মেশানো হবে না।',
    },
    {
      id: 'home-faq-measure',
      questionBn: 'কীভাবে মাপ দেব এবং আগের মাপ কোথায় পাব?',
      answerBn:
        'অনলাইনে নিজে মাপ দিতে পারবেন (নতুন বা আগের সংরক্ষিত মাপ বেছে) অথবা সরাসরি দোকানে এসে মাপ দিতে পারবেন। আগের মাপ দেখতে প্রবেশ করে "আমার মাপ" খুলুন। বাসায় গিয়ে মাপ নেওয়ার সেবা নেই।',
    },
    {
      id: 'home-faq-delivery',
      questionBn: 'পোশাক তৈরি ও ডেলিভারিতে সাধারণত কত সময় লাগে?',
      answerBn:
        'পোশাকের ধরন ও কাজের জটিলতা অনুযায়ী সাধারণত পায়জামা ৩–৫ দিন, পাঞ্জাবি ৫–৭ দিন, জুব্বা ৭–১০ দিন এবং কোট/ব্লেজার/স্যুট ১০–১৮ দিন (নমুনা সময়)। চূড়ান্ত তারিখ অর্ডার নিশ্চিতকরণের সময় জানানো হয়।',
    },
    {
      id: 'home-faq-alteration',
      questionBn: 'ফিটিংয়ে সমস্যা হলে মাপ সংশোধন (অল্টারেশন) করা যাবে কি?',
      answerBn:
        'কাটিংয়ের আগে নকশা বা মাপ পরিবর্তনের অনুরোধ করা যাবে। কাটিংয়ের পরে ফিটিং সংশোধনের জন্য ট্রায়াল বা যোগাযোগ পাতা থেকে আবেদন করা যাবে (১ বছর পর্যন্ত ফ্রি অল্টারেশন নীতি যাচাইসাপেক্ষ)।',
    },
    {
      id: 'home-faq-pricing',
      questionBn: 'সেলাই মজুরি ও কাপড়ের দাম কি আলাদাভাবে হিসাব হয়?',
      answerBn:
        'হ্যাঁ। কাপড়ের দাম ও সেলাই মজুরি আলাদাভাবে দেখানো হয়। নিজের কাপড় দিলে কেবল সেলাই মজুরি ও নির্বাচিত বাড়তি কাজের খরচ যোগ হয়।',
    },
    {
      id: 'home-faq-location',
      questionBn: 'দোকানের অবস্থান ও শাখার তথ্য কোথায় পাব?',
      answerBn:
        'প্রতিষ্ঠানের এলাকা মাদানী নগর, নারায়ণগঞ্জ সিটি কর্পোরেশনের ৩ নম্বর ওয়ার্ড, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ। বর্তমান মালিকানা, পূর্ণ রাস্তা-দোকান নম্বর, শাখার সংখ্যা ও খোলার সময় যাচাইসাপেক্ষ—বিস্তারিত যোগাযোগ পাতায় দেওয়া আছে।',
    },
    {
      id: 'home-faq-facebook',
      questionBn: 'অফিসিয়াল Facebook পেজের লিংক কী?',
      answerBn:
        'তালিকাভুক্ত Facebook পেজ ID: 61571978537828 (facebook.com/profile.php?id=61571978537828)। লিংকটির চূড়ান্ত মালিকানা ও অফিসিয়াল স্ট্যাটাস এখনো যাচাইসাপেক্ষ।',
    },
  ];
}
