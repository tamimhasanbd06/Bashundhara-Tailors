/**
 * বসুন্ধরা টেইলার্স — ফিল্ড-ভিত্তিক সিকিউরিটি, স্যানিটাইজেশন ও কঠোর ভ্যালিডেশন
 * কোনো বাহ্যিক লাইব্রেরি ছাড়াই পিওর TypeScript (strict: true)।
 */

import { normalizeDigits, toBnDigits } from '../../domain/format';

export interface ValidationResult<T> {
  valid: boolean;
  value: T;
  errorBn: string | null;
}

export interface MobileValidationResult {
  valid: boolean;
  normalized: string;
  masked: string;
  errorBn: string | null;
}

/**
 * HTML/script/style ট্যাগ ও কন্ট্রোল ক্যারেক্টার অপসারণ করে নিরাপদ টেক্সট ফেরত দেয়।
 */
export function sanitizeTextInput(
  raw: string,
  options: { maxLength?: number; allowNewlines?: boolean } = {},
): string {
  const { maxLength = 500, allowNewlines = false } = options;
  let cleaned = String(raw ?? '');

  // script ও style ব্লক সম্পূর্ণ অপসারণ
  cleaned = cleaned.replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  // অবশিষ্ট HTML ট্যাগ অপসারণ
  cleaned = cleaned.replace(/<[^>]*>/g, '');
  // বিপজ্জনক প্রোটোকল ও ইনলাইন ইভেন্ট হ্যান্ডলার অপসারণ
  cleaned = cleaned.replace(/(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/gi, '');
  cleaned = cleaned.replace(/\bon[a-z]+\s*=/gi, '');
  // কন্ট্রোল ক্যারেক্টার অপসারণ (textarea-তে প্রয়োজনে নতুন লাইন রাখা হয়)
  cleaned = allowNewlines
    ? cleaned.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    : cleaned.replace(/[\u0000-\u001F\u007F]/g, ' ');

  if (allowNewlines) {
    cleaned = cleaned.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n');
  } else {
    cleaned = cleaned.replace(/\s+/g, ' ');
  }

  cleaned = cleaned.trim();
  if (cleaned.length > maxLength) {
    cleaned = cleaned.slice(0, maxLength);
  }
  return cleaned;
}

export function validateSafeText(
  raw: string,
  options: {
    fieldLabelBn: string;
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    allowNewlines?: boolean;
  },
): ValidationResult<string> {
  const {
    fieldLabelBn,
    required = true,
    minLength = 0,
    maxLength = 300,
    allowNewlines = false,
  } = options;

  const value = sanitizeTextInput(raw, { maxLength: maxLength + 100, allowNewlines });

  if (!value) {
    return required
      ? { valid: false, value: '', errorBn: `${fieldLabelBn} লিখুন।` }
      : { valid: true, value: '', errorBn: null };
  }

  if (value.length > maxLength) {
    return {
      valid: false,
      value: value.slice(0, maxLength),
      errorBn: `${fieldLabelBn} সর্বোচ্চ ${toBnDigits(maxLength)} অক্ষরের মধ্যে রাখুন।`,
    };
  }

  if (minLength > 0 && value.length < minLength) {
    return {
      valid: false,
      value,
      errorBn: `${fieldLabelBn} কমপক্ষে ${toBnDigits(minLength)} অক্ষরের হতে হবে।`,
    };
  }

  return { valid: true, value, errorBn: null };
}

export function maskBangladeshMobile(normalized: string): string {
  const digits = normalized.replace(/\D/g, '');
  if (digits.length !== 11) return '';
  return `${digits.slice(0, 3)}****${digits.slice(7)}`;
}

/**
 * বাংলা/ইংরেজি অঙ্ক নরমালাইজ করে বৈধ বাংলাদেশি মোবাইল নম্বর (01[3-9]XXXXXXXX) যাচাই করে।
 */
export function validateBangladeshMobile(raw: string): MobileValidationResult {
  const ascii = normalizeDigits(String(raw ?? '')).trim();
  const compact = ascii.replace(/[\s\-()]/g, '');

  if (!compact) {
    return {
      valid: false,
      normalized: '',
      masked: '',
      errorBn: 'মোবাইল নম্বর লিখুন।',
    };
  }

  let digits = compact;
  if (digits.startsWith('+880')) {
    digits = `0${digits.slice(4)}`;
  } else if (digits.startsWith('880') && digits.length === 13) {
    digits = `0${digits.slice(3)}`;
  }

  if (!/^\d+$/.test(digits)) {
    return {
      valid: false,
      normalized: '',
      masked: '',
      errorBn: 'মোবাইল নম্বরে কেবল সংখ্যা লিখুন।',
    };
  }

  if (!/^01[3-9]\d{8}$/.test(digits)) {
    return {
      valid: false,
      normalized: digits.slice(0, 11),
      masked: '',
      errorBn: 'বৈধ ১১ অঙ্কের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: ০১৭XXXXXXXX)।',
    };
  }

  return {
    valid: true,
    normalized: digits,
    masked: maskBangladeshMobile(digits),
    errorBn: null,
  };
}

/**
 * সংখ্যা, পরিমাণ বা মাপ যাচাই: বাংলা/ইংরেজি অঙ্ক, ঋণাত্মক গার্ড, দশমিক নিয়ন্ত্রণ ও রেঞ্জ সীমা।
 */
export function validatePositiveNumber(
  raw: string,
  options: {
    fieldLabelBn: string;
    min?: number;
    max?: number;
    allowDecimal?: boolean;
    required?: boolean;
  },
): ValidationResult<number | null> {
  const {
    fieldLabelBn,
    min = 0.01,
    max = 1000000,
    allowDecimal = true,
    required = true,
  } = options;

  const ascii = normalizeDigits(String(raw ?? '')).trim();

  if (!ascii) {
    return required
      ? { valid: false, value: null, errorBn: `${fieldLabelBn} লিখুন।` }
      : { valid: true, value: null, errorBn: null };
  }

  if (ascii.startsWith('-')) {
    return { valid: false, value: null, errorBn: `${fieldLabelBn} ঋণাত্মক হতে পারবে না।` };
  }

  const pattern = allowDecimal ? /^\d+(\.\d{1,2})?$/ : /^\d+$/;
  if (!pattern.test(ascii)) {
    return {
      valid: false,
      value: null,
      errorBn: allowDecimal
        ? `${fieldLabelBn}-এ বৈধ সংখ্যা দিন (সর্বোচ্চ ২ দশমিক ঘর)।`
        : `${fieldLabelBn}-এ কেবল পূর্ণসংখ্যা দিন।`,
    };
  }

  const parsed = Number(ascii);
  if (!Number.isFinite(parsed) || parsed < min) {
    return {
      valid: false,
      value: null,
      errorBn: `${fieldLabelBn} কমপক্ষে ${toBnDigits(min)} হতে হবে।`,
    };
  }

  if (parsed > max) {
    return {
      valid: false,
      value: null,
      errorBn: `${fieldLabelBn} সর্বোচ্চ ${toBnDigits(max)}-এর মধ্যে হতে হবে।`,
    };
  }

  return { valid: true, value: parsed, errorBn: null };
}

export function getTodayIsoLocal(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidCalendarIsoDate(isoDate: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  const [year, month, day] = isoDate.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

/**
 * ডেলিভারি/অ্যাপয়েন্টমেন্ট তারিখ যাচাই: অতীত তারিখ ও অযৌক্তিক দূর-ভবিষ্যৎ তারিখ ব্লক করে।
 */
export function validateSafeDate(
  isoDate: string,
  options: {
    fieldLabelBn?: string;
    required?: boolean;
    minDateIso?: string;
    maxDateIso?: string;
  } = {},
): ValidationResult<string> {
  const today = getTodayIsoLocal();
  const {
    fieldLabelBn = 'তারিখ',
    required = true,
    minDateIso = today,
    maxDateIso = addDaysIso(today, 365),
  } = options;

  const trimmed = normalizeDigits(String(isoDate ?? '')).trim();
  if (!trimmed) {
    return required
      ? { valid: false, value: '', errorBn: `${fieldLabelBn} নির্বাচন করুন।` }
      : { valid: true, value: '', errorBn: null };
  }

  if (!isValidCalendarIsoDate(trimmed)) {
    return { valid: false, value: '', errorBn: `বৈধ ${fieldLabelBn} নির্বাচন করুন।` };
  }

  if (trimmed < minDateIso) {
    return { valid: false, value: trimmed, errorBn: `${fieldLabelBn} অতীত হতে পারবে না।` };
  }

  if (trimmed > maxDateIso) {
    return {
      valid: false,
      value: trimmed,
      errorBn: `${fieldLabelBn} অনুমোদিত সীমার বাইরে।`,
    };
  }

  return { valid: true, value: trimmed, errorBn: null };
}

/**
 * ড্রপডাউন/অপশন হুইটলিস্ট যাচাই: কেবল অনুমোদিত enum মান গ্রহণ করে।
 */
export function validateEnumSelection<T extends string>(
  value: string,
  allowedValues: readonly T[],
  fieldLabelBn: string,
): ValidationResult<T | null> {
  const allowedSet = new Set<string>(allowedValues);
  if (!value || !allowedSet.has(value)) {
    return {
      valid: false,
      value: null,
      errorBn: `${fieldLabelBn}-এর জন্য তালিকা থেকে বৈধ একটি অপশন বেছে নিন।`,
    };
  }
  return { valid: true, value: value as T, errorBn: null };
}

/**
 * কঠোর ইমেইল ফরম্যাট যাচাই (স্যানিটাইজ, দৈর্ঘ্য সীমা ও ডোমেইন ফরম্যাট)।
 */
export function validateEmail(
  raw: string,
  options: { required?: boolean; maxLength?: number } = {},
): ValidationResult<string> {
  const { required = true, maxLength = 120 } = options;
  const cleaned = sanitizeTextInput(raw, { maxLength: maxLength + 40 }).toLowerCase();

  if (!cleaned) {
    return required
      ? { valid: false, value: '', errorBn: 'ইমেইল ঠিকানা লিখুন।' }
      : { valid: true, value: '', errorBn: null };
  }

  if (cleaned.length > maxLength) {
    return {
      valid: false,
      value: cleaned.slice(0, maxLength),
      errorBn: `ইমেইল সর্বোচ্চ ${toBnDigits(maxLength)} অক্ষরের মধ্যে রাখুন।`,
    };
  }

  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(cleaned)) {
    return {
      valid: false,
      value: cleaned,
      errorBn: 'সঠিক ইমেইল ঠিকানা লিখুন (যেমন: name@gmail.com)।',
    };
  }

  return { valid: true, value: cleaned, errorBn: null };
}

/**
 * ডেমো পিন যাচাই: বাংলা/ইংরেজি অঙ্ক নরমালাইজ ও ৪–৮ অঙ্কের সীমা।
 */
export function validatePinCode(raw: string): ValidationResult<string> {
  const normalized = normalizeDigits(String(raw ?? '')).trim();
  if (!normalized) {
    return { valid: false, value: '', errorBn: 'ডেমো পিন লিখুন।' };
  }
  if (!/^\d{4,8}$/.test(normalized)) {
    return { valid: false, value: '', errorBn: 'পিন ৪ থেকে ৮ অঙ্কের সংখ্যা হতে হবে।' };
  }
  return { valid: true, value: normalized, errorBn: null };
}

/**
 * ডাবল-সাবমিট প্রতিরোধক গার্ড (ফর্ম/পেমেন্ট/অর্ডার অনুরোধের জন্য)।
 */
export function createSubmitGuard(): {
  tryAcquire: () => boolean;
  release: () => void;
  isLocked: () => boolean;
} {
  let locked = false;
  return {
    tryAcquire: () => {
      if (locked) return false;
      locked = true;
      return true;
    },
    release: () => {
      locked = false;
    },
    isLocked: () => locked,
  };
}
