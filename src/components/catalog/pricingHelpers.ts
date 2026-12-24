/**
 * বসুন্ধরা টেইলার্স — ০৩-ক্যাটালগ / ০৪-মজুরির-তালিকা বিশুদ্ধ সহায়ক ফাংশনসমূহ
 * একক উৎস: নমুনা-তথ্য.json (via tailorService)। কোনো কল্পিত হার বা L05 নেই।
 */

import { BRAND_DIRECTORY } from '../../data/brandDirectory';
import { parseLocaleDecimal } from '../../domain/format';
import { Product } from '../../domain/types';

/** seed.ts-এর emb-light ডিজাইন অপশন অনুযায়ী নমুনা এমব্রয়ডারি ফি (BDT পয়সা) */
export const EMBROIDERY_EXTRA_MINOR = 35000;

export const MAX_ESTIMATE_QTY = 99;

export interface PricingEstimate {
  qty: number;
  stitchingTotalMinor: number;
  extraTotalMinor: number;
  grandTotalMinor: number;
  embroideryApplicable: boolean;
}

/**
 * বাংলা বা ইংরেজি অঙ্কে পরিমাণ পার্স (কেবল ১–৯৯ পূর্ণসংখ্যা)।
 */
export function parsePricingQtyInput(raw: string): { qty: number | null; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { qty: null, error: 'পরিমাণ লিখুন (যেমন ১ বা 1)।' };
  }
  const parsed = parseLocaleDecimal(trimmed);
  if (parsed === null || !Number.isFinite(parsed) || !Number.isInteger(parsed)) {
    return { qty: null, error: 'সঠিক পূর্ণসংখ্যা লিখুন (যেমন ২ বা 2)।' };
  }
  if (parsed < 1 || parsed > MAX_ESTIMATE_QTY) {
    return { qty: null, error: 'পরিমাণ ১ থেকে ৯৯-এর মধ্যে হতে হবে।' };
  }
  return { qty: parsed, error: null };
}

/**
 * পণ্যে বাড়তি এমব্রয়ডারি কাজ প্রযোজ্য কি না (পায়জামায় প্রযোজ্য নয়)।
 */
export function isEmbroideryApplicable(product: Product | undefined): boolean {
  return Boolean(product && product.category !== 'pajama');
}

/**
 * কাপড় বাদে আনুমানিক সেলাই মজুরি ও বাড়তি কাজের হিসাব (BDT পয়সা)।
 */
export function calculateStitchingEstimate(input: {
  product: Product | undefined;
  qty: number;
  includeEmbroidery: boolean;
}): PricingEstimate {
  const safeQty = Math.max(0, Math.floor(input.qty));
  const embroideryApplicable = isEmbroideryApplicable(input.product);
  const unitStitching = input.product?.stitchingMinor ?? 0;
  const stitchingTotalMinor = unitStitching * safeQty;
  const extraTotalMinor =
    embroideryApplicable && input.includeEmbroidery ? EMBROIDERY_EXTRA_MINOR * safeQty : 0;

  return {
    qty: safeQty,
    stitchingTotalMinor,
    extraTotalMinor,
    grandTotalMinor: stitchingTotalMinor + extraTotalMinor,
    embroideryApplicable,
  };
}

/**
 * ০৪-মজুরির-তালিকা নীতি নোট (L05 সম্পূর্ণ বাদ, যাচাইসাপেক্ষ অল্টারেশন নোট)।
 */
export const PRICING_POLICY_NOTES: readonly { id: string; titleBn: string; bodyBn: string }[] = [
  {
    id: 'separate-billing',
    titleBn: 'মজুরি ও কাপড় আলাদা হিসাব',
    bodyBn: 'এই তালিকার সব হার শুধু সেলাই মজুরির নমুনা উদাহরণ। কাপড় দোকান থেকে নিলে প্রতি গজের দাম আলাদা যোগ হবে; নিজের কাপড়ে কাপড়ের দাম শূন্য থাকবে।',
  },
  {
    id: 'measurement-methods',
    titleBn: 'মাপ দেওয়ার ২টি অনুমোদিত পদ্ধতি',
    bodyBn: 'অনলাইনে নিজে মাপ দিন (নতুন বা আগের সংরক্ষিত মাপ) অথবা সরাসরি দোকানে এসে মাপ দিয়ে যান।',
  },
  {
    id: 'alteration-policy',
    titleBn: 'ফিটিং ও অল্টারেশন নোট (যাচাইসাপেক্ষ)',
    bodyBn: BRAND_DIRECTORY.alterationPolicyNoteBn,
  },
];
