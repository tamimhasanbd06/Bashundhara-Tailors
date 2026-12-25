/**
 * বসুন্ধরা টেইলার্স — ০৫-চেকআউট বিশুদ্ধ সহায়ক ফাংশনসমূহ
 * একক উৎস: নমুনা-তথ্য.json ও মাপের-ছক.json (tailorService এর মাধ্যমে)।
 * বাসায় গিয়ে মাপ নেওয়া (L05) স্থায়ীভাবে বাদ; কেবল ২টি অনুমোদিত পথ:
 *   ১) অনলাইনে নিজে মাপ দেওয়া (আগের বা নতুন মাপ)
 *   ২) সরাসরি দোকানে এসে মাপ দেওয়া
 */

import { normalizeDigits, toBnDigits, todayIsoDhaka } from '../../domain/format';
import { CartLine, DeliveryMethod, MeasurementMode } from '../../domain/types';

export const SAMPLE_DELIVERY_FEE_MINOR = 12000;

export interface DeliveryOptionItem {
  method: DeliveryMethod;
  titleBn: string;
  descBn: string;
  feeMinor: number;
}

export const DELIVERY_OPTIONS: readonly DeliveryOptionItem[] = [
  {
    method: 'pickup',
    titleBn: 'দোকান থেকে নেব',
    descBn: 'ডেলিভারি ফি শূন্য • প্রস্তুতির পর সংগ্রহ করুন',
    feeMinor: 0,
  },
  {
    method: 'delivery',
    titleBn: 'বাসায় পাঠান',
    descBn: 'নমুনা ডেলিভারি ফি (যাচাইসাপেক্ষ)',
    feeMinor: SAMPLE_DELIVERY_FEE_MINOR,
  },
];

export function computeCartLineTotalMinor(line: CartLine): number {
  const qty = Math.max(1, line.qty);
  const fabricUnitMinor = line.fabricSource === 'shop' ? line.fabricMinor : 0;
  return (line.stitchingMinor + fabricUnitMinor + line.extraFeeMinor) * qty;
}

export function measurementModeLabelBn(
  mode: MeasurementMode,
  revision?: number,
): string {
  if (mode === 'shop') {
    return 'দোকানে এসে মাপ দেওয়া হবে (কাটিংয়ের আগে যাচাই আবশ্যক)';
  }
  if (mode === 'previous') {
    return revision
      ? `অনলাইনে আগের মাপ (সংস্করণ ${toBnDigits(revision)})`
      : 'অনলাইনে আগের মাপ';
  }
  return 'অনলাইনে নতুন মাপ যুক্ত';
}

export function defaultRequestedDateIso(daysAhead = 7): string {
  const baseIso = todayIsoDhaka();
  const [y, m, d] = baseIso.split('-').map(Number);
  if (!y || !m || !d) return baseIso;
  const date = new Date(Date.UTC(y, m - 1, d + daysAhead));
  return date.toISOString().slice(0, 10);
}

export function sanitizeDemoCustomerName(displayName: string): string {
  return displayName.replace(/\s*\(নমুনা\)\s*/g, '').trim();
}

export interface CheckoutFormInput {
  customerName: string;
  customerMobile: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string;
  requestedDate: string;
  confirmed: boolean;
  minDateIso?: string;
}

export type CheckoutFieldKey =
  | 'customerName'
  | 'customerMobile'
  | 'deliveryAddress'
  | 'requestedDate'
  | 'confirmed';

export function validateCheckoutForm(input: CheckoutFormInput): {
  fieldErrors: Partial<Record<CheckoutFieldKey, string>>;
  firstError: string | null;
  normalizedMobile: string;
} {
  const fieldErrors: Partial<Record<CheckoutFieldKey, string>> = {};
  let firstError: string | null = null;
  const minDate = input.minDateIso ?? todayIsoDhaka();

  const recordError = (key: CheckoutFieldKey, message: string) => {
    fieldErrors[key] = message;
    if (!firstError) firstError = message;
  };

  if (!input.customerName.trim()) {
    recordError('customerName', 'আপনার নাম লিখুন।');
  }

  const normalizedMobile = normalizeDigits(input.customerMobile).replace(/\D/g, '');
  if (!normalizedMobile) {
    recordError('customerMobile', 'মোবাইল নম্বর লিখুন।');
  } else if (normalizedMobile.length < 10 || normalizedMobile.length > 15) {
    recordError('customerMobile', 'সঠিক মোবাইল নম্বর লিখুন (কমপক্ষে ১০ অঙ্ক)।');
  }

  if (input.deliveryMethod === 'delivery' && !input.deliveryAddress.trim()) {
    recordError('deliveryAddress', 'বাসায় ডেলিভারির জন্য পূর্ণ ঠিকানা লিখুন।');
  }

  if (!input.requestedDate.trim()) {
    recordError('requestedDate', 'চাহিদার তারিখ নির্বাচন করুন।');
  } else if (input.requestedDate < minDate) {
    recordError('requestedDate', 'অতীতের তারিখ দেওয়া যাবে না।');
  }

  if (!input.confirmed) {
    recordError('confirmed', 'তথ্য মিলিয়ে দেখে সম্মতির ঘরে টিক দিন।');
  }

  return { fieldErrors, firstError, normalizedMobile };
}

export function validateTrackOrderInput(
  orderId: string,
  mobileOrCode: string,
  isSignedInCustomer: boolean,
): { valid: boolean; error: string | null } {
  if (!orderId.trim()) {
    return { valid: false, error: 'অর্ডার নম্বর লিখুন (যেমন: BT-1001)।' };
  }
  if (!isSignedInCustomer) {
    const trimmed = mobileOrCode.trim();
    const digits = normalizeDigits(trimmed).replace(/\D/g, '');
    const isQuoteCode = /^Q-\d+$/i.test(trimmed);
    if (!isQuoteCode && digits.length < 4) {
      return {
        valid: false,
        error: 'মোবাইল নম্বরের শেষ ৪ অঙ্ক অথবা কোটেশন নম্বর (যেমন: Q-1) লিখুন।',
      };
    }
  }
  return { valid: true, error: null };
}
