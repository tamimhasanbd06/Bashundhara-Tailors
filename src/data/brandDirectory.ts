/**
 * বসুন্ধরা ফেব্রিক্স অ্যান্ড টেইলার্স — অনুমোদিত ব্র্যান্ড পরিচিতি, শাখা ও হটলাইন তালিকা
 *
 * সীমা ও নীতি:
 * - এটি কেবল যোগাযোগ, ঠিকানা ও পরিচিতির একক রেফারেন্স।
 * - J06 (মাল্টি-ব্রাঞ্চ গুদাম, স্টক বা ক্যাশ হিসাব) চালু করা হয়নি।
 * - নমুনা-তথ্য.json-এর দাম, রসিদ বা seed অপরিবর্তিত।
 * - বাসায় গিয়ে মাপ নেওয়া (L05) স্থায়ীভাবে বাদ।
 */

import { normalizeDigits } from '../domain/format';

export interface BranchContactInfo {
  id: string;
  labelBn: string;
  addressBn: string;
  hotlinesBn: readonly string[];
}

export const BRAND_DIRECTORY = {
  primaryNameBn: 'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স',
  alternateNameBn: 'বসুন্ধরা মেন্স টেইলার্স এন্ড ফেব্রিক্স',
  englishName: 'Bashundhara Fabrics & Tailors',
  verifiedAreaBn:
    'মাদানী নগর, নারায়ণগঞ্জ সিটি কর্পোরেশনের ৩ নম্বর ওয়ার্ড, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ',
  formerOwnerNoteBn:
    'উল্লিখিত/তৎকালীন মালিক: মো. জসিম উদ্দিন (২০২১ সালের স্থানীয় সংবাদ সূত্র অনুযায়ী; বর্তমান মালিকানা, পূর্ণ রাস্তা-দোকান নম্বর ও শাখার সংখ্যা যাচাইসাপেক্ষ)',
  tailoringScopeBn:
    'কাপড় ও কাস্টম টেইলারিং প্রতিষ্ঠান (পাঞ্জাবি ও পায়জামার কাপড়সহ ৮ ধরনের পোশাক প্রস্তুতির সেবা: পাঞ্জাবি, জুব্বা, পায়জামা, কোট, কোটি, ব্লেজার, ফরমাল ড্রেস ও ব্লেজার প্যান্ট)',
  facebookPageId: '61571978537828',
  facebookPageUrl: 'https://www.facebook.com/profile.php?id=61571978537828',
  facebookPageNoteBn:
    'অফিসিয়াল Facebook পেজ (ID: 61571978537828 — লিংক যাচাইসাপেক্ষ)',
  verificationWarningBn:
    'বর্তমান মালিকানা, পূর্ণ রাস্তা-দোকান নম্বর, শাখার সংখ্যা, খোলার সময়, WhatsApp, ইমেইল ও Facebook লিংক যাচাইসাপেক্ষ। অজানা কোনো যোগাযোগ তথ্য অনুমান করে বসানো হয়নি।',
  alterationPolicyNoteBn:
    'ফিটিংয়ে ১ বছর পর্যন্ত ফ্রি অল্টারেশন/রিপ্লেসমেন্ট — যাচাইসাপেক্ষ নীতি নোট (নমুনা দাম, রসিদ ও seed অপরিবর্তিত)।',
  branches: [
    {
      id: 'main',
      labelBn: 'প্রধান শাখা (তালিকাভুক্ত — যাচাইসাপেক্ষ)',
      addressBn: 'দোকান নং- ১২/১৩, হাজী হোসেন প্লাজা মার্কেট, ডেমরা স্টাফ কোয়ার্টার, ঢাকা',
      hotlinesBn: ['০১৩০২-৫৪৭০৩৮'],
    },
    {
      id: 'ababil',
      labelBn: 'আবাবিল মার্কেট শাখা (তালিকাভুক্ত — যাচাইসাপেক্ষ)',
      addressBn: 'আবাবিল মার্কেট, মাদ্রাসা রোড, মাদানীনগর, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ',
      hotlinesBn: ['০১৭২১-৮৩৯৮৭৩'],
    },
    {
      id: 'city-tower',
      labelBn: 'সিটি টাওয়ার শাখা (তালিকাভুক্ত — যাচাইসাপেক্ষ)',
      addressBn: 'দোকান নং- ১৫/১৬, প্রথম তলা, ১২৫ মাদানীনগর সিটি টাওয়ার, চিটাগাং রোড, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ',
      hotlinesBn: ['০১৩০২-৫৪৭০৩৮', '০১৮৪১-৬৭০৫২২'],
    },
  ] as readonly BranchContactInfo[],
} as const;

export function toTelHref(phoneBn: string): string {
  const digits = normalizeDigits(phoneBn).replace(/\D/g, '');
  if (!digits) return '#';
  return `tel:+88${digits}`;
}
