import type { PaymentProviderId } from '../domain/commerce';

export type MobileBankingQrProviderId = 'bkash' | 'nagad' | 'rocket' | 'upay';

export interface MobileBankingQrProviderConfig {
  id: MobileBankingQrProviderId;
  nameBn: string;
  nameEn: string;
  shortMark: string;
  accentHex: string;
  softBorderClass: string;
  badgeTextClass: string;
  qrImagePath: string;
  /**
   * Leave null until an approved real merchant display name is verified and configured.
   * Never display invented merchant names or account numbers.
   */
  merchantDisplayName: string | null;
  instructionsBn: ReadonlyArray<string>;
  instructionsEn: ReadonlyArray<string>;
  enabled: boolean;
  /**
   * Always 'demo_qr' in demonstration mode.
   * Future real manual QR verification requires persistent backend storage + authorized staff review.
   */
  mode: 'demo_qr' | 'manual_verification';
  refPrefix: string;
}

export const DEMO_QR_WARNING_BN =
  'এটি একটি ডেমো পেমেন্ট ব্যবস্থা। এখানে কোনো প্রকৃত টাকা পরিশোধ করবেন না।';
export const DEMO_QR_WARNING_EN =
  'This is a demonstration payment system. Do not send real money.';

/**
 * Centralized configuration for the four simplified mobile banking QR payment methods.
 * Replacing individual provider QR images requires changing only the files in
 * `public/assets/payments/qr/` (or updating `qrImagePath` here) — no checkout edits needed.
 */
export const MOBILE_BANKING_QR_CONFIG: Record<
  MobileBankingQrProviderId,
  MobileBankingQrProviderConfig
> = {
  bkash: {
    id: 'bkash',
    nameBn: 'বিকাশ (bKash)',
    nameEn: 'bKash',
    shortMark: 'bK',
    accentHex: '#E2136E',
    softBorderClass: 'border-[#E2136E]/40',
    badgeTextClass: 'text-[#9B0E4C]',
    qrImagePath: '/assets/payments/qr/bkash.png',
    merchantDisplayName: null,
    instructionsBn: [
      'নিচে প্রদর্শিত বিকাশ ডেমো QR কোডটি দেখুন (বাস্তব টাকা পাঠাবেন না)।',
      'পরীক্ষার জন্য "নমুনা রেফারেন্স তৈরি করুন" বোতামে চাপুন অথবা যেকোনো সিন্থেটিক ট্রানজেকশন আইডি লিখুন।',
      '"পেমেন্ট জমা দিন" বোতামে ক্লিক করে সিমুলেটেড পেমেন্ট সম্পন্ন করুন।',
    ],
    instructionsEn: [
      'Inspect the bKash demo QR code below (do not send real money).',
      'Tap "Generate Sample Reference" or enter any synthetic transaction ID for testing.',
      'Click "Submit Demo Payment" to complete the simulated verification step.',
    ],
    enabled: true,
    mode: 'demo_qr',
    refPrefix: 'DEMO-BKSH',
  },
  nagad: {
    id: 'nagad',
    nameBn: 'নগদ (Nagad)',
    nameEn: 'Nagad',
    shortMark: 'NG',
    accentHex: '#F7941D',
    softBorderClass: 'border-[#F7941D]/50',
    badgeTextClass: 'text-[#8F4D00]',
    qrImagePath: '/assets/payments/qr/nagad.png',
    merchantDisplayName: null,
    instructionsBn: [
      'নিচে প্রদর্শিত নগদ ডেমো QR কোডটি দেখুন (বাস্তব টাকা পাঠাবেন না)।',
      'পরীক্ষার জন্য "নমুনা রেফারেন্স তৈরি করুন" বোতামে চাপুন অথবা যেকোনো সিন্থেটিক ট্রানজেকশন আইডি লিখুন।',
      '"পেমেন্ট জমা দিন" বোতামে ক্লিক করে সিমুলেটেড পেমেন্ট সম্পন্ন করুন।',
    ],
    instructionsEn: [
      'Inspect the Nagad demo QR code below (do not send real money).',
      'Tap "Generate Sample Reference" or enter any synthetic transaction ID for testing.',
      'Click "Submit Demo Payment" to complete the simulated verification step.',
    ],
    enabled: true,
    mode: 'demo_qr',
    refPrefix: 'DEMO-NGD',
  },
  rocket: {
    id: 'rocket',
    nameBn: 'রকেট (Rocket)',
    nameEn: 'Rocket',
    shortMark: 'RK',
    accentHex: '#8C3494',
    softBorderClass: 'border-[#8C3494]/40',
    badgeTextClass: 'text-[#5C1D63]',
    qrImagePath: '/assets/payments/qr/rocket.png',
    merchantDisplayName: null,
    instructionsBn: [
      'নিচে প্রদর্শিত রকেট ডেমো QR কোডটি দেখুন (বাস্তব টাকা পাঠাবেন না)।',
      'পরীক্ষার জন্য "নমুনা রেফারেন্স তৈরি করুন" বোতামে চাপুন অথবা যেকোনো সিন্থেটিক ট্রানজেকশন আইডি লিখুন।',
      '"পেমেন্ট জমা দিন" বোতামে ক্লিক করে সিমুলেটেড পেমেন্ট সম্পন্ন করুন।',
    ],
    instructionsEn: [
      'Inspect the Rocket demo QR code below (do not send real money).',
      'Tap "Generate Sample Reference" or enter any synthetic transaction ID for testing.',
      'Click "Submit Demo Payment" to complete the simulated verification step.',
    ],
    enabled: true,
    mode: 'demo_qr',
    refPrefix: 'DEMO-RCKT',
  },
  upay: {
    id: 'upay',
    nameBn: 'উপায় (Upay)',
    nameEn: 'Upay',
    shortMark: 'UP',
    accentHex: '#0066B3',
    softBorderClass: 'border-[#0066B3]/40',
    badgeTextClass: 'text-[#004478]',
    qrImagePath: '/assets/payments/qr/upay.png',
    merchantDisplayName: null,
    instructionsBn: [
      'নিচে প্রদর্শিত উপায় ডেমো QR কোডটি দেখুন (বাস্তব টাকা পাঠাবেন না)।',
      'পরীক্ষার জন্য "নমুনা রেফারেন্স তৈরি করুন" বোতামে চাপুন অথবা যেকোনো সিন্থেটিক ট্রানজেকশন আইডি লিখুন।',
      '"পেমেন্ট জমা দিন" বোতামে ক্লিক করে সিমুলেটেড পেমেন্ট সম্পন্ন করুন।',
    ],
    instructionsEn: [
      'Inspect the Upay demo QR code below (do not send real money).',
      'Tap "Generate Sample Reference" or enter any synthetic transaction ID for testing.',
      'Click "Submit Demo Payment" to complete the simulated verification step.',
    ],
    enabled: true,
    mode: 'demo_qr',
    refPrefix: 'DEMO-UPAY',
  },
};

export const MOBILE_BANKING_QR_LIST: ReadonlyArray<MobileBankingQrProviderConfig> = [
  MOBILE_BANKING_QR_CONFIG.bkash,
  MOBILE_BANKING_QR_CONFIG.nagad,
  MOBILE_BANKING_QR_CONFIG.rocket,
  MOBILE_BANKING_QR_CONFIG.upay,
];

export function isMobileBankingQrProvider(
  provider: PaymentProviderId | string,
): provider is MobileBankingQrProviderId {
  return (
    provider === 'bkash' ||
    provider === 'nagad' ||
    provider === 'rocket' ||
    provider === 'upay'
  );
}

export function generateDemoQrTxRef(provider: MobileBankingQrProviderId): string {
  const cfg = MOBILE_BANKING_QR_CONFIG[provider];
  const token = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${cfg.refPrefix}-${Date.now().toString(36).slice(-4).toUpperCase()}${token}`;
}
