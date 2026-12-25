/**
 * বসুন্ধরা টেইলার্স — টাইপযুক্ত অ্যাসেট ম্যানিফেস্ট ও রেজিস্ট্রি
 * সব অ্যাসেট স্থানীয় public/assets/tailoring/ ফোল্ডারে সংরক্ষিত (ওয়াটারমার্কমুক্ত ও অফলাইন-বান্ধব)।
 * প্রতিটি নমুনা ছবিতে isSample: true চিহ্নিত আছে।
 */

export type AssetCategory = 'panjabi' | 'jubba' | 'pajama' | 'formal' | 'fabric' | 'craft';

export type AssetFilterKey = 'all' | AssetCategory;

export type AssetSourceType = 'photo' | 'vector';

export interface TailorAssetEntry {
  id: string;
  src: string;
  altBn: string;
  titleBn: string;
  subtitleBn: string;
  category: AssetCategory;
  categoryLabelBn: string;
  aspectRatio: '4:3' | '16:9';
  isSample: boolean;
  sourceType: AssetSourceType;
  productsPath: string;
  customOrderPath: string;
}

export interface AssetFilterOption {
  key: AssetFilterKey;
  labelBn: string;
}

export const ASSET_CATEGORY_FILTERS: readonly AssetFilterOption[] = [
  { key: 'all', labelBn: 'সব নমুনা' },
  { key: 'panjabi', labelBn: 'পাঞ্জাবি' },
  { key: 'jubba', labelBn: 'জুব্বা' },
  { key: 'pajama', labelBn: 'পায়জামা' },
  { key: 'formal', labelBn: 'শার্ট · প্যান্ট · স্যুট' },
  { key: 'fabric', labelBn: 'কাপড়ের বুনন' },
  { key: 'craft', labelBn: 'কর্মশালা ও মাপ' },
] as const;

export const TAILOR_ASSET_MANIFEST: readonly TailorAssetEntry[] = [
  {
    id: 'panjabi-forest-cotton',
    src: '/assets/tailoring/panjabi-forest-cotton.jpg',
    altBn: 'গাঢ় সবুজ সুতি পাঞ্জাবি ও ব্যান্ড কলার নমুনা',
    titleBn: 'গাঢ় সবুজ সুতি পাঞ্জাবি',
    subtitleBn: 'ব্যান্ড কলার ও পিতলের বোতাম',
    category: 'panjabi',
    categoryLabelBn: 'পাঞ্জাবি',
    aspectRatio: '4:3',
    isSample: true,
    sourceType: 'photo',
    productsPath: '/products?category=panjabi',
    customOrderPath: '/custom-order?category=panjabi',
  },
  {
    id: 'garment-kabli-set',
    src: '/assets/tailoring/garment-kabli-set.svg',
    altBn: 'কাবলি পাঞ্জাবি ও পকেট নকশার রেখাচিত্র নমুনা',
    titleBn: 'কাবলি কাট নকশা',
    subtitleBn: 'দুই বুক পকেট ও ক্লাসিক ফিট',
    category: 'panjabi',
    categoryLabelBn: 'পাঞ্জাবি',
    aspectRatio: '4:3',
    isSample: true,
    sourceType: 'vector',
    productsPath: '/products?category=panjabi',
    customOrderPath: '/custom-order?category=panjabi',
  },
  {
    id: 'jubba-charcoal-tailored',
    src: '/assets/tailoring/jubba-charcoal-tailored.jpg',
    altBn: 'চারকোল রঙের কাস্টম জুব্বা ও কাফ স্টিচিং নমুনা',
    titleBn: 'চারকোল কাস্টম জুব্বা',
    subtitleBn: 'টোনাল কলার স্টিচ ও কাফ হাতা',
    category: 'jubba',
    categoryLabelBn: 'জুব্বা',
    aspectRatio: '4:3',
    isSample: true,
    sourceType: 'photo',
    productsPath: '/products?category=jubba',
    customOrderPath: '/custom-order?category=jubba',
  },
  {
    id: 'pajama-ivory-linen',
    src: '/assets/tailoring/pajama-ivory-linen.jpg',
    altBn: 'আইভরি সুতি পায়জামা ও ফিতা কোমর নমুনা',
    titleBn: 'আইভরি সুতি পায়জামা',
    subtitleBn: 'ডাবল স্টিচ মুহুরি ও ফিতা কোমর',
    category: 'pajama',
    categoryLabelBn: 'পায়জামা',
    aspectRatio: '4:3',
    isSample: true,
    sourceType: 'photo',
    productsPath: '/products?category=pajama',
    customOrderPath: '/custom-order?category=pajama',
  },
  {
    id: 'shirt-white-bespoke',
    src: '/assets/tailoring/shirt-white-bespoke.jpg',
    altBn: 'সাদা ফর্মাল শার্ট ও নেভি কাফ লাইনিং নমুনা',
    titleBn: 'সাদা ফর্মাল শার্ট',
    subtitleBn: 'স্প্রেড কলার ও নেভি কাফ লাইনিং',
    category: 'formal',
    categoryLabelBn: 'শার্ট · প্যান্ট · স্যুট',
    aspectRatio: '4:3',
    isSample: true,
    sourceType: 'photo',
    productsPath: '/products',
    customOrderPath: '/custom-order',
  },
  {
    id: 'suit-navy-blazer',
    src: '/assets/tailoring/suit-navy-blazer.jpg',
    altBn: 'নেভি ব্লু কাস্টম স্যুট ব্লেজার নমুনা',
    titleBn: 'নেভি কাস্টম স্যুট ব্লেজার',
    subtitleBn: 'নচ ল্যাপেল ও ক্লাসিক শোল্ডার ফিট',
    category: 'formal',
    categoryLabelBn: 'শার্ট · প্যান্ট · স্যুট',
    aspectRatio: '4:3',
    isSample: true,
    sourceType: 'photo',
    productsPath: '/products',
    customOrderPath: '/custom-order',
  },
  {
    id: 'garment-formal-trouser',
    src: '/assets/tailoring/garment-formal-trouser.svg',
    altBn: 'কাস্টম ফর্মাল প্যান্ট প্যাটার্ন নমুনা',
    titleBn: 'ফর্মাল প্যান্ট প্যাটার্ন',
    subtitleBn: 'স্ট্রেট কাট ও সাইড পকেট ফিনিশিং',
    category: 'formal',
    categoryLabelBn: 'শার্ট · প্যান্ট · স্যুট',
    aspectRatio: '4:3',
    isSample: true,
    sourceType: 'vector',
    productsPath: '/products',
    customOrderPath: '/custom-order',
  },
  {
    id: 'fabric-cotton-weave',
    src: '/assets/tailoring/fabric-cotton-weave.svg',
    altBn: 'গভীর সবুজ সুতি কাপড়ের বুনন টেক্সচার নমুনা',
    titleBn: 'গভীর সবুজ সুতি বুনন',
    subtitleBn: 'হালকা ও আরামদায়ক দৈনন্দিন কাপড়',
    category: 'fabric',
    categoryLabelBn: 'কাপড়ের বুনন',
    aspectRatio: '4:3',
    isSample: true,
    sourceType: 'vector',
    productsPath: '/fabrics',
    customOrderPath: '/custom-order?source=shop',
  },
  {
    id: 'fabric-linen-ivory',
    src: '/assets/tailoring/fabric-linen-ivory.svg',
    altBn: 'আইভরি লিনেন কাপড়ের বুনন টেক্সচার নমুনা',
    titleBn: 'আইভরি লিনেন বুনন',
    subtitleBn: 'গরমের উপযোগী শ্বাসপ্রশ্বাসযোগ্য বুনন',
    category: 'fabric',
    categoryLabelBn: 'কাপড়ের বুনন',
    aspectRatio: '4:3',
    isSample: true,
    sourceType: 'vector',
    productsPath: '/fabrics',
    customOrderPath: '/custom-order?source=shop',
  },
  {
    id: 'fabric-oxford-navy',
    src: '/assets/tailoring/fabric-oxford-navy.svg',
    altBn: 'নেভি অক্সফোর্ড কাপড়ের বুনন টেক্সচার নমুনা',
    titleBn: 'নেভি অক্সফোর্ড উইভ',
    subtitleBn: 'শার্ট ও স্যুটের উপযোগী শক্ত বুনন',
    category: 'fabric',
    categoryLabelBn: 'কাপড়ের বুনন',
    aspectRatio: '4:3',
    isSample: true,
    sourceType: 'vector',
    productsPath: '/fabrics',
    customOrderPath: '/custom-order?source=shop',
  },
  {
    id: 'fabric-silk-gold',
    src: '/assets/tailoring/fabric-silk-gold.svg',
    altBn: 'সোনালি সিল্ক-কটন বুনন টেক্সচার নমুনা',
    titleBn: 'সোনালি সিল্ক-কটন বুনন',
    subtitleBn: 'উৎসবের পাঞ্জাবি ও বিশেষ আয়োজনের জন্য',
    category: 'fabric',
    categoryLabelBn: 'কাপড়ের বুনন',
    aspectRatio: '4:3',
    isSample: true,
    sourceType: 'vector',
    productsPath: '/fabrics',
    customOrderPath: '/custom-order?source=shop',
  },
  {
    id: 'workshop-cutting-table',
    src: '/assets/tailoring/workshop-cutting-table.jpg',
    altBn: 'কাটিং টেবিল, কাঁচি, মাপের ফিতা ও কাপড়ের রোলের নমুনা দৃশ্য',
    titleBn: 'কাটিং টেবিল ও কাপড়ের রোল',
    subtitleBn: 'সঠিক প্যাটার্ন ও পরিষ্কার কাটিং প্রক্রিয়া',
    category: 'craft',
    categoryLabelBn: 'কর্মশালা ও মাপ',
    aspectRatio: '16:9',
    isSample: true,
    sourceType: 'photo',
    productsPath: '/products',
    customOrderPath: '/custom-order',
  },
  {
    id: 'craft-alteration-stitch',
    src: '/assets/tailoring/craft-alteration-stitch.svg',
    altBn: 'অল্টারেশন ও সূক্ষ্ম ফিটিং সেলাই নকশা নমুনা',
    titleBn: 'অল্টারেশন ও ফিটিং সেলাই',
    subtitleBn: 'ট্রায়াল ও নিখুঁত ফিনিশিংয়ের প্রতীকী চিত্র',
    category: 'craft',
    categoryLabelBn: 'কর্মশালা ও মাপ',
    aspectRatio: '4:3',
    isSample: true,
    sourceType: 'vector',
    productsPath: '/pricing',
    customOrderPath: '/custom-order',
  },
  {
    id: 'craft-measurement-guide',
    src: '/assets/tailoring/craft-measurement-guide.svg',
    altBn: 'মাপের খাতা ও ফিতার প্রতীকী চিত্র (অনলাইন বা দোকানে মাপ)',
    titleBn: 'মাপের খাতা ও ফিতা',
    subtitleBn: 'অনলাইনে নিজে অথবা দোকানে এসে মাপ দিন',
    category: 'craft',
    categoryLabelBn: 'কর্মশালা ও মাপ',
    aspectRatio: '4:3',
    isSample: true,
    sourceType: 'vector',
    productsPath: '/measurement-guide',
    customOrderPath: '/measure',
  },
] as const;

export function getAssetById(id: string): TailorAssetEntry | undefined {
  return TAILOR_ASSET_MANIFEST.find((item) => item.id === id);
}

export function getAssetsByCategory(category: AssetFilterKey): TailorAssetEntry[] {
  if (category === 'all') return [...TAILOR_ASSET_MANIFEST];
  return TAILOR_ASSET_MANIFEST.filter((item) => item.category === category);
}
