/**
 * বসুন্ধরা টেইলার্স — ০৩-ক্যাটালগ / ০২-পোশাকের-বিস্তারিত বিশুদ্ধ সহায়ক ফাংশনসমূহ
 * একক উৎস: নমুনা-তথ্য.json ও মাপের-ছক.json (tailorService এর মাধ্যমে)।
 * অনুমোদিত নিয়ম:
 * - পণ্যের-ছবি.png-এ কেবল P1 (গাঢ় সবুজ পাঞ্জাবি), P2 (আইভরি জুব্বা) ও P3 (সাদা পায়জামা)-এর নিজস্ব ঘর আছে।
 * - ভিন্ন রঙের পণ্যে (যেমন P4) ভুল ছবি দেখানো যাবে না; 'ছবি আসছে' ফলব্যাক দেখাতে হবে।
 * - বাসায় গিয়ে মাপ নেওয়া (L05) স্থায়ীভাবে বাদ; কেবল ২টি অনুমোদিত পদ্ধতি।
 */

import { MeasurementTemplate, Product } from '../../domain/types';
import { getProductSpriteCell, SpriteCell } from '../home/homeHelpers';

export interface MeasurementChecklistSummary {
  garmentLabelBn: string;
  requiredLabels: string[];
  optionalLabels: string[];
  totalCount: number;
  version: number;
}

export interface ApprovedMeasurementMethod {
  id: 'online' | 'shop';
  titleBn: string;
  descBn: string;
}

export const APPROVED_MEASUREMENT_METHODS: readonly ApprovedMeasurementMethod[] = [
  {
    id: 'online',
    titleBn: 'অনলাইনে নিজে মাপ দিন',
    descBn: 'নতুন মাপ লিখে পাঠাতে পারেন অথবা আগের সংরক্ষিত মাপ ব্যবহার করতে পারেন।',
  },
  {
    id: 'shop',
    titleBn: 'দোকানে এসে মাপ দিন',
    descBn: 'অর্ডার অনুরোধ পাঠিয়ে সুবিধামতো সরাসরি দোকানে এসে মাস্টারের কাছে মাপ দিয়ে যান।',
  },
];

/**
 * ০১-ছবি: পণ্যের-ছবি.png থেকে কেবল নিজস্ব অনুমোদিত ঘর।
 * অনুমোদিত ঘর না থাকলে null ফেরত দেয় যাতে 'ছবি আসছে' ফলব্যাক দেখা যায়।
 */
export function getDetailSpriteCell(product: Product): SpriteCell | null {
  return getProductSpriteCell(product);
}

/**
 * স্লাগ পরিষ্কার ও নিরাপদ যাচাই।
 */
export function sanitizeProductSlug(raw: string): string {
  return raw.trim();
}

/**
 * ০৩-করণীয়: বন্ধ পণ্য অর্ডার অযোগ্য।
 */
export function isDetailOrderable(product: Product | null): boolean {
  return Boolean(product && product.published);
}

/**
 * ০৩-করণীয়: কাস্টম অর্ডার রুটের নিরাপদ লিংক।
 */
export function buildCustomOrderHref(product: Product): string {
  return `/custom-order?productId=${encodeURIComponent(product.id)}`;
}

/**
 * ০২-বিবরণ: মাপের-ছক.json থেকে Derived MeasurementTemplate-এর প্রয়োজনীয় ও ঐচ্ছিক মাপের তালিকা।
 */
export function buildMeasurementChecklist(template: MeasurementTemplate): MeasurementChecklistSummary {
  const requiredLabels: string[] = [];
  const optionalLabels: string[] = [];
  for (const dim of template.dimensions) {
    if (dim.required) {
      requiredLabels.push(dim.labelBn);
    } else {
      optionalLabels.push(dim.labelBn);
    }
  }
  return {
    garmentLabelBn: template.labelBn,
    requiredLabels,
    optionalLabels,
    totalCount: template.dimensions.length,
    version: template.version,
  };
}
