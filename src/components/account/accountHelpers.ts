/**
 * বসুন্ধরা টেইলার্স — ০৬-অ্যাকাউন্ট বিশুদ্ধ সহায়ক ফাংশনসমূহ
 * একক উৎস: নমুনা-তথ্য.json ও মাপের-ছক.json (tailorService এর মাধ্যমে)।
 * বাসায় গিয়ে মাপ নেওয়া (L05) স্থায়ীভাবে বাদ; অনুমোদিত পথ কেবল অনলাইনে নিজে বা দোকানে এসে।
 */

import { GarmentCategory, OrderRecord, UserRole } from '../../domain/types';

export interface DemoAccountOption {
  role: UserRole;
  customerId?: string;
  titleBn: string;
  subtitleBn: string;
  targetPath: string;
}

export const DEMO_CUSTOMER_OPTIONS: readonly DemoAccountOption[] = [
  {
    role: 'customer',
    customerId: 'C1',
    titleBn: 'রাহুল আহমেদ (গ্রাহক ১)',
    subtitleBn: 'অর্ডার BT-1001 · ২ সদস্য · ৩ পোশাক · আংশিক পরিশোধিত',
    targetPath: '/account',
  },
  {
    role: 'customer',
    customerId: 'C2',
    titleBn: 'ফারহান করিম (গ্রাহক ২)',
    subtitleBn: 'পৃথক গ্রাহক প্রোফাইল · গ্রাহক ১-এর তথ্য দেখতে পারবেন না',
    targetPath: '/account',
  },
];

export const DEMO_STAFF_OPTIONS: readonly DemoAccountOption[] = [
  { role: 'owner', titleBn: 'মালিক', subtitleBn: 'সম্পূর্ণ হিসাব, অর্ডার, মজুত ও সরবরাহকারী', targetPath: '/desk' },
  { role: 'manager', titleBn: 'ম্যানেজার', subtitleBn: 'দৈনন্দিন অর্ডার, টাকা গ্রহণ ও মজুত ব্যবস্থাপনা', targetPath: '/desk' },
  { role: 'sales', titleBn: 'বিক্রয়কর্মী', subtitleBn: 'অর্ডার তালিকা ও অবস্থা পর্যবেক্ষণ', targetPath: '/desk' },
  { role: 'master', titleBn: 'মাস্টার', subtitleBn: 'মাপ যাচাই ও কাজের ধাপ নিয়ন্ত্রণ', targetPath: '/desk' },
  { role: 'cutting', titleBn: 'কাটিং মাস্টার', subtitleBn: 'কাটিংয়ের প্রস্তুতি ও কাপড় ব্যবহারের খাতা', targetPath: '/desk' },
  { role: 'tailor', titleBn: 'দর্জি', subtitleBn: 'সেলাইয়ের কাজ ও অবস্থা হালনাগাদ', targetPath: '/desk' },
  { role: 'qc', titleBn: 'মান পরীক্ষক', subtitleBn: 'মান পরীক্ষা ও প্রস্তুত ঘোষণা', targetPath: '/desk' },
  { role: 'cashier', titleBn: 'ক্যাশিয়ার', subtitleBn: 'কাউন্টার ও ডিজিটাল টাকা গ্রহণ এবং রসিদ', targetPath: '/desk' },
  { role: 'accountant', titleBn: 'হিসাবরক্ষক', subtitleBn: 'বিক্রি, আদায়, বকেয়া ও ক্রয়দর পর্যবেক্ষণ', targetPath: '/desk' },
  { role: 'warehouse', titleBn: 'গুদাম কর্মী', subtitleBn: 'রোল মজুত, গ্রাহকের কাপড় ও সরবরাহকারী তালিকা', targetPath: '/desk' },
  { role: 'delivery', titleBn: 'ডেলিভারি কর্মী', subtitleBn: 'প্রস্তুত পোশাক হস্তান্তর', targetPath: '/desk' },
];

export function resolvePostLoginTarget(
  nextParam: string | undefined,
  role: UserRole,
  fallback: string,
): string {
  if (!nextParam) return fallback;
  if (!nextParam.startsWith('/') || nextParam.startsWith('//')) return fallback;
  if (nextParam.startsWith('/login')) return fallback;
  // Prevent cross-role redirect dead ends
  if (role === 'customer' && nextParam.startsWith('/desk')) return '/account';
  if (role !== 'customer' && role !== 'guest' && nextParam.startsWith('/account')) return '/desk';
  return nextParam;
}

export interface CustomerOrderSummary {
  totalOrders: number;
  activeOrders: number;
  totalPieces: number;
  totalPaidMinor: number;
  totalDueMinor: number;
}

export function summarizeCustomerOrders(orders: OrderRecord[]): CustomerOrderSummary {
  let activeOrders = 0;
  let totalPieces = 0;
  let totalPaidMinor = 0;
  let totalDueMinor = 0;

  for (const ord of orders) {
    totalPieces += ord.pieces.length;
    if (ord.state !== 'Cancelled') {
      activeOrders += 1;
      totalPaidMinor += ord.paidMinor;
      totalDueMinor += ord.dueMinor;
    }
  }

  return {
    totalOrders: orders.length,
    activeOrders,
    totalPieces,
    totalPaidMinor,
    totalDueMinor,
  };
}

export function validateNewWearerName(name: string): {
  valid: boolean;
  trimmed: string;
  error: string | null;
} {
  const trimmed = name.trim();
  if (!trimmed) {
    return { valid: false, trimmed, error: 'সদস্যের নাম লিখুন।' };
  }
  if (trimmed.length < 2) {
    return { valid: false, trimmed, error: 'সদস্যের নাম কমপক্ষে ২ অক্ষরের হতে হবে।' };
  }
  if (trimmed.length > 60) {
    return { valid: false, trimmed, error: 'সদস্যের নাম সর্বোচ্চ ৬০ অক্ষরের হতে পারবে।' };
  }
  return { valid: true, trimmed, error: null };
}

export function garmentCategoryLabelBn(category: GarmentCategory): string {
  switch (category) {
    case 'panjabi':
      return 'পাঞ্জাবি';
    case 'jubba':
      return 'জুব্বা';
    case 'pajama':
      return 'পায়জামা';
    default:
      return category;
  }
}

export const ACCOUNT_MEASUREMENT_NOTE_BN =
  'এখনো কোনো যাচাইকৃত মাপ সংরক্ষিত নেই। অনলাইনে নিজে মাপ দিন অথবা দোকানে এসে মাপ যাচাইয়ের পর এখানে যুক্ত হবে।';
