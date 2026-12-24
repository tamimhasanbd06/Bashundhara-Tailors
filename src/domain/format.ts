/**
 * বাংলা সংখ্যা, BDT টাকা ও দৈর্ঘ্য একক রূপান্তর ইউটিলিটি
 * ১ ইঞ্চি = ২৫.৪ মিমি, ১ গজ = ০.৯১৪৪ মিটার
 */

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const EN_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function toBnDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function normalizeDigits(input: string): string {
  return input
    .trim()
    .replace(/[০-৯]/g, (ch) => EN_MAP[ch] ?? ch)
    .replace(/,/g, '');
}

export function parseLocaleDecimal(input: string): number | null {
  const normalized = normalizeDigits(input);
  if (!normalized) return null;
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

export function formatBdtFromMinor(minor: number, showPoisha = false): string {
  const taka = minor / 100;
  const formatted = new Intl.NumberFormat('bn-BD', {
    minimumFractionDigits: showPoisha ? 2 : 0,
    maximumFractionDigits: showPoisha ? 2 : 0,
  }).format(Math.round(taka));
  return `৳ ${formatted}`;
}

export function formatNumberBn(value: number | string, decimals?: number): string {
  const num = typeof value === 'string' ? Number(normalizeDigits(value)) : value;
  if (!Number.isFinite(num)) return toBnDigits(value);
  return new Intl.NumberFormat('bn-BD', {
    minimumFractionDigits: decimals ?? 0,
    maximumFractionDigits: decimals ?? 2,
  }).format(num);
}

export const MM_PER_INCH = 25.4;
export const METER_PER_YARD = 0.9144;

export function toMm(value: number, unit: 'in' | 'cm'): number {
  const raw = unit === 'in' ? value * MM_PER_INCH : value * 10;
  return Math.round(raw * 1000) / 1000;
}

export function fromMm(mm: number, unit: 'in' | 'cm'): number {
  const raw = unit === 'in' ? mm / MM_PER_INCH : mm / 10;
  return Math.round(raw * 100) / 100;
}

export function formatDateBn(isoDate: string | null | undefined): string {
  if (!isoDate) return 'অপেক্ষমাণ';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return toBnDigits(isoDate);
  const monthsBn = [
    'জানুয়ারি',
    'ফেব্রুয়ারি',
    'মার্চ',
    'এপ্রিল',
    'মে',
    'জুন',
    'জুলাই',
    'আগস্ট',
    'সেপ্টেম্বর',
    'অক্টোবর',
    'নভেম্বর',
    'ডিসেম্বর',
  ];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const year = parts[0];
  if (monthIdx < 0 || monthIdx > 11 || !Number.isFinite(day)) return toBnDigits(isoDate);
  return `${toBnDigits(day)} ${monthsBn[monthIdx]} ${toBnDigits(year)}`;
}

export function formatDateTimeDhaka(utcIso: string): string {
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(utcIso));
  } catch {
    return toBnDigits(utcIso);
  }
}

export function todayIsoDhaka(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    return parts;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function maskMobile(mobile: string): string {
  const digits = normalizeDigits(mobile).replace(/\D/g, '');
  if (digits.length < 7) return toBnDigits(mobile);
  return toBnDigits(`${digits.slice(0, 3)}••••${digits.slice(-3)}`);
}

export function orderStateLabelBn(state: string): string {
  switch (state) {
    case 'Requested':
      return 'অনুরোধ প্রাপ্ত';
    case 'UnderReview':
      return 'পর্যালোচনায়';
    case 'AwaitingConsent':
      return 'সম্মতি অপেক্ষমাণ';
    case 'Confirmed':
      return 'নিশ্চিত';
    case 'InProduction':
      return 'উৎপাদনে';
    case 'PartiallyDelivered':
      return 'আংশিক হস্তান্তর';
    case 'Completed':
      return 'সম্পন্ন';
    case 'Cancelled':
      return 'বাতিল';
    default:
      return state;
  }
}

export function pieceStatusLabelBn(status: string): string {
  switch (status) {
    case 'PendingMeasurement':
      return 'মাপ বাকি';
    case 'MeasurementVerified':
      return 'মাপ যাচাইকৃত';
    case 'PendingFabric':
      return 'কাপড় বাকি';
    case 'ReadyToCut':
      return 'কাটিংয়ের জন্য প্রস্তুত';
    case 'Cutting':
      return 'কাটিং চলছে';
    case 'Sewing':
      return 'সেলাই চলছে';
    case 'Trial':
      return 'ট্রায়াল';
    case 'Alteration':
      return 'সংশোধন';
    case 'QualityCheck':
      return 'মান পরীক্ষা';
    case 'Ready':
      return 'প্রস্তুত';
    case 'Delivered':
      return 'হস্তান্তরিত';
    case 'Cancelled':
      return 'বাতিল';
    default:
      return status;
  }
}

export function roleLabelBn(role: string): string {
  switch (role) {
    case 'guest':
      return 'অতিথি';
    case 'customer':
      return 'গ্রাহক';
    case 'owner':
      return 'মালিক';
    case 'manager':
      return 'ম্যানেজার';
    case 'sales':
      return 'বিক্রয়কর্মী';
    case 'master':
      return 'মাস্টার';
    case 'cutting':
      return 'কাটিং মাস্টার';
    case 'tailor':
      return 'দর্জি';
    case 'qc':
      return 'মান পরীক্ষক';
    case 'cashier':
      return 'ক্যাশিয়ার';
    case 'accountant':
      return 'হিসাবরক্ষক';
    case 'warehouse':
      return 'গুদাম কর্মী';
    case 'delivery':
      return 'ডেলিভারি কর্মী';
    default:
      return role;
  }
}

export function paymentMethodLabelBn(method: string): string {
  switch (method) {
    case 'cash':
      return 'কাউন্টারে নগদ';
    case 'bkash':
      return 'বিকাশ (ডেমো)';
    case 'nagad':
      return 'নগদ ওয়ালেট (ডেমো)';
    case 'rocket':
      return 'রকেট (ডেমো)';
    case 'card':
      return 'কার্ড (ডেমো)';
    case 'bank':
      return 'ব্যাংক ট্রান্সফার';
    default:
      return method;
  }
}

export function makeDigest(payload: unknown): string {
  const str = JSON.stringify(payload);
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}
