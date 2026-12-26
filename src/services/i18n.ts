export type AppLocale = 'bn' | 'en';

export const GARMENT_CATEGORY_LABELS: Readonly<Record<string, { bn: string; en: string }>> = {
  panjabi: { bn: 'পাঞ্জাবি', en: 'Panjabi' },
  jubba: { bn: 'জুব্বা', en: 'Jubba' },
  pajama: { bn: 'পায়জামা', en: 'Pajama' },
  shirt: { bn: 'শার্ট', en: 'Shirt' },
  pant: { bn: 'প্যান্ট', en: 'Pant' },
  blazer: { bn: 'ব্লেজার', en: 'Blazer' },
  blazer_pant: { bn: 'ব্লেজার প্যান্ট', en: 'Blazer Pant' },
  koti: { bn: 'কোটি', en: 'Koti' },
  sherwani: { bn: 'শেরওয়ানি', en: 'Sherwani' },
};

export function t(locale: AppLocale, bn: string, en: string): string {
  return locale === 'en' ? en : bn;
}

export function formatMoneyLocale(amountBdt: number, locale: AppLocale): string {
  const safe = Number.isFinite(amountBdt) ? Math.round(amountBdt) : 0;
  if (locale === 'en') {
    return `৳${safe.toLocaleString('en-US')}`;
  }
  const bnDigits = '০১২৩৪৫৬৭৮৯';
  const formatted = safe
    .toLocaleString('en-IN')
    .replace(/\d/g, (d) => bnDigits[Number(d)] ?? d);
  return `৳${formatted}`;
}

export function formatIntLocale(value: number, locale: AppLocale): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  if (locale === 'en') return safe.toLocaleString('en-US');
  const bnDigits = '০১২৩৪৫৬৭৮৯';
  return safe.toLocaleString('en-IN').replace(/\d/g, (d) => bnDigits[Number(d)] ?? d);
}
