/**
 * বসুন্ধরা টেইলার্স — ০৬-অ্যাকাউন্ট বিশুদ্ধ সহায়ক ফাংশনসমূহ
 * একক উৎস: নমুনা-তথ্য.json ও মাপের-ছক.json (tailorService এর মাধ্যমে)।
 * বাসায় গিয়ে মাপ নেওয়া (L05) স্থায়ীভাবে বাদ; অনুমোদিত পথ কেবল অনলাইনে নিজে বা দোকানে এসে।
 */

import {
  GarmentCategory,
  MeasurementMode,
  MeasurementRecord,
  OrderRecord,
  UserRole,
} from '../../domain/types';
import {
  validateBangladeshMobile,
  validateEnumSelection,
  validateSafeText,
} from '../forms/fieldSecurity';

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
  if (
    role === 'customer' &&
    (nextParam.startsWith('/desk') || nextParam.startsWith('/admin') || nextParam.startsWith('/employee'))
  ) {
    return '/account';
  }
  if (role !== 'customer' && role !== 'guest' && nextParam.startsWith('/account')) {
    return role === 'owner' || role === 'manager' ? '/admin' : '/employee';
  }
  if (role !== 'owner' && role !== 'manager' && nextParam.startsWith('/admin')) {
    return '/employee';
  }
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

export const WEARER_RELATIONSHIP_OPTIONS = [
  { value: 'family', labelBn: 'পরিবারের সদস্য' },
  { value: 'self', labelBn: 'নিজের জন্য' },
  { value: 'other', labelBn: 'অন্যান্য' },
] as const;

export const BD_DISTRICT_OPTIONS = [
  { value: 'ঢাকা', labelBn: 'ঢাকা' },
  { value: 'নারায়ণগঞ্জ', labelBn: 'নারায়ণগঞ্জ' },
  { value: 'গাজীপুর', labelBn: 'গাজীপুর' },
  { value: 'নরসিংদী', labelBn: 'নরসিংদী' },
  { value: 'চট্টগ্রাম', labelBn: 'চট্টগ্রাম' },
  { value: 'কুমিল্লা', labelBn: 'কুমিল্লা' },
  { value: 'সিলেট', labelBn: 'সিলেট' },
  { value: 'রাজশাহী', labelBn: 'রাজশাহী' },
  { value: 'খুলনা', labelBn: 'খুলনা' },
  { value: 'বরিশাল', labelBn: 'বরিশাল' },
  { value: 'রংপুর', labelBn: 'রংপুর' },
  { value: 'ময়মনসিংহ', labelBn: 'ময়মনসিংহ' },
] as const;

const ALLOWED_DISTRICT_VALUES = BD_DISTRICT_OPTIONS.map((d) => d.value);

/**
 * মাপ দেওয়ার অনুমোদিত পথের বাংলা নাম (বাসায় গিয়ে মাপ / L05 স্থায়ীভাবে বাদ)।
 */
export function getMeasurementModeLabelBn(mode: MeasurementMode): string {
  switch (mode) {
    case 'previous':
      return 'পূর্বের যাচাইকৃত মাপ';
    case 'new':
      return 'অনলাইনে নিজে দেওয়া মাপ';
    case 'shop':
      return 'দোকানে এসে মাপ দেওয়া';
    default:
      return 'দোকানে এসে মাপ দেওয়া';
  }
}

export interface AddressFormDraft {
  recipient: string;
  phone: string;
  district: string;
  area: string;
  details: string;
  isPrimary?: boolean;
}

export type AddressFormErrors = Partial<Record<'recipient' | 'phone' | 'district' | 'area' | 'details', string>>;

export function validateAddressForm(input: AddressFormDraft): {
  valid: boolean;
  sanitized: {
    recipient: string;
    phone: string;
    district: string;
    area: string;
    details: string;
    isPrimary: boolean;
  };
  errors: AddressFormErrors;
} {
  const errors: AddressFormErrors = {};

  const recipientRes = validateSafeText(input.recipient, {
    fieldLabelBn: 'প্রাপকের নাম',
    minLength: 2,
    maxLength: 80,
  });
  if (!recipientRes.valid && recipientRes.errorBn) errors.recipient = recipientRes.errorBn;

  const phoneRes = validateBangladeshMobile(input.phone);
  if (!phoneRes.valid && phoneRes.errorBn) errors.phone = phoneRes.errorBn;

  const districtRes = validateEnumSelection(input.district, ALLOWED_DISTRICT_VALUES, 'জেলা');
  if (!districtRes.valid && districtRes.errorBn) errors.district = districtRes.errorBn;

  const areaRes = validateSafeText(input.area, {
    fieldLabelBn: 'এলাকা / থানা',
    minLength: 2,
    maxLength: 80,
  });
  if (!areaRes.valid && areaRes.errorBn) errors.area = areaRes.errorBn;

  const detailsRes = validateSafeText(input.details, {
    fieldLabelBn: 'বিস্তারিত ঠিকানা',
    minLength: 5,
    maxLength: 260,
    allowNewlines: true,
  });
  if (!detailsRes.valid && detailsRes.errorBn) errors.details = detailsRes.errorBn;

  return {
    valid: Object.keys(errors).length === 0,
    sanitized: {
      recipient: recipientRes.value,
      phone: phoneRes.normalized,
      district: districtRes.value ?? '',
      area: areaRes.value,
      details: detailsRes.value,
      isPrimary: Boolean(input.isPrimary),
    },
    errors,
  };
}

export interface MeasurementHistoryGroup {
  key: string;
  wearerId: string;
  garment: GarmentCategory;
  records: MeasurementRecord[];
  latestRevision: number;
}

/**
 * সদস্য ও পোশাক অনুযায়ী মাপের ইতিহাস সাজায়; প্রতিটি গ্রুপে সর্বশেষ সংস্করণ প্রথমে থাকে।
 */
export function groupMeasurementsByWearerAndGarment(
  measurements: MeasurementRecord[],
  wearerIdFilter = 'all',
): MeasurementHistoryGroup[] {
  const filtered =
    wearerIdFilter && wearerIdFilter !== 'all'
      ? measurements.filter((m) => m.wearerId === wearerIdFilter)
      : measurements;

  const map = new Map<string, MeasurementRecord[]>();
  for (const record of filtered) {
    const key = `${record.wearerId}::${record.garment}`;
    const list = map.get(key) ?? [];
    list.push(record);
    map.set(key, list);
  }

  return Array.from(map.entries()).map(([key, list]) => {
    const sorted = [...list].sort((a, b) => b.revision - a.revision);
    return {
      key,
      wearerId: sorted[0].wearerId,
      garment: sorted[0].garment,
      records: sorted,
      latestRevision: sorted[0].revision,
    };
  });
}
