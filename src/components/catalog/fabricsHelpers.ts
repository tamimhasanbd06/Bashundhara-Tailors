/**
 * বসুন্ধরা টেইলার্স — ০৩-ক্যাটালগ / ০৩-কাপড়ের-ক্যাটালগ বিশুদ্ধ সহায়ক ফাংশনসমূহ
 * একক উৎস: নমুনা-তথ্য.json (via tailorService)। কোনো কল্পিত ক্রয়মূল্য বা L05 নেই।
 * অনুমোদিত নিয়ম: পণ্যের-ছবি.png-এর ৪র্থ ঘরের সবুজ বুনন কেবল F1 কাপড়ের জন্য।
 */

import { Fabric } from '../../domain/types';
import { getFabricSpriteCell, SpriteCell } from '../home/homeHelpers';

export const FABRIC_COLOR_OPTIONS: readonly string[] = [
  'গাঢ় সবুজ',
  'আইভরি',
  'সাদা',
  'কালো',
  'মেরুন',
  'সোনালি',
  'নেভি',
  'ইন্ডিগো',
  'সেজ',
  'ব্রোঞ্জ',
  'বার্গান্ডি',
  'টিল',
];

/**
 * ০১-কাপড়ের-কার্ড: ৪র্থ ঘরের সবুজ বুনন কেবল F1-এর জন্য;
 * ভিন্ন রঙের কাপড়ে ভুল ছবি দেখানো যাবে না (null → 'ছবি আসছে' ফলব্যাক)।
 */
export function getCatalogFabricSpriteCell(fabric: Fabric): SpriteCell | null {
  return getFabricSpriteCell(fabric);
}

/**
 * URL query params থেকে রং ফিল্টার পড়া।
 */
export function parseFabricColorQuery(params: Record<string, string | undefined>): string {
  const raw = (params.color ?? '').trim();
  return FABRIC_COLOR_OPTIONS.includes(raw) ? raw : '';
}

/**
 * নির্বাচিত রং থেকে পরিষ্কার URL query string তৈরি।
 */
export function buildFabricQueryString(color: string): string {
  const clean = color.trim();
  if (!clean) return '';
  const sp = new URLSearchParams();
  sp.set('color', clean);
  return `?${sp.toString()}`;
}

/**
 * কাপড়টি অর্ডারের জন্য প্রাপ্য কি না যাচাই (published এবং availableYards > 0)।
 */
export function isFabricAvailable(fabric: Fabric): boolean {
  if (!fabric.published) return false;
  const yards = Number.parseFloat(fabric.availableYards);
  return Number.isFinite(yards) && yards > 0;
}

/**
 * ০২-খুচরা-বিক্রি: গ্রাহকের নিজের কাপড়ে কাস্টম অর্ডারের লিংক।
 */
export function buildCustomerFabricHref(): string {
  return '/custom-order?source=customer';
}

/**
 * দোকানের কাপড় বেছে কাস্টম অর্ডারে যাওয়ার লিংক।
 */
export function buildShopFabricHref(fabric: Fabric): string {
  return `/custom-order?fabricId=${encodeURIComponent(fabric.id)}`;
}

/**
 * ০২-খুচরা-বিক্রি: খুচরা কাপড় ও নিজের কাপড়ের স্পষ্ট নীতি (L05 সম্পূর্ণ বাদ)।
 */
export const FABRIC_RETAIL_POLICY_NOTES: readonly { id: string; titleBn: string; descBn: string }[] = [
  {
    id: 'shop-fabric',
    titleBn: 'দোকান থেকে কাপড় নিন',
    descBn: 'প্রতি গজের বিক্রয়মূল্য ও প্রাপ্যতা দেখানো আছে। সেলাই মজুরি আলাদাভাবে হিসাব করা হয়; ক্রয়মূল্য গোপন থাকে।',
  },
  {
    id: 'customer-fabric',
    titleBn: 'নিজের কাপড় দিয়ে সেলাই',
    descBn: 'আপনার আনা কাপড় আলাদা হেফাজত ট্যাগে সংরক্ষণ করা হয় এবং অবশিষ্ট অংশ ফেরত দেওয়া হয়।',
  },
  {
    id: 'measurement-policy',
    titleBn: 'মাপ দেওয়ার ২টি অনুমোদিত পদ্ধতি',
    descBn: 'অনলাইনে নিজে মাপ দিন (নতুন বা আগের সংরক্ষিত মাপ) অথবা সরাসরি দোকানে এসে মাপ দিয়ে যান।',
  },
];
