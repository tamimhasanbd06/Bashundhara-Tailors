/**
 * বসুন্ধরা টেইলার্স • ৭৬টি ফিচারের প্রস্তাবিত অবস্থা
 * (বসুন্ধরা-ফিচার-নির্বাচন.html ও ০১-পরিধি/ফিচার-খাতা অনুযায়ী)
 */

export type FeatureStage = 'demo' | 'later' | 'excluded';

export interface FeatureSpec {
  id: string;
  group: string;
  titleBn: string;
  stage: FeatureStage;
}

export const FEATURES: FeatureSpec[] = [
  { id: 'A01', group: 'A', titleBn: 'হোমপেজ', stage: 'demo' },
  { id: 'A02', group: 'A', titleBn: 'পোশাকের তালিকা', stage: 'demo' },
  { id: 'A03', group: 'A', titleBn: 'পোশাকের বিস্তারিত', stage: 'demo' },
  { id: 'A04', group: 'A', titleBn: 'সেবা ও মজুরির তালিকা', stage: 'demo' },
  { id: 'A05', group: 'A', titleBn: 'পরিচিতি ও যোগাযোগ', stage: 'demo' },
  { id: 'A06', group: 'A', titleBn: 'সহায়তা ও নীতিমালা', stage: 'demo' },
  { id: 'A07', group: 'A', titleBn: 'কাজের গ্যালারি ও রিভিউ', stage: 'later' },
  { id: 'B01', group: 'B', titleBn: 'কাপড়ের উৎস', stage: 'demo' },
  { id: 'B02', group: 'B', titleBn: 'কাপড়ের ক্যাটালগ', stage: 'demo' },
  { id: 'B03', group: 'B', titleBn: 'নকশা বাছাই', stage: 'demo' },
  { id: 'B04', group: 'B', titleBn: 'বিশেষ নির্দেশনা', stage: 'demo' },
  { id: 'B05', group: 'B', titleBn: 'শুধু কাপড় বিক্রি', stage: 'later' },
  { id: 'C01', group: 'C', titleBn: 'কার জন্য পোশাক', stage: 'demo' },
  { id: 'C02', group: 'C', titleBn: 'পোশাকভিত্তিক মাপ', stage: 'demo' },
  { id: 'C03', group: 'C', titleBn: 'মাপ দেওয়ার পদ্ধতি', stage: 'demo' },
  { id: 'C04', group: 'C', titleBn: 'মাপের গাইড ও যাচাই', stage: 'demo' },
  { id: 'C05', group: 'C', titleBn: 'মাপের ইতিহাস', stage: 'demo' },
  { id: 'C06', group: 'C', titleBn: 'মাপ নেওয়ার সময় বুকিং', stage: 'later' },
  { id: 'D01', group: 'D', titleBn: 'অর্ডার ব্যাগ', stage: 'demo' },
  { id: 'D02', group: 'D', titleBn: 'খরচের বিবরণ', stage: 'demo' },
  { id: 'D03', group: 'D', titleBn: 'ডেলিভারি নির্বাচন', stage: 'demo' },
  { id: 'D04', group: 'D', titleBn: 'অর্ডার অনুরোধ', stage: 'demo' },
  { id: 'D05', group: 'D', titleBn: 'দ্রুত বা উৎসবের অর্ডার', stage: 'later' },
  { id: 'E01', group: 'E', titleBn: 'ডেমো প্রবেশ', stage: 'demo' },
  { id: 'E02', group: 'E', titleBn: 'আমার অর্ডার', stage: 'demo' },
  { id: 'E03', group: 'E', titleBn: 'আমার মাপ ও ঠিকানা', stage: 'demo' },
  { id: 'E04', group: 'E', titleBn: 'আমার হিসাব', stage: 'demo' },
  { id: 'E05', group: 'E', titleBn: 'আবার অর্ডার ও সংশোধন', stage: 'later' },
  { id: 'E06', group: 'E', titleBn: 'নিরাপদ লগইন', stage: 'later' },
  { id: 'F01', group: 'F', titleBn: 'আজকের সারাংশ', stage: 'demo' },
  { id: 'F02', group: 'F', titleBn: 'কাউন্টারে নতুন অর্ডার', stage: 'demo' },
  { id: 'F03', group: 'F', titleBn: 'ক্রেতার খাতা', stage: 'demo' },
  { id: 'F04', group: 'F', titleBn: 'সব অর্ডার', stage: 'demo' },
  { id: 'F05', group: 'F', titleBn: 'অর্ডারের বিস্তারিত', stage: 'demo' },
  { id: 'F06', group: 'F', titleBn: 'দোকান ও ওয়েবসাইট সেটিংস', stage: 'later' },
  { id: 'G01', group: 'G', titleBn: 'কাজ বণ্টন', stage: 'demo' },
  { id: 'G02', group: 'G', titleBn: 'আমার কাজ ও কাজের স্লিপ', stage: 'demo' },
  { id: 'G03', group: 'G', titleBn: 'কাজের ধাপ', stage: 'demo' },
  { id: 'G04', group: 'G', titleBn: 'ফিটিং সংশোধন', stage: 'demo' },
  { id: 'G05', group: 'G', titleBn: 'আংশিক ডেলিভারি', stage: 'demo' },
  { id: 'G06', group: 'G', titleBn: 'কারিগরের মজুরি', stage: 'later' },
  { id: 'H01', group: 'H', titleBn: 'সরবরাহকারীর খাতা', stage: 'demo' },
  { id: 'H02', group: 'H', titleBn: 'কাপড় গ্রহণ', stage: 'demo' },
  { id: 'H03', group: 'H', titleBn: 'রোলভিত্তিক মজুত', stage: 'demo' },
  { id: 'H04', group: 'H', titleBn: 'গ্রাহকের কাপড়', stage: 'demo' },
  { id: 'H05', group: 'H', titleBn: 'ক্রয় ও ফেরত', stage: 'later' },
  { id: 'H06', group: 'H', titleBn: 'স্টক সতর্কতা', stage: 'later' },
  { id: 'I01', group: 'I', titleBn: 'বিল ও মানি রিসিট', stage: 'demo' },
  { id: 'I02', group: 'I', titleBn: 'পেমেন্ট ডেমো', stage: 'demo' },
  { id: 'I03', group: 'I', titleBn: 'অগ্রিম ও বকেয়া', stage: 'demo' },
  { id: 'I04', group: 'I', titleBn: 'দৈনিক ক্যাশবুক', stage: 'demo' },
  { id: 'I05', group: 'I', titleBn: 'লাইভ গেটওয়ে', stage: 'later' },
  { id: 'I06', group: 'I', titleBn: 'হিসাব ও লাভ-ক্ষতি', stage: 'later' },
  { id: 'J01', group: 'J', titleBn: 'মালিকের রিপোর্ট', stage: 'demo' },
  { id: 'J02', group: 'J', titleBn: 'ডেমো ডেটা ও পরীক্ষা', stage: 'demo' },
  { id: 'J03', group: 'J', titleBn: 'বার্তা পাঠানো', stage: 'later' },
  { id: 'J04', group: 'J', titleBn: 'ফ্রাপে ও ইআরপি সংযোগ', stage: 'later' },
  { id: 'J05', group: 'J', titleBn: 'নিরাপত্তা ও পুনরুদ্ধার', stage: 'later' },
  { id: 'J06', group: 'J', titleBn: 'একাধিক শাখা', stage: 'excluded' },
  { id: 'K01', group: 'K', titleBn: 'অর্ডার অনুসন্ধান', stage: 'demo' },
  { id: 'K02', group: 'K', titleBn: 'দায়িত্বভেদে কাজের পর্দা', stage: 'demo' },
  { id: 'K03', group: 'K', titleBn: 'প্রিন্টের আলাদা ছাঁচ', stage: 'demo' },
  { id: 'K04', group: 'K', titleBn: 'পছন্দের তালিকা', stage: 'later' },
  { id: 'K05', group: 'K', titleBn: 'অভিযোগ ও সহায়তা', stage: 'later' },
  { id: 'K06', group: 'K', titleBn: 'প্রচার ও ছাড়', stage: 'later' },
  { id: 'K07', group: 'K', titleBn: 'বার্তা কেন্দ্র', stage: 'later' },
  { id: 'L01', group: 'L', titleBn: 'ক্যালেন্ডার ও ধারণক্ষমতা', stage: 'later' },
  { id: 'L02', group: 'L', titleBn: 'বারকোড ও কিউআর', stage: 'later' },
  { id: 'L03', group: 'L', titleBn: 'প্রাতিষ্ঠানিক অর্ডার', stage: 'later' },
  { id: 'L04', group: 'L', titleBn: 'প্রতিবেদন রপ্তানি', stage: 'later' },
  { id: 'L05', group: 'L', titleBn: 'বাসায় মাপ', stage: 'excluded' },
  { id: 'L06', group: 'L', titleBn: 'লয়্যালটি', stage: 'excluded' },
  { id: 'L07', group: 'L', titleBn: 'অ্যাপের মতো ব্যবহার', stage: 'excluded' },
  { id: 'L08', group: 'L', titleBn: 'বাংলা সহকারী', stage: 'excluded' },
  { id: 'L09', group: 'L', titleBn: 'নকশার পরামর্শ', stage: 'excluded' },
  { id: 'L10', group: 'L', titleBn: 'ভার্চুয়াল ট্রায়াল', stage: 'excluded' },
];

export function isFeatureEnabled(id: string): boolean {
  const f = FEATURES.find((item) => item.id === id);
  return f?.stage === 'demo';
}
