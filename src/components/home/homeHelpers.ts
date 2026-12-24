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
