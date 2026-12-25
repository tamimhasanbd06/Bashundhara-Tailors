/**
 * বসুন্ধরা টেইলার্স — ০৩-ক্যাটালগ / ০১-সকল-পোশাক বিশুদ্ধ সহায়ক ফাংশনসমূহ
 * একক উৎস: নমুনা-তথ্য.json (via tailorService)। কোনো কল্পিত হার বা L05 নেই।
 */

import { parseLocaleDecimal } from '../../domain/format';
import { GarmentCategory, Product } from '../../domain/types';
import { SpriteCell } from '../home/homeHelpers';

export type CatalogSort = 'featured' | 'price_asc' | 'price_desc';

export interface CatalogFilterState {
  q: string;
  category: GarmentCategory | '';
  color: string;
  maxWageInput: string;
  sort: CatalogSort;
}

export const CATALOG_COLOR_OPTIONS: readonly string[] = [
  'গাঢ় সবুজ',
  'আইভরি',
  'সাদা',
  'কালো',
  'মেরুন',
  'সোনালি',
  'নেভি',
  'টিল',
];

export const DEFAULT_CATALOG_FILTERS: CatalogFilterState = {
  q: '',
  category: '',
  color: '',
  maxWageInput: '',
  sort: 'featured',
};

const VALID_CATEGORIES = new Set<GarmentCategory>(['panjabi', 'jubba', 'pajama']);
const VALID_SORTS = new Set<CatalogSort>(['featured', 'price_asc', 'price_desc']);

/**
 * URL query params থেকে নিরাপদে ফিল্টার পড়া (রিফ্রেশ/ব্যাক-ফরোয়ার্ড সমর্থন)।
 */
export function parseCatalogQuery(params: Record<string, string | undefined>): CatalogFilterState {
  const rawCategory = (params.category ?? '').trim() as GarmentCategory;
  const rawSort = (params.sort ?? '').trim() as CatalogSort;
  return {
    q: params.q ?? '',
    category: VALID_CATEGORIES.has(rawCategory) ? rawCategory : '',
    color: params.color ?? '',
    maxWageInput: params.max ?? '',
    sort: VALID_SORTS.has(rawSort) ? rawSort : 'featured',
  };
}

/**
 * বর্তমান ফিল্টার থেকে পরিষ্কার URL query string তৈরি।
 */
export function buildCatalogQueryString(filters: CatalogFilterState): string {
  const sp = new URLSearchParams();
  if (filters.q.trim()) sp.set('q', filters.q.trim());
  if (filters.category) sp.set('category', filters.category);
  if (filters.color) sp.set('color', filters.color);
  if (filters.maxWageInput.trim()) sp.set('max', filters.maxWageInput.trim());
  if (filters.sort !== 'featured') sp.set('sort', filters.sort);
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

/**
 * বাংলা ও ইংরেজি অঙ্কে সর্বোচ্চ সেলাই মজুরি পার্স (BDT টাকা → পয়সা)।
 * ফাঁকা হলে null (ফিল্টার নয়), অবৈধ বা ঋণাত্মক হলে error বার্তা।
 */
export function parseMaxWageInput(raw: string): { minor: number | null; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) return { minor: null, error: null };
  const parsed = parseLocaleDecimal(trimmed);
  if (parsed === null || !Number.isFinite(parsed) || parsed <= 0) {
    return { minor: null, error: 'সঠিক ধনাত্মক সংখ্যা লিখুন (যেমন ৮০০ বা 800)' };
  }
  return { minor: Math.round(parsed * 100), error: null };
}

/**
 * ০২-ফলাফল নির্দেশনা: পণ্যের-ছবি.png থেকে টাইপ মিলিয়ে ছবি।
 */
export function getCatalogSpriteByType(product: Product): SpriteCell {
  if (product.category === 'jubba') return 'jubba';
  if (product.category === 'pajama') return 'pajama';
  return 'panjabi';
}

/**
 * সক্রিয় ফিল্টারের সংখ্যা (মোবাইলে 'ছাঁকুন' বোতামে দেখানোর জন্য)।
 */
export function countActiveCatalogFilters(filters: CatalogFilterState): number {
  let count = 0;
  if (filters.q.trim()) count += 1;
  if (filters.category) count += 1;
  if (filters.color) count += 1;
  if (filters.maxWageInput.trim()) count += 1;
  return count;
}

/**
 * বন্ধ পণ্য অর্ডার অযোগ্য হিসেবে চিহ্নিতকরণ।
 */
export function isProductOrderable(product: Product): boolean {
  return Boolean(product.published);
}
