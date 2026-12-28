import {
  CtConsumptionRule,
  CtDesignOption,
  CtDesignValue,
  CtFabric,
  CtFabricCountry,
  CtFabricGarmentCompat,
  CtFabricVariant,
  CtGarmentType,
  CtMeasurementTemplate,
  CtTailoringCharge,
  RmCategory,
  RmColor,
  RmImage,
  RmProduct,
  RmSize,
  RmVariant,
} from '../domain/commerce';

/**
 * Phase 06 — Development Seed Blueprint (is_demo_seed: true)
 * Uses ONLY verified local assets under /assets/tailoring/* and /assets/fabrics/*.
 * Zero external hotlinks, zero L05 references, zero unverified building names.
 * Textile composition/width/GSM ranges align with general industry textile standards.
 */

export function buildRmColorsSeed(): RmColor[] {
  return [
    { id: 'CLR-FOREST', code: 'forest', name_bn: 'ফরেস্ট গ্রিন', name_en: 'Forest Green', hex: '#0F3D2E' },
    { id: 'CLR-IVORY', code: 'ivory', name_bn: 'ওয়ার্ম আইভরি', name_en: 'Warm Ivory', hex: '#EFE7D8' },
    { id: 'CLR-CHARCOAL', code: 'charcoal', name_bn: 'চারকোল ব্ল্যাক', name_en: 'Charcoal', hex: '#232629' },
    { id: 'CLR-NAVY', code: 'navy', name_bn: 'মিডনাইট নেভি', name_en: 'Midnight Navy', hex: '#1B2A4A' },
    { id: 'CLR-WHITE', code: 'white', name_bn: 'ক্লাসিক হোয়াইট', name_en: 'Classic White', hex: '#F7F5F0' },
    { id: 'CLR-MAROON', code: 'maroon', name_bn: 'রয়্যাল মেরুন', name_en: 'Royal Maroon', hex: '#5E1B24' },
    { id: 'CLR-GOLD', code: 'gold', name_bn: 'শ্যাম্পেইন গোল্ড', name_en: 'Champagne Gold', hex: '#C5A059' },
    { id: 'CLR-SLATE', code: 'slate', name_bn: 'স্লেট গ্রে', name_en: 'Slate Grey', hex: '#555E68' },
  ];
}

export function buildRmSizesSeed(): RmSize[] {
  return [
    { id: 'SZ-M', code: 'M', label_bn: 'M (৪০)', label_en: 'M (40)', sort_order: 1 },
    { id: 'SZ-L', code: 'L', label_bn: 'L (৪২)', label_en: 'L (42)', sort_order: 2 },
    { id: 'SZ-XL', code: 'XL', label_bn: 'XL (৪৪)', label_en: 'XL (44)', sort_order: 3 },
    { id: 'SZ-XXL', code: 'XXL', label_bn: 'XXL (৪৬)', label_en: 'XXL (46)', sort_order: 4 },
    { id: 'SZ-XXXL', code: 'XXXL', label_bn: 'XXXL (৪৮)', label_en: 'XXXL (48)', sort_order: 5 },
  ];
}

const TOP_SIZE_GUIDE = [
  { size_code: 'M' as const, chest_in: '40"', length_in: '40"', shoulder_in: '17.5"', sleeve_in: '24.5"' },
  { size_code: 'L' as const, chest_in: '42"', length_in: '42"', shoulder_in: '18.5"', sleeve_in: '25.5"' },
  { size_code: 'XL' as const, chest_in: '44"', length_in: '44"', shoulder_in: '19.5"', sleeve_in: '26"' },
  { size_code: 'XXL' as const, chest_in: '46"', length_in: '45"', shoulder_in: '20.5"', sleeve_in: '26.5"' },
  { size_code: 'XXXL' as const, chest_in: '48"', length_in: '46"', shoulder_in: '21.5"', sleeve_in: '27"' },
];

const SHIRT_SIZE_GUIDE = [
  { size_code: 'M' as const, chest_in: '40"', length_in: '29"', shoulder_in: '17.5"', sleeve_in: '24"' },
  { size_code: 'L' as const, chest_in: '42"', length_in: '30"', shoulder_in: '18.5"', sleeve_in: '24.5"' },
  { size_code: 'XL' as const, chest_in: '44"', length_in: '31"', shoulder_in: '19.5"', sleeve_in: '25.5"' },
  { size_code: 'XXL' as const, chest_in: '46"', length_in: '32"', shoulder_in: '20.5"', sleeve_in: '26"' },
  { size_code: 'XXXL' as const, chest_in: '48"', length_in: '32.5"', shoulder_in: '21.5"', sleeve_in: '26.5"' },
];

const PANT_SIZE_GUIDE = [
  { size_code: 'M' as const, chest_in: '—', waist_in: '32"', length_in: '40"', shoulder_in: '—' },
  { size_code: 'L' as const, chest_in: '—', waist_in: '34"', length_in: '40.5"', shoulder_in: '—' },
  { size_code: 'XL' as const, chest_in: '—', waist_in: '36"', length_in: '41"', shoulder_in: '—' },
  { size_code: 'XXL' as const, chest_in: '—', waist_in: '38"', length_in: '41.5"', shoulder_in: '—' },
  { size_code: 'XXXL' as const, chest_in: '—', waist_in: '40"', length_in: '42"', shoulder_in: '—' },
];

export function buildRmCategoriesSeed(): RmCategory[] {
  return [
    {
      id: 'RMC-PANJABI',
      slug: 'panjabi',
      name_bn: 'পাঞ্জাবি',
      name_en: 'Panjabi',
      description_bn: 'উৎসব ও নিত্যব্যবহারের জন্য পরিপাটি রেডিমেড পাঞ্জাবি।',
      description_en: 'Crisp ready-to-wear Panjabis tailored for festive and daily elegance.',
      sort_order: 1,
      size_guide: TOP_SIZE_GUIDE,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMC-JUBBA',
      slug: 'jubba',
      name_bn: 'জুব্বা',
      name_en: 'Jubba',
      description_bn: 'আরামদায়ক ও শালীন কাটিংয়ে প্রস্তুত আরবি ও ক্লাসিক জুব্বা।',
      description_en: 'Refined, breathable Jubbas with modest structured tailoring.',
      sort_order: 2,
      size_guide: TOP_SIZE_GUIDE.map((r) => ({ ...r, length_in: `${parseInt(r.length_in, 10) + 12}"` })),
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMC-KOTI',
      slug: 'koti',
      name_bn: 'কোটি',
      name_en: 'Koti',
      description_bn: 'পাঞ্জাবি ও ফরমাল পোশাকের সাথে মানানসই প্রিমিয়াম কোটি।',
      description_en: 'Structured Nehru and festive Kotis crafted to layer over Panjabis.',
      sort_order: 3,
      size_guide: SHIRT_SIZE_GUIDE,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMC-SHIRT',
      slug: 'shirt',
      name_bn: 'ফরমাল শার্ট',
      name_en: 'Formal Shirt',
      description_bn: 'অফিস ও দাওয়াতের জন্য ধারালো কলারের ফরমাল শার্ট।',
      description_en: 'Sharp-collared bespoke-cut formal shirts in long-staple cotton.',
      sort_order: 4,
      size_guide: SHIRT_SIZE_GUIDE,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMC-PANT',
      slug: 'pant',
      name_bn: 'প্যান্ট',
      name_en: 'Pant',
      description_bn: 'টেইলার্ড ফিট ফরমাল ট্রাউজার ও চিনো প্যান্ট।',
      description_en: 'Tailored-fit formal trousers with balanced drape and taper.',
      sort_order: 5,
      size_guide: PANT_SIZE_GUIDE,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMC-SUIT',
      slug: 'suit',
      name_bn: 'স্যুট ও ব্লেজার',
      name_en: 'Suit',
      description_bn: 'প্রফেশনাল ও ইভনিং ওয়্যারের জন্য টু-পিস স্যুট ও ব্লেজার।',
      description_en: 'Signature two-piece suits and blazers with refined shoulder structure.',
      sort_order: 6,
      size_guide: SHIRT_SIZE_GUIDE,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMC-SHERWANI',
      slug: 'sherwani',
      name_bn: 'শেরওয়ানি',
      name_en: 'Sherwani',
      description_bn: 'বিয়ে ও বিশেষ অনুষ্ঠানের জন্য রাজকীয় শেরওয়ানি সংগ্রহ।',
      description_en: 'Ceremonial Sherwanis with heirloom brocade and velvet accents.',
      sort_order: 7,
      size_guide: TOP_SIZE_GUIDE.map((r) => ({ ...r, length_in: `${parseInt(r.length_in, 10) + 4}"` })),
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
  ];
}

export function buildRmProductsSeed(): RmProduct[] {
  return [
    {
      id: 'RMP-01',
      slug: 'royal-forest-cotton-panjabi',
      category_id: 'RMC-PANJABI',
      category_slug: 'panjabi',
      name_bn: 'রয়্যাল ফরেস্ট কটন পাঞ্জাবি',
      name_en: 'Royal Forest Cotton Panjabi',
      short_desc_bn: 'মসৃণ মিশরীয় ঘরানার কটন, সূক্ষ্ম ব্যান্ড কলার ও ক্লিন ফিনিশিং।',
      short_desc_en: 'Fine long-staple cotton with minimalist band collar and crisp placket.',
      details_bn: 'নরম ও আরামদায়ক শ্বাসপ্রশ্বাসযোগ্য সুতি কাপড়ে প্রস্তুত রেডিমেড পাঞ্জাবি। লুকানো স্টিচ ও মজবুত বোতাম ব্যবহার করা হয়েছে।',
      details_en: 'Crafted from breathable long-staple cotton featuring concealed French seams, reinforced side slits, and mother-of-pearl finish buttons.',
      fabric_summary_bn: '১০০% প্রিমিয়াম কটন • ১৩৫ GSM',
      fabric_summary_en: '100% Premium Cotton • 135 GSM',
      care_bn: 'হালকা ডিটারজেন্টে ঠান্ডা পানিতে ধোয়া ও ছায়ায় শুকানো ভালো।',
      care_en: 'Cold gentle wash, line dry in shade, medium steam iron.',
      fit_bn: 'রেগুলার টেইলার্ড ফিট',
      fit_en: 'Regular Tailored Fit',
      base_price_bdt: 2850,
      badge_bn: 'বেস্টসেলার',
      badge_en: 'Bestseller',
      featured: true,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMP-02',
      slug: 'emerald-jamdani-festive-panjabi',
      category_id: 'RMC-PANJABI',
      category_slug: 'panjabi',
      name_bn: 'এমেরাল্ড জামদানি উৎসব পাঞ্জাবি',
      name_en: 'Emerald Jamdani Festive Panjabi',
      short_desc_bn: 'নারায়ণগঞ্জের ঐতিহ্যবাহী জামদানি টেক্সচারের প্রিমিয়াম উৎসব কালেকশন।',
      short_desc_en: 'Heritage Jamdani-weave festive Panjabi inspired by Narayanganj craft.',
      details_bn: 'ঈদ, বিয়ে ও পারিবারিক অনুষ্ঠানের জন্য হালকা ও আভিজাত্যপূর্ণ ডিজাইন। আরামদায়ক কটন লাইনিংযুক্ত।',
      details_en: 'Designed for Eid and celebratory gatherings with sheer geometric weave detailing and soft cotton lining.',
      fabric_summary_bn: 'জামদানি ব্লেন্ড কটন • ৯৫ GSM',
      fabric_summary_en: 'Jamdani Blend Cotton • 95 GSM',
      care_bn: 'ড্রাই ক্লিন সুপারিশকৃত।',
      care_en: 'Dry clean recommended.',
      fit_bn: 'স্লিম কমফোর্ট ফিট',
      fit_en: 'Slim Comfort Fit',
      base_price_bdt: 4650,
      badge_bn: 'উৎসব সংগ্রহ',
      badge_en: 'Festive',
      featured: true,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMP-03',
      slug: 'signature-charcoal-arabic-jubba',
      category_id: 'RMC-JUBBA',
      category_slug: 'jubba',
      name_bn: 'সিগনেচার চারকোল আরবিক জুব্বা',
      name_en: 'Signature Charcoal Arabic Jubba',
      short_desc_bn: 'ম্যাট ফিনিশ, গোপন প্ল্যাকেট ও নামাজ-উপযোগী ঢিলেঢালা ফিট।',
      short_desc_en: 'Matte drape Arabic Jubba with concealed placket and easy movement.',
      details_bn: 'দীর্ঘসময় পরিধানের উপযোগী রিঙ্কেল-রেজিস্ট্যান্ট জুব্বা। সাইড পকেট ও পরিপাটি স্লিভ কাফসহ।',
      details_en: 'Cut for dignified drape and all-day comfort with deep side pockets, structured collar, and clean cuffed sleeves.',
      fabric_summary_bn: 'পলিয়েস্টার-ভিসকোস ব্লেন্ড • ১৮০ GSM',
      fabric_summary_en: 'Matte Viscose Blend • 180 GSM',
      care_bn: 'মৃদু ধোয়া ও কম তাপে আয়রন।',
      care_en: 'Gentle wash, low steam press.',
      fit_bn: 'ক্লাসিক রিল্যাক্সড ফিট',
      fit_en: 'Classic Relaxed Fit',
      base_price_bdt: 3400,
      badge_bn: 'জনপ্রিয়',
      badge_en: 'Popular',
      featured: true,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMP-04',
      slug: 'warm-ivory-linen-jubba',
      category_id: 'RMC-JUBBA',
      category_slug: 'jubba',
      name_bn: 'ওয়ার্ম আইভরি লিনেন জুব্বা',
      name_en: 'Warm Ivory Linen Jubba',
      short_desc_bn: 'গরমের দিনে আরামের জন্য প্রাকৃতিক লিনেন-কটন জুব্বা।',
      short_desc_en: 'Breathable linen-cotton Jubba tailored for warm-weather grace.',
      details_bn: 'ন্যাচারাল আইভরি ও ফরেস্ট টোনে তৈরি, হালকা ওজনের কিন্তু মার্জিত ফ্লো যুক্ত।',
      details_en: 'Lightweight natural linen weave offering crisp collar recovery and airy summer wearability.',
      fabric_summary_bn: 'লিনেন-কটন ব্লেন্ড • ১৫০ GSM',
      fabric_summary_en: 'Linen-Cotton Blend • 150 GSM',
      care_bn: 'ঠান্ডা পানিতে ধোয়া ও স্টিম আয়রন।',
      care_en: 'Cold wash and steam iron.',
      fit_bn: 'কমফোর্ট ফিট',
      fit_en: 'Comfort Fit',
      base_price_bdt: 3950,
      featured: false,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMP-05',
      slug: 'imperial-brocade-nehru-koti',
      category_id: 'RMC-KOTI',
      category_slug: 'koti',
      name_bn: 'ইম্পেরিয়াল ব্রোকেড নেহরু কোটি',
      name_en: 'Imperial Brocade Nehru Koti',
      short_desc_bn: 'অ্যান্টিক ব্রোকেড টেক্সচার ও মেটালিক বোতামসহ রাজকীয় কোটি।',
      short_desc_en: 'Textured brocade Nehru Koti finished with antique-brass buttons.',
      details_bn: 'সাদা, আইভরি বা ফরেস্ট পাঞ্জাবির সাথে পরলে তাৎক্ষণিক উৎসব লুক দেয়। ভেতরে সিল্ক-টাচ লাইনিং।',
      details_en: 'Structured mandarin neckline with welt chest pocket, satin-touch inner lining, and tailored tapered hem.',
      fabric_summary_bn: 'জ্যাকার্ড ব্রোকেড • ২৪০ GSM',
      fabric_summary_en: 'Jacquard Brocade • 240 GSM',
      care_bn: 'কেবল ড্রাই ক্লিন।',
      care_en: 'Dry clean only.',
      fit_bn: 'টেইলার্ড ফিট',
      fit_en: 'Tailored Fit',
      base_price_bdt: 3600,
      badge_bn: 'প্রিমিয়াম',
      badge_en: 'Premium',
      featured: true,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMP-06',
      slug: 'midnight-velvet-bandi-koti',
      category_id: 'RMC-KOTI',
      category_slug: 'koti',
      name_bn: 'মিডনাইট ভেলভেট বান্দি কোটি',
      name_en: 'Midnight Velvet Bandi Koti',
      short_desc_bn: 'সন্ধ্যার দাওয়াতের জন্য সফট ভেলভেট ও শার্প ফিনিশ।',
      short_desc_en: 'Plush velvet Bandi Koti crafted for evening receptions.',
      details_bn: 'গভীর রঙের ভেলভেটে সূক্ষ্ম পাইপিং ও ভারসাম্যপূর্ণ শোল্ডার।',
      details_en: 'Rich velvet nap paired with tonal piping, double-welt pockets, and breathable lining.',
      fabric_summary_bn: 'কটন-ভেলভেট • ২৯০ GSM',
      fabric_summary_en: 'Cotton Velvet • 290 GSM',
      care_bn: 'কেবল ড্রাই ক্লিন ও ব্রাশ সংরক্ষণ।',
      care_en: 'Dry clean only; store on padded hanger.',
      fit_bn: 'স্লিম টেইলার্ড ফিট',
      fit_en: 'Slim Tailored Fit',
      base_price_bdt: 4200,
      featured: false,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMP-07',
      slug: 'bespoke-white-giza-formal-shirt',
      category_id: 'RMC-SHIRT',
      category_slug: 'shirt',
      name_bn: 'বেসপোক হোয়াইট গিজা ফরমাল শার্ট',
      name_en: 'Bespoke White Giza Formal Shirt',
      short_desc_bn: 'মসৃণ লাস্টার ও স্প্রেড কলারসহ অফিস-উপযোগী প্রিমিয়াম শার্ট।',
      short_desc_en: 'Extra-long staple shirting with crisp spread collar and natural luster.',
      details_bn: 'একক-নিডল স্টিচিং এবং শক্তিশালী ফিউজিং কলার দীর্ঘদিন ধরে আকার অটুট রাখে।',
      details_en: 'Single-needle tailored construction with fused semi-spread collar and mitered cuffs.',
      fabric_summary_bn: '১০০% গিজা স্টাইল কটন • ১২০ GSM',
      fabric_summary_en: '100% Long-Staple Cotton • 120 GSM',
      care_bn: 'মৃদু ওয়াশ ও মাঝারি তাপে ইস্ত্রি।',
      care_en: 'Gentle wash, medium iron.',
      fit_bn: 'স্লিম ও রেগুলার ব্যালান্সড ফিট',
      fit_en: 'Tailored Fit',
      base_price_bdt: 2450,
      badge_bn: 'নতুন',
      badge_en: 'New',
      featured: true,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMP-08',
      slug: 'navy-oxford-executive-shirt',
      category_id: 'RMC-SHIRT',
      category_slug: 'shirt',
      name_bn: 'নেভি অক্সফোর্ড এক্সিকিউটিভ শার্ট',
      name_en: 'Navy Oxford Executive Shirt',
      short_desc_bn: 'অক্সফোর্ড উইভ টেক্সচার ও স্মার্ট ক্যাজুয়াল থেকে ফরমাল লুক।',
      short_desc_en: 'Structured Oxford weave balancing executive polish and daily comfort.',
      details_bn: 'ব্লেজারের নিচে বা এককভাবে পরার জন্য উপযুক্ত নরম ও টেকসই অক্সফোর্ড কাপড়।',
      details_en: 'Durable basketweave Oxford cloth that holds crisp lines under blazers or solo.',
      fabric_summary_bn: '১০০% অক্সফোর্ড কটন • ১৪৫ GSM',
      fabric_summary_en: '100% Oxford Cotton • 145 GSM',
      care_bn: 'স্বাভাবিক মেশিন ওয়াশ।',
      care_en: 'Cold machine wash.',
      fit_bn: 'রেগুলার ফিট',
      fit_en: 'Regular Fit',
      base_price_bdt: 2250,
      featured: false,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMP-09',
      slug: 'tailored-charcoal-wool-blend-pant',
      category_id: 'RMC-PANT',
      category_slug: 'pant',
      name_bn: 'টেইলার্ড চারকোল ফরমাল প্যান্ট',
      name_en: 'Tailored Charcoal Formal Pant',
      short_desc_bn: 'পরিপাটি ক্রিজ, ব্যালান্সড ট্যাপার ও রিঙ্কেল-রেজিস্ট্যান্ট স্যুটিং।',
      short_desc_en: 'Clean-front tailored trousers with sharp crease retention.',
      details_bn: 'অফিস, মিটিং ও ফরমাল ইভেন্টে স্যুট বা শার্টের সাথে দারুণ মানানসই।',
      details_en: 'Flat-front construction featuring side adjusters, reinforced waistband, and smooth half-lining.',
      fabric_summary_bn: 'উল-ব্লেন্ড স্যুটিং • ২৫৫ GSM',
      fabric_summary_en: 'Wool-Blend Suiting • 255 GSM',
      care_bn: 'ড্রাই ক্লিন বা মৃদু স্টিম প্রেস।',
      care_en: 'Dry clean recommended.',
      fit_bn: 'টেইলার্ড ট্যাপার্ড ফিট',
      fit_en: 'Tailored Tapered Fit',
      base_price_bdt: 2600,
      featured: false,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMP-10',
      slug: 'ivory-linen-dress-trouser',
      category_id: 'RMC-PANT',
      category_slug: 'pant',
      name_bn: 'আইভরি লিনেন ড্রেস ট্রাউজার',
      name_en: 'Ivory Linen Dress Trouser',
      short_desc_bn: 'হালকা ও আরামদায়ক গরমের ফরমাল ট্রাউজার।',
      short_desc_en: 'Airy linen-blend dress trouser ideal for day weddings and summer office wear.',
      details_bn: 'প্লাস-কমফোর্ট ওয়েস্ট ও সফট কটন পকেটিং।',
      details_en: 'Tailored mid-rise drape with breathable cotton pocketing and crisp cuffed finish.',
      fabric_summary_bn: 'লিনেন-কটন স্যুটিং • ২১০ GSM',
      fabric_summary_en: 'Linen-Cotton Suiting • 210 GSM',
      care_bn: 'মৃদু ঠান্ডা ওয়াশ।',
      care_en: 'Gentle cold wash.',
      fit_bn: 'ক্লাসিক স্ট্রেট ফিট',
      fit_en: 'Classic Straight Fit',
      base_price_bdt: 2350,
      featured: false,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMP-11',
      slug: 'savile-navy-two-piece-suit',
      category_id: 'RMC-SUIT',
      category_slug: 'suit',
      name_bn: 'স্যাভিল নেভি টু-পিস স্যুট',
      name_en: 'Savile Navy Two-Piece Suit',
      short_desc_bn: 'হালকা ক্যানভাস শোল্ডার ও নচ ল্যাপেলসহ পরিপূর্ণ ফরমাল স্যুট।',
      short_desc_en: 'Structured two-piece suit with natural shoulder roll and fluid drape.',
      details_bn: 'ব্লেজার ও ম্যাচিং ট্রাউজারসহ পূর্ণ সেট। ইভেন্ট ও কর্পোরেট প্রেজেন্টেশনের জন্য আদর্শ।',
      details_en: 'Includes notch-lapel jacket and matching flat-front trouser with breathable cupro-feel lining.',
      fabric_summary_bn: 'সুপার ১২০s স্টাইল উল ব্লেন্ড • ২৬৫ GSM',
      fabric_summary_en: 'Super 120s Style Wool Blend • 265 GSM',
      care_bn: 'কেবল ড্রাই ক্লিন।',
      care_en: 'Dry clean only.',
      fit_bn: 'স্লিম এক্সিকিউটিভ ফিট',
      fit_en: 'Slim Executive Fit',
      base_price_bdt: 13800,
      badge_bn: 'সিগনেচার',
      badge_en: 'Signature',
      featured: true,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMP-12',
      slug: 'charcoal-evening-blazer-suit',
      category_id: 'RMC-SUIT',
      category_slug: 'suit',
      name_bn: 'চারকোল ইভনিং ব্লেজার স্যুট',
      name_en: 'Charcoal Evening Blazer Suit',
      short_desc_bn: 'গভীর চারকোল টোনে ধারালো ইভনিং সিলুয়েট।',
      short_desc_en: 'Sharp charcoal evening suit tailored for formal dinners and galas.',
      details_bn: 'ডাবল ভেন্ট ব্যাক, চার-বোতাম সার্জন কাফ ডিটেইলিং ও ভেতরে তিনটি গোপন পকেট।',
      details_en: 'Double-vent jacket with clean chest welt pocket and interior document pockets.',
      fabric_summary_bn: 'উরস্টেড উল-ব্লেন্ড • ২৭০ GSM',
      fabric_summary_en: 'Worsted Wool Blend • 270 GSM',
      care_bn: 'কেবল ড্রাই ক্লিন।',
      care_en: 'Dry clean only.',
      fit_bn: 'মডার্ন টেইলার্ড ফিট',
      fit_en: 'Modern Tailored Fit',
      base_price_bdt: 14500,
      featured: false,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMP-13',
      slug: 'royal-sherwani-brocade-edition',
      category_id: 'RMC-SHERWANI',
      category_slug: 'sherwani',
      name_bn: 'রয়্যাল ব্রোকেড শেরওয়ানি',
      name_en: 'Royal Brocade Sherwani',
      short_desc_bn: 'বিয়ের অনুষ্ঠানের জন্য ঐতিহ্যবাহী ব্রোকেড ও রাজকীয় শোল্ডার কাট।',
      short_desc_en: 'Ceremonial brocade Sherwani tailored with regal posture and fine trim.',
      details_bn: 'কাস্টম বোতাম, নরম সাটিন লাইনিং ও পরিপাটি কলারে তৈরি পূর্ণ বিয়ের শেরওয়ানি।',
      details_en: 'Constructed with sculpted mandarin collar, heirloom woven motifs, and satin inner lining.',
      fabric_summary_bn: 'সিল্ক-ব্রোকেড • ৩১০ GSM',
      fabric_summary_en: 'Silk Brocade • 310 GSM',
      care_bn: 'কেবল ড্রাই ক্লিন ও গার্মেন্ট ব্যাগে সংরক্ষণ।',
      care_en: 'Dry clean only; store in breathable garment bag.',
      fit_bn: 'সেরিমোনিয়াল টেইলার্ড ফিট',
      fit_en: 'Ceremonial Tailored Fit',
      base_price_bdt: 18500,
      badge_bn: 'বিয়ের সংগ্রহ',
      badge_en: 'Wedding',
      featured: true,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'RMP-14',
      slug: 'ivory-heritage-groom-sherwani',
      category_id: 'RMC-SHERWANI',
      category_slug: 'sherwani',
      name_bn: 'আইভরি হেরিটেজ গ্রুম শেরওয়ানি',
      name_en: 'Ivory Heritage Groom Sherwani',
      short_desc_bn: 'ওয়ার্ম আইভরি ও শ্যাম্পেইন গোল্ড পাইপিংয়ের ক্লিন রয়্যাল লুক।',
      short_desc_en: 'Warm ivory groom Sherwani accented with champagne gold piping.',
      details_bn: 'দিনের বা রাতের যেকোনো বিয়ের অনুষ্ঠানে মার্জিত উপস্থিতির জন্য প্রস্তুত।',
      details_en: 'Understated ivory jacquard with champagne gold trim and tailored side drape.',
      fabric_summary_bn: 'র-সিল্ক ও জ্যাকার্ড • ২৮৫ GSM',
      fabric_summary_en: 'Raw Silk Jacquard • 285 GSM',
      care_bn: 'কেবল ড্রাই ক্লিন।',
      care_en: 'Dry clean only.',
      fit_bn: 'সেরিমোনিয়াল ফিট',
      fit_en: 'Ceremonial Fit',
      base_price_bdt: 19900,
      featured: false,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
  ];
}

const PRODUCT_COLOR_MEDIA: Record<string, Array<{ color_id: string; url: string; price_delta?: number }>> = {
  'RMP-01': [
    { color_id: 'CLR-FOREST', url: '/assets/tailoring/panjabi-forest-cotton.jpg' },
    { color_id: 'CLR-IVORY', url: '/assets/tailoring/pajama-ivory-linen.jpg', price_delta: 100 },
    { color_id: 'CLR-CHARCOAL', url: '/assets/tailoring/jubba-charcoal-tailored.jpg' },
  ],
  'RMP-02': [
    { color_id: 'CLR-FOREST', url: '/assets/fabrics/25-editorial-jamdani-emerald.jpg' },
    { color_id: 'CLR-GOLD', url: '/assets/fabrics/27-editorial-linen-silk.jpg', price_delta: 250 },
  ],
  'RMP-03': [
    { color_id: 'CLR-CHARCOAL', url: '/assets/tailoring/jubba-charcoal-tailored.jpg' },
    { color_id: 'CLR-NAVY', url: '/assets/tailoring/suit-navy-blazer.jpg', price_delta: 150 },
  ],
  'RMP-04': [
    { color_id: 'CLR-IVORY', url: '/assets/tailoring/pajama-ivory-linen.jpg' },
    { color_id: 'CLR-WHITE', url: '/assets/tailoring/shirt-white-bespoke.jpg' },
  ],
  'RMP-05': [
    { color_id: 'CLR-MAROON', url: '/assets/fabrics/26-editorial-velvet-brocade.jpg' },
    { color_id: 'CLR-GOLD', url: '/assets/fabrics/27-editorial-linen-silk.jpg', price_delta: 200 },
    { color_id: 'CLR-FOREST', url: '/assets/fabrics/25-editorial-jamdani-emerald.jpg' },
  ],
  'RMP-06': [
    { color_id: 'CLR-NAVY', url: '/assets/fabrics/28-editorial-suiting-denim.jpg' },
    { color_id: 'CLR-MAROON', url: '/assets/fabrics/26-editorial-velvet-brocade.jpg' },
  ],
  'RMP-07': [
    { color_id: 'CLR-WHITE', url: '/assets/tailoring/shirt-white-bespoke.jpg' },
    { color_id: 'CLR-IVORY', url: '/assets/tailoring/pajama-ivory-linen.jpg' },
    { color_id: 'CLR-NAVY', url: '/assets/fabrics/28-editorial-suiting-denim.jpg', price_delta: 100 },
  ],
  'RMP-08': [
    { color_id: 'CLR-NAVY', url: '/assets/fabrics/28-editorial-suiting-denim.jpg' },
    { color_id: 'CLR-WHITE', url: '/assets/tailoring/shirt-white-bespoke.jpg' },
  ],
  'RMP-09': [
    { color_id: 'CLR-CHARCOAL', url: '/assets/tailoring/garment-formal-trouser.svg' },
    { color_id: 'CLR-NAVY', url: '/assets/fabrics/28-editorial-suiting-denim.jpg' },
    { color_id: 'CLR-SLATE', url: '/assets/tailoring/workshop-cutting-table.jpg' },
  ],
  'RMP-10': [
    { color_id: 'CLR-IVORY', url: '/assets/tailoring/pajama-ivory-linen.jpg' },
    { color_id: 'CLR-SLATE', url: '/assets/tailoring/garment-formal-trouser.svg' },
  ],
  'RMP-11': [
    { color_id: 'CLR-NAVY', url: '/assets/tailoring/suit-navy-blazer.jpg' },
    { color_id: 'CLR-CHARCOAL', url: '/assets/fabrics/28-editorial-suiting-denim.jpg', price_delta: 400 },
  ],
  'RMP-12': [
    { color_id: 'CLR-CHARCOAL', url: '/assets/tailoring/suit-navy-blazer.jpg' },
    { color_id: 'CLR-SLATE', url: '/assets/fabrics/28-editorial-suiting-denim.jpg' },
  ],
  'RMP-13': [
    { color_id: 'CLR-MAROON', url: '/assets/fabrics/26-editorial-velvet-brocade.jpg' },
    { color_id: 'CLR-GOLD', url: '/assets/fabrics/27-editorial-linen-silk.jpg', price_delta: 600 },
  ],
  'RMP-14': [
    { color_id: 'CLR-IVORY', url: '/assets/fabrics/27-editorial-linen-silk.jpg' },
    { color_id: 'CLR-FOREST', url: '/assets/fabrics/25-editorial-jamdani-emerald.jpg', price_delta: 500 },
  ],
};

export function buildRmImagesSeed(): RmImage[] {
  const products = buildRmProductsSeed();
  const images: RmImage[] = [];
  let seq = 1;
  for (const p of products) {
    const mediaList = PRODUCT_COLOR_MEDIA[p.id] ?? [];
    for (const m of mediaList) {
      images.push({
        id: `RMIMG-${String(seq++).padStart(3, '0')}`,
        product_id: p.id,
        color_id: m.color_id,
        url: m.url,
        alt_bn: `${p.name_bn}`,
        alt_en: `${p.name_en}`,
        sort_order: seq,
      });
    }
    // Add workshop detail photo as shared secondary gallery angle
    images.push({
      id: `RMIMG-${String(seq++).padStart(3, '0')}`,
      product_id: p.id,
      color_id: null,
      url: '/assets/tailoring/workshop-cutting-table.jpg',
      alt_bn: `${p.name_bn} — টেইলারিং ফিনিশিং`,
      alt_en: `${p.name_en} — Tailoring finish detail`,
      sort_order: seq,
    });
  }
  return images;
}

export function buildRmVariantsSeed(): RmVariant[] {
  const products = buildRmProductsSeed();
  const sizes = buildRmSizesSeed();
  const variants: RmVariant[] = [];
  let pIndex = 0;

  for (const p of products) {
    pIndex += 1;
    const mediaList = PRODUCT_COLOR_MEDIA[p.id] ?? [];
    let cIndex = 0;
    for (const m of mediaList) {
      cIndex += 1;
      const colorCode = m.color_id.replace('CLR-', '').slice(0, 3);
      for (let sIndex = 0; sIndex < sizes.length; sIndex += 1) {
        const s = sizes[sIndex];
        // Realistic inventory mix including a few intentional out-of-stock combos to demonstrate disabled variants
        const hash = (pIndex * 7 + cIndex * 11 + sIndex * 5) % 13;
        const stock_qty =
          hash === 0
            ? 0
            : hash === 1
              ? 2
              : hash === 2
                ? 4
                : 6 + (hash % 9);
        const sizeSurcharge = s.code === 'XXL' ? 150 : s.code === 'XXXL' ? 250 : 0;
        variants.push({
          id: `RMV-${p.id.slice(4)}-${colorCode}-${s.code}`,
          product_id: p.id,
          color_id: m.color_id,
          size_id: s.id,
          sku: `BT-${p.category_slug.slice(0, 3).toUpperCase()}-${p.id.slice(4)}-${colorCode}-${s.code}`,
          price_bdt: p.base_price_bdt + (m.price_delta ?? 0) + sizeSurcharge,
          stock_qty,
          low_stock_threshold: 3,
          is_active: true,
          _version: 1,
        });
      }
    }
  }
  return variants;
}

/* =====================================================================
 * B. CUSTOM TAILORING SEEDS
 * ===================================================================== */

export function buildCtCountriesSeed(): CtFabricCountry[] {
  return [
    {
      id: 'CTR-BD',
      code: 'BD',
      name_bn: 'বাংলাদেশ',
      name_en: 'Bangladesh',
      origin_region_bn: 'নারায়ণগঞ্জ ও ঢাকা তাঁত ঐতিহ্য',
      origin_region_en: 'Narayanganj & Dhaka Weaving Heritage',
      summary_bn: 'হালকা জামদানি মসলিন, খাদি ও শ্বাসপ্রশ্বাসযোগ্য সুতি কাপড়।',
      summary_en: 'Featherlight Jamdani muslin, textured khadi, and breathable cottons.',
      specialty_bn: 'জামদানি • খাদি • সুতি',
      specialty_en: 'Jamdani • Khadi • Cotton',
      hero_image: '/assets/fabrics/25-editorial-jamdani-emerald.jpg',
      sort_order: 1,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'CTR-EG',
      code: 'EG',
      name_bn: 'মিশর',
      name_en: 'Egypt',
      origin_region_bn: 'নীল নদ অববাহিকা (গিজা ঘরানা)',
      origin_region_en: 'Nile Valley (Giza-Style ELS)',
      summary_bn: 'অতিরিক্ত দীর্ঘ আঁশের মসৃণ, উজ্জ্বল ও আরামদায়ক শার্টিং ও পাঞ্জাবি কটন।',
      summary_en: 'Extra-long-staple cotton renowned for silky luster and crisp tailoring.',
      specialty_bn: 'গিজা কটন • পপলিন • অক্সফোর্ড',
      specialty_en: 'Giza Cotton • Poplin • Oxford',
      hero_image: '/assets/tailoring/shirt-white-bespoke.jpg',
      sort_order: 2,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'CTR-IT',
      code: 'IT',
      name_bn: 'ইতালি',
      name_en: 'Italy',
      origin_region_bn: 'বিয়েলা ঘরানার স্যুটিং স্টাইল',
      origin_region_en: 'Biella-Style Suiting Tradition',
      summary_bn: 'সফট ড্রেপ, রিকভারি ও রিঙ্কেল-রেজিস্ট্যান্ট ফরমাল স্যুটিং উল।',
      summary_en: 'Fluid drape, refined sheen, and resilient Super 120s-class wool suiting.',
      specialty_bn: 'সুপার ১২০s উল • ট্রপিক্যাল স্যুটিং',
      specialty_en: 'Super 120s Wool • Tropical Suiting',
      hero_image: '/assets/tailoring/suit-navy-blazer.jpg',
      sort_order: 3,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'CTR-JP',
      code: 'JP',
      name_bn: 'জাপান',
      name_en: 'Japan',
      origin_region_bn: 'ওকায়ামা ও শাটল-লুম অনুপ্রাণিত',
      origin_region_en: 'Okayama & Shuttle-Loom Inspired',
      summary_bn: 'উচ্চ ঘনত্বের বুনন, দীর্ঘস্থায়ী রঙ ও প্রিমিয়াম স্ট্রাকচার্ড ফিনিশ।',
      summary_en: 'Tight shuttle-loom character, structured twill, and rich lasting dyes.',
      specialty_bn: 'টুইল • সেলভেজ • ডেনিম',
      specialty_en: 'Twill • Selvedge • Structured Cotton',
      hero_image: '/assets/fabrics/28-editorial-suiting-denim.jpg',
      sort_order: 4,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'CTR-IN',
      code: 'IN',
      name_bn: 'ভারত',
      name_en: 'India',
      origin_region_bn: 'বারাণসী ও উৎসবমুখী সিল্ক ঐতিহ্য',
      origin_region_en: 'Ceremonial Silk & Brocade Heritage',
      summary_bn: 'শেরওয়ানি ও কোটির জন্য র-সিল্ক, ভেলভেট ও জ্যাকার্ড ব্রোকেড।',
      summary_en: 'Raw silk, plush velvet, and brocade jacquards tailored for celebrations.',
      specialty_bn: 'র-সিল্ক • ব্রোকেড • ভেলভেট',
      specialty_en: 'Raw Silk • Brocade • Velvet',
      hero_image: '/assets/fabrics/26-editorial-velvet-brocade.jpg',
      sort_order: 5,
      is_active: true,
      is_demo_seed: true,
      _version: 1,
    },
  ];
}

export function buildCtFabricsSeed(): CtFabric[] {
  return [
    {
      id: 'CTF-BD-JAMDANI',
      country_id: 'CTR-BD',
      code: 'BD-JMD-01',
      name_bn: 'নারায়ণগঞ্জ হেরিটেজ জামদানি কটন',
      name_en: 'Narayanganj Heritage Jamdani Cotton',
      composition_bn: '১০০% ফাইন কটন',
      composition_en: '100% Fine Combed Cotton',
      weave_bn: 'ডিসকন্টিনিউয়াস ওয়েফট জামদানি বুনন',
      weave_en: 'Open Plain Weave with Woven Motifs',
      description_bn: 'হালকা ও বাতাস চলাচল উপযোগী ঐতিহ্যবাহী বুনন — ঈদ ও গ্রীষ্মকালীন পাঞ্জাবির জন্য অনন্য।',
      description_en: 'Airy heritage weave inspired by Narayanganj pit-loom Jamdani, typically 44–46" narrow loom width.',
      gsm: 90,
      width_in: 45,
      unit: 'yard',
      price_per_unit_bdt: 1350,
      image_url: '/assets/fabrics/25-editorial-jamdani-emerald.jpg',
      texture_note_bn: 'সূক্ষ্ম জ্যামিতিক মোটিফ ও কোমল শ্বাসপ্রশ্বাসযোগ্য টেক্সচার',
      texture_note_en: 'Delicate woven motifs with ultra-breathable open texture',
      stock_yards: 42,
      is_active: true,
      source_note: 'General textile specification reference (UNESCO Jamdani heritage); local asset photography.',
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'CTF-BD-KHADI',
      country_id: 'CTR-BD',
      code: 'BD-KHD-02',
      name_bn: 'প্রিমিয়াম স্লাব খাদি লিনেন ব্লেন্ড',
      name_en: 'Premium Slub Khadi Linen Blend',
      composition_bn: '৬৫% কটন, ৩৫% লিনেন',
      composition_en: '65% Cotton, 35% Linen',
      weave_bn: 'হ্যান্ডলুম স্লাব উইভ',
      weave_en: 'Textured Slub Plain Weave',
      description_bn: 'স্বাভাবিক স্লাব টেক্সচার ও দারুণ তাপ-শোষণ ক্ষমতা, প্রতিদিনের পাঞ্জাবি ও জুব্বার জন্য উপযোগী।',
      description_en: 'Organic slub texture offering crisp airflow for everyday Panjabis and warm-weather Jubbas.',
      gsm: 145,
      width_in: 46,
      unit: 'yard',
      price_per_unit_bdt: 820,
      image_url: '/assets/fabrics/27-editorial-linen-silk.jpg',
      texture_note_bn: 'হালকা দানাদার ন্যাচারাল স্লাব অনুভূতি',
      texture_note_en: 'Tactile natural slub yarn character',
      stock_yards: 65,
      is_active: true,
      source_note: 'General textile specification; local asset photography.',
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'CTF-EG-GIZA',
      country_id: 'CTR-EG',
      code: 'EG-GIZ-01',
      name_bn: 'গিজা ঘরানা পপলিন কটন (১২০ GSM)',
      name_en: 'Giza-Style Poplin Cotton (120 GSM)',
      composition_bn: '১০০% এক্সট্রা-লং-স্ট্যাপল কটন',
      composition_en: '100% Extra-Long-Staple Cotton',
      weave_bn: 'টাইট পপলিন উইভ',
      weave_en: 'Fine Crisp Poplin Weave',
      description_bn: 'সিল্কের মতো মসৃণ স্পর্শ, উচ্চ টেকসই ও সহজ আয়রন-রিকভারি — ফরমাল শার্ট ও পাঞ্জাবির সেরা পছন্দ।',
      description_en: 'Silky hand-feel with natural sheen and pilling resistance in standard 58" wide shirting width.',
      gsm: 120,
      width_in: 58,
      unit: 'yard',
      price_per_unit_bdt: 1180,
      image_url: '/assets/tailoring/shirt-white-bespoke.jpg',
      texture_note_bn: 'অত্যন্ত মসৃণ সারফেস ও প্রাকৃতিক লাস্টার',
      texture_note_en: 'Smooth compact yarns with subtle natural sheen',
      stock_yards: 78,
      is_active: true,
      source_note: 'General Egyptian ELS cotton specs (57–58" width, 100–150 GSM); demo inventory.',
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'CTF-EG-OXFORD',
      country_id: 'CTR-EG',
      code: 'EG-OXF-02',
      name_bn: 'নীল রয়্যাল অক্সফোর্ড কটন',
      name_en: 'Nile Royal Oxford Cotton',
      composition_bn: '১০০% কম্বড কটন',
      composition_en: '100% Combed Cotton',
      weave_bn: 'ডাবল-থ্রেড বাস্কেট উইভ',
      weave_en: 'Basketweave Oxford',
      description_bn: 'সামান্য ভারী ও স্ট্রাকচার্ড, অফিস শার্ট ও মার্জিত জুব্বার জন্য চমৎকার।',
      description_en: 'Refined basketweave offering structure and breathability for executive shirts and daily wear.',
      gsm: 145,
      width_in: 58,
      unit: 'yard',
      price_per_unit_bdt: 1050,
      image_url: '/assets/tailoring/fabric-oxford-navy.svg',
      texture_note_bn: 'সূক্ষ্ম ক্রস-হ্যাচ অক্সফোর্ড দানা',
      texture_note_en: 'Subtle crisp cross-hatch Oxford grain',
      stock_yards: 54,
      is_active: true,
      source_note: 'General textile specification; demo inventory.',
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'CTF-IT-WOOL120',
      country_id: 'CTR-IT',
      code: 'IT-W120-01',
      name_bn: 'ইতালিয়ান স্টাইল সুপার ১২০s উল',
      name_en: 'Italian-Style Super 120s Wool',
      composition_bn: '৯২% মেরিনো উল, ৮% সিল্ক-ভিসকোস',
      composition_en: '92% Fine Merino Wool, 8% Natural Blend',
      weave_bn: 'উরস্টেড টুইল স্যুটিং',
      weave_en: 'Worsted Twill Suiting',
      description_bn: 'সারাবছর পরার উপযোগী স্যুটিং ওয়েট (২৬৫ GSM), দুর্দান্ত ড্রেপ ও রিঙ্কেল-রিকভারি।',
      description_en: 'Balanced year-round suiting drape with resilient crease recovery in 60" wide tailoring bolts.',
      gsm: 265,
      width_in: 60,
      unit: 'yard',
      price_per_unit_bdt: 2950,
      image_url: '/assets/tailoring/suit-navy-blazer.jpg',
      texture_note_bn: 'মসৃণ ডায়াগোনাল টুইল ও ম্যাট-সিল্ক ফিনিশ',
      texture_note_en: 'Fine diagonal twill with matte-refined sheen',
      stock_yards: 36,
      is_active: true,
      source_note: 'General IWTO Super 120s wool reference (59–60" width, 250–280 GSM); demo inventory.',
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'CTF-IT-TROPICAL',
      country_id: 'CTR-IT',
      code: 'IT-TRP-02',
      name_bn: 'ট্রপিক্যাল স্যুটিং ব্লেন্ড (২৩৫ GSM)',
      name_en: 'Tropical Suiting Blend (235 GSM)',
      composition_bn: '৭০% উল, ৩০% ব্রেদেবল পলিয়েস্টার',
      composition_en: '70% Wool, 30% Breathable Technical Blend',
      weave_bn: 'হাই-টুইস্ট ওপেন প্লেইন উইভ',
      weave_en: 'High-Twist Open Tropical Weave',
      description_bn: 'বাংলাদেশের আর্দ্র আবহাওয়ার উপযোগী হালকা স্যুটিং ও ফরমাল প্যান্ট কাপড়।',
      description_en: 'High-twist open weave engineered for humid climates, trousers, and summer blazers.',
      gsm: 235,
      width_in: 60,
      unit: 'yard',
      price_per_unit_bdt: 2150,
      image_url: '/assets/fabrics/28-editorial-suiting-denim.jpg',
      texture_note_bn: 'হালকা ও ঠান্ডা স্পর্শ, দ্রুত ভাঁজমুক্ত',
      texture_note_en: 'Cool, dry hand-feel with natural wrinkle resistance',
      stock_yards: 48,
      is_active: true,
      source_note: 'General textile specification; demo inventory.',
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'CTF-JP-TWILL',
      country_id: 'CTR-JP',
      code: 'JP-TWL-01',
      name_bn: 'ওকায়ামা স্ট্রাকচার্ড কটন টুইল',
      name_en: 'Okayama Structured Cotton Twill',
      composition_bn: '১০০% লং-স্ট্যাপল কটন',
      composition_en: '100% High-Density Cotton',
      weave_bn: 'ডায়াগোনাল শাটল-লুম টুইল',
      weave_en: 'Dense Diagonal Twill',
      description_bn: 'মজবুত কাঠামো ও গভীর রঙের কারণে ফরমাল প্যান্ট, কোটি ও স্মার্ট জুব্বার জন্য উপযুক্ত।',
      description_en: 'Crisp high-density twill inspired by Japanese weaving precision for structured trousers and Kotis.',
      gsm: 245,
      width_in: 56,
      unit: 'yard',
      price_per_unit_bdt: 1580,
      image_url: '/assets/fabrics/28-editorial-suiting-denim.jpg',
      texture_note_bn: 'ঘন টুইল লাইন ও টেকসই হ্যান্ড-ফিল',
      texture_note_en: 'Defined diagonal rib with substantial hand-feel',
      stock_yards: 50,
      is_active: true,
      source_note: 'General textile specification; demo inventory.',
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'CTF-JP-FINE',
      country_id: 'CTR-JP',
      code: 'JP-FIN-02',
      name_bn: 'মিনিমাল ম্যাট জুব্বা কটন',
      name_en: 'Minimal Matte Jubba Fabric',
      composition_bn: '৮০% ভিসকোস, ২০% কটন',
      composition_en: '80% Fine Viscose, 20% Cotton',
      weave_bn: 'ম্যাট স্মুথ ড্রেপ উইভ',
      weave_en: 'Matte Fluid Plain Weave',
      description_bn: 'কোমল পতন ও ধুলো-প্রতিরোধী ফিনিশিং, আধুনিক জুব্বা ও পাঞ্জাবির জন্য আদর্শ।',
      description_en: 'Ultra-smooth matte drape delivering refined minimalism for modern Jubbas and Panjabis.',
      gsm: 175,
      width_in: 58,
      unit: 'yard',
      price_per_unit_bdt: 1420,
      image_url: '/assets/tailoring/jubba-charcoal-tailored.jpg',
      texture_note_bn: 'চিকন ম্যাট টেক্সচার ও শান্ত ফ্লো',
      texture_note_en: 'Quiet matte finish with liquid drape',
      stock_yards: 60,
      is_active: true,
      source_note: 'General textile specification; demo inventory.',
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'CTF-IN-BROCADE',
      country_id: 'CTR-IN',
      code: 'IN-BRC-01',
      name_bn: 'রয়্যাল জ্যাকার্ড ব্রোকেড সিল্ক',
      name_en: 'Royal Jacquard Brocade Silk',
      composition_bn: '৬০% সিল্ক, ৪০% ফাইন ভিসকোস-জারি',
      composition_en: '60% Silk, 40% Fine Viscose Jacquard',
      weave_bn: 'অ্যান্টিক জ্যাকার্ড ব্রোকেড',
      weave_en: 'Raised Jacquard Brocade',
      description_bn: 'বিয়ে, বৌ-ভাত ও উৎসবের শেরওয়ানি ও কোটির জন্য উজ্জ্বল ঐতিহ্যবাহী বুনন।',
      description_en: 'Opulent ceremonial brocade engineered to hold sculptural collar and chest lines.',
      gsm: 295,
      width_in: 44,
      unit: 'yard',
      price_per_unit_bdt: 2650,
      image_url: '/assets/fabrics/26-editorial-velvet-brocade.jpg',
      texture_note_bn: 'উঁচু জ্যাকার্ড মোটিফ ও শ্যাম্পেইন গ্লো',
      texture_note_en: 'Raised heirloom motifs with muted gold glow',
      stock_yards: 28,
      is_active: true,
      source_note: 'General textile specification; demo inventory.',
      is_demo_seed: true,
      _version: 1,
    },
    {
      id: 'CTF-IN-RAWSILK',
      country_id: 'CTR-IN',
      code: 'IN-RSK-02',
      name_bn: 'হেরিটেজ র-সিল্ক (২১০ GSM)',
      name_en: 'Heritage Raw Silk (210 GSM)',
      composition_bn: '১০০% র-সিল্ক ব্লেন্ড',
      composition_en: '100% Raw Silk Finish',
      weave_bn: 'ক্রিস্প স্লাব সিল্ক উইভ',
      weave_en: 'Crisp Dupioni-Style Weave',
      description_bn: 'প্রাকৃতিক উজ্জ্বলতা ও মার্জিত ফিট — শেরওয়ানি, কোটি ও উৎসব পাঞ্জাবির উপযোগী।',
      description_en: 'Subtle organic slub and soft ceremonial sheen suited to Sherwanis, Kotis, and festive Panjabis.',
      gsm: 210,
      width_in: 45,
      unit: 'yard',
      price_per_unit_bdt: 1980,
      image_url: '/assets/fabrics/27-editorial-linen-silk.jpg',
      texture_note_bn: 'প্রাকৃতিক র-সিল্ক গ্লো ও ক্রিস্প হোল্ড',
      texture_note_en: 'Authentic raw-silk grain with structured hold',
      stock_yards: 34,
      is_active: true,
      source_note: 'General textile specification; demo inventory.',
      is_demo_seed: true,
      _version: 1,
    },
  ];
}

export function buildCtFabricVariantsSeed(): CtFabricVariant[] {
  return [
    { id: 'CTV-01', fabric_id: 'CTF-BD-JAMDANI', color_name_bn: 'এমেরাল্ড গ্রিন', color_name_en: 'Emerald Green', hex: '#0F4C3A', stock_yards: 22, image_url: '/assets/fabrics/25-editorial-jamdani-emerald.jpg', sku: 'FAB-BD-JMD-EMR', is_active: true, _version: 1 },
    { id: 'CTV-02', fabric_id: 'CTF-BD-JAMDANI', color_name_bn: 'ওয়ার্ম আইভরি', color_name_en: 'Warm Ivory', hex: '#EFE7D8', stock_yards: 20, image_url: '/assets/fabrics/27-editorial-linen-silk.jpg', sku: 'FAB-BD-JMD-IVR', is_active: true, _version: 1 },
    { id: 'CTV-03', fabric_id: 'CTF-BD-KHADI', color_name_bn: 'স্যান্ড বেইজ', color_name_en: 'Sand Beige', hex: '#D8C7AE', stock_yards: 35, image_url: '/assets/fabrics/27-editorial-linen-silk.jpg', sku: 'FAB-BD-KHD-SND', is_active: true, _version: 1 },
    { id: 'CTV-04', fabric_id: 'CTF-BD-KHADI', color_name_bn: 'ফরেস্ট অলিভ', color_name_en: 'Forest Olive', hex: '#354F3B', stock_yards: 30, image_url: '/assets/tailoring/panjabi-forest-cotton.jpg', sku: 'FAB-BD-KHD-OLV', is_active: true, _version: 1 },
    { id: 'CTV-05', fabric_id: 'CTF-EG-GIZA', color_name_bn: 'ক্লাসিক হোয়াইট', color_name_en: 'Classic White', hex: '#F7F5F0', stock_yards: 40, image_url: '/assets/tailoring/shirt-white-bespoke.jpg', sku: 'FAB-EG-GIZ-WHT', is_active: true, _version: 1 },
    { id: 'CTV-06', fabric_id: 'CTF-EG-GIZA', color_name_bn: 'আইভরি পার্ল', color_name_en: 'Ivory Pearl', hex: '#EDE6D6', stock_yards: 38, image_url: '/assets/tailoring/pajama-ivory-linen.jpg', sku: 'FAB-EG-GIZ-IVR', is_active: true, _version: 1 },
    { id: 'CTV-07', fabric_id: 'CTF-EG-OXFORD', color_name_bn: 'রয়্যাল নেভি', color_name_en: 'Royal Navy', hex: '#1B2A4A', stock_yards: 28, image_url: '/assets/tailoring/fabric-oxford-navy.svg', sku: 'FAB-EG-OXF-NVY', is_active: true, _version: 1 },
    { id: 'CTV-08', fabric_id: 'CTF-EG-OXFORD', color_name_bn: 'হোয়াইট অক্সফোর্ড', color_name_en: 'White Oxford', hex: '#F3F4F6', stock_yards: 26, image_url: '/assets/tailoring/shirt-white-bespoke.jpg', sku: 'FAB-EG-OXF-WHT', is_active: true, _version: 1 },
    { id: 'CTV-09', fabric_id: 'CTF-IT-WOOL120', color_name_bn: 'মিডনাইট নেভি', color_name_en: 'Midnight Navy', hex: '#17233B', stock_yards: 18, image_url: '/assets/tailoring/suit-navy-blazer.jpg', sku: 'FAB-IT-W120-NVY', is_active: true, _version: 1 },
    { id: 'CTV-10', fabric_id: 'CTF-IT-WOOL120', color_name_bn: 'চারকোল গ্রে', color_name_en: 'Charcoal Grey', hex: '#2B2F33', stock_yards: 18, image_url: '/assets/fabrics/28-editorial-suiting-denim.jpg', sku: 'FAB-IT-W120-CHR', is_active: true, _version: 1 },
    { id: 'CTV-11', fabric_id: 'CTF-IT-TROPICAL', color_name_bn: 'স্লেট নেভি', color_name_en: 'Slate Navy', hex: '#2F3F54', stock_yards: 26, image_url: '/assets/fabrics/28-editorial-suiting-denim.jpg', sku: 'FAB-IT-TRP-SLT', is_active: true, _version: 1 },
    { id: 'CTV-12', fabric_id: 'CTF-IT-TROPICAL', color_name_bn: 'ডিপ ফরেস্ট', color_name_en: 'Deep Forest', hex: '#0F3D2E', stock_yards: 22, image_url: '/assets/tailoring/panjabi-forest-cotton.jpg', sku: 'FAB-IT-TRP-FRT', is_active: true, _version: 1 },
    { id: 'CTV-13', fabric_id: 'CTF-JP-TWILL', color_name_bn: 'ইন্ডিগো নেভি', color_name_en: 'Indigo Navy', hex: '#1E2D45', stock_yards: 25, image_url: '/assets/fabrics/28-editorial-suiting-denim.jpg', sku: 'FAB-JP-TWL-IND', is_active: true, _version: 1 },
    { id: 'CTV-14', fabric_id: 'CTF-JP-TWILL', color_name_bn: 'চারকোল স্লেট', color_name_en: 'Charcoal Slate', hex: '#383C42', stock_yards: 25, image_url: '/assets/tailoring/garment-formal-trouser.svg', sku: 'FAB-JP-TWL-CHR', is_active: true, _version: 1 },
    { id: 'CTV-15', fabric_id: 'CTF-JP-FINE', color_name_bn: 'চারকোল ব্ল্যাক', color_name_en: 'Charcoal Black', hex: '#1E2226', stock_yards: 32, image_url: '/assets/tailoring/jubba-charcoal-tailored.jpg', sku: 'FAB-JP-FIN-BLK', is_active: true, _version: 1 },
    { id: 'CTV-16', fabric_id: 'CTF-JP-FINE', color_name_bn: 'ডিপ এস্প্রেসো', color_name_en: 'Deep Espresso', hex: '#3A2E28', stock_yards: 28, image_url: '/assets/tailoring/jubba-charcoal-tailored.jpg', sku: 'FAB-JP-FIN-ESP', is_active: true, _version: 1 },
    { id: 'CTV-17', fabric_id: 'CTF-IN-BROCADE', color_name_bn: 'রয়্যাল মেরুন', color_name_en: 'Royal Maroon', hex: '#5E1B24', stock_yards: 14, image_url: '/assets/fabrics/26-editorial-velvet-brocade.jpg', sku: 'FAB-IN-BRC-MRN', is_active: true, _version: 1 },
    { id: 'CTV-18', fabric_id: 'CTF-IN-BROCADE', color_name_bn: 'শ্যাম্পেইন গোল্ড', color_name_en: 'Champagne Gold', hex: '#B8924A', stock_yards: 14, image_url: '/assets/fabrics/27-editorial-linen-silk.jpg', sku: 'FAB-IN-BRC-GLD', is_active: true, _version: 1 },
    { id: 'CTV-19', fabric_id: 'CTF-IN-RAWSILK', color_name_bn: 'ওয়ার্ম আইভরি', color_name_en: 'Warm Ivory', hex: '#ECE2CF', stock_yards: 18, image_url: '/assets/fabrics/27-editorial-linen-silk.jpg', sku: 'FAB-IN-RSK-IVR', is_active: true, _version: 1 },
    { id: 'CTV-20', fabric_id: 'CTF-IN-RAWSILK', color_name_bn: 'ফরেস্ট এমেরাল্ড', color_name_en: 'Forest Emerald', hex: '#0F3D2E', stock_yards: 16, image_url: '/assets/fabrics/25-editorial-jamdani-emerald.jpg', sku: 'FAB-IN-RSK-EMR', is_active: true, _version: 1 },
  ];
}

export function buildCtGarmentTypesSeed(): CtGarmentType[] {
  return [
    { id: 'CTG-PANJABI', slug: 'panjabi', name_bn: 'পাঞ্জাবি', name_en: 'Panjabi', description_bn: 'ঈদ, জুমা ও উৎসবের জন্য নিজ মাপে প্রস্তুত পাঞ্জাবি।', description_en: 'Bespoke Panjabi with custom collar, placket, and sleeve craft.', image_url: '/assets/tailoring/panjabi-forest-cotton.jpg', lead_days: 5, is_active: true, sort_order: 1, _version: 1 },
    { id: 'CTG-JUBBA', slug: 'jubba', name_bn: 'জুব্বা', name_en: 'Jubba', description_bn: 'শালীন ও আরামদায়ক কাটিংয়ের কাস্টম জুব্বা।', description_en: 'Custom modest Jubba cut for dignified drape and comfort.', image_url: '/assets/tailoring/jubba-charcoal-tailored.jpg', lead_days: 6, is_active: true, sort_order: 2, _version: 1 },
    { id: 'CTG-KOTI', slug: 'koti', name_bn: 'কোটি', name_en: 'Koti', description_bn: 'পাঞ্জাবির সাথে লেয়ারিংয়ের জন্য স্ট্রাকচার্ড কোটি।', description_en: 'Tailored Bandi or Nehru Koti with crisp lapel/collar finish.', image_url: '/assets/fabrics/26-editorial-velvet-brocade.jpg', lead_days: 6, is_active: true, sort_order: 3, _version: 1 },
    { id: 'CTG-SHIRT', slug: 'shirt', name_bn: 'ফরমাল শার্ট', name_en: 'Formal Shirt', description_bn: 'অফিস ও দাওয়াতের জন্য ধারালো কলারের বেসপোক শার্ট।', description_en: 'Precision-cut formal shirt tailored to your chest, collar, and sleeve.', image_url: '/assets/tailoring/shirt-white-bespoke.jpg', lead_days: 4, is_active: true, sort_order: 4, _version: 1 },
    { id: 'CTG-PANT', slug: 'pant', name_bn: 'প্যান্ট', name_en: 'Pant', description_bn: 'পরিপাটি ক্রিজ ও ব্যালান্সড ট্যাপার যুক্ত ফরমাল প্যান্ট।', description_en: 'Tailored dress trouser with custom waist, rise, and bottom opening.', image_url: '/assets/tailoring/garment-formal-trouser.svg', lead_days: 4, is_active: true, sort_order: 5, _version: 1 },
    { id: 'CTG-SUIT', slug: 'suit', name_bn: 'স্যুট', name_en: 'Suit', description_bn: 'টু-পিস ফরমাল স্যুট ও ব্লেজার নিখুঁত শোল্ডার ফিনিশসহ।', description_en: 'Full two-piece bespoke suit with hand-finished lining and lapels.', image_url: '/assets/tailoring/suit-navy-blazer.jpg', lead_days: 12, is_active: true, sort_order: 6, _version: 1 },
    { id: 'CTG-SHERWANI', slug: 'sherwani', name_bn: 'শেরওয়ানি', name_en: 'Sherwani', description_bn: 'বিয়ে ও বিশেষ অনুষ্ঠানের জন্য রাজকীয় শেরওয়ানি।', description_en: 'Ceremonial wedding Sherwani with rich structure and trim.', image_url: '/assets/fabrics/26-editorial-velvet-brocade.jpg', lead_days: 14, is_active: true, sort_order: 7, _version: 1 },
  ];
}

export function buildCtFabricGarmentCompatSeed(): CtFabricGarmentCompat[] {
  const pairs: Array<[string, string, boolean?]> = [
    // Bangladesh Jamdani & Khadi
    ['CTF-BD-JAMDANI', 'CTG-PANJABI', true],
    ['CTF-BD-JAMDANI', 'CTG-KOTI', false],
    ['CTF-BD-KHADI', 'CTG-PANJABI', true],
    ['CTF-BD-KHADI', 'CTG-JUBBA', true],
    ['CTF-BD-KHADI', 'CTG-SHIRT', false],
    // Egypt Giza & Oxford
    ['CTF-EG-GIZA', 'CTG-SHIRT', true],
    ['CTF-EG-GIZA', 'CTG-PANJABI', true],
    ['CTF-EG-OXFORD', 'CTG-SHIRT', true],
    ['CTF-EG-OXFORD', 'CTG-JUBBA', false],
    ['CTF-EG-OXFORD', 'CTG-PANJABI', false],
    // Italy Wool 120s & Tropical
    ['CTF-IT-WOOL120', 'CTG-SUIT', true],
    ['CTF-IT-WOOL120', 'CTG-PANT', true],
    ['CTF-IT-WOOL120', 'CTG-KOTI', false],
    ['CTF-IT-TROPICAL', 'CTG-PANT', true],
    ['CTF-IT-TROPICAL', 'CTG-SUIT', true],
    // Japan Twill & Matte Fine
    ['CTF-JP-TWILL', 'CTG-PANT', true],
    ['CTF-JP-TWILL', 'CTG-KOTI', true],
    ['CTF-JP-FINE', 'CTG-JUBBA', true],
    ['CTF-JP-FINE', 'CTG-PANJABI', true],
    // India Brocade & Raw Silk
    ['CTF-IN-BROCADE', 'CTG-SHERWANI', true],
    ['CTF-IN-BROCADE', 'CTG-KOTI', true],
    ['CTF-IN-RAWSILK', 'CTG-SHERWANI', true],
    ['CTF-IN-RAWSILK', 'CTG-KOTI', true],
    ['CTF-IN-RAWSILK', 'CTG-PANJABI', false],
  ];
  return pairs.map(([fabric_id, garment_type_id, is_recommended], idx) => ({
    id: `CFGC-${String(idx + 1).padStart(3, '0')}`,
    fabric_id,
    garment_type_id,
    is_recommended: Boolean(is_recommended),
  }));
}

export function buildCtDesignOptionsAndValuesSeed(): {
  options: CtDesignOption[];
  values: CtDesignValue[];
} {
  const options: CtDesignOption[] = [];
  const values: CtDesignValue[] = [];
  let optSeq = 1;
  let valSeq = 1;

  const addOption = (
    garment_type_id: string,
    group_key: CtDesignOption['group_key'],
    label_bn: string,
    label_en: string,
    items: Array<{
      code: string;
      bn: string;
      en: string;
      desc_bn: string;
      desc_en: string;
      extra: number;
      hex?: string;
      isDefault?: boolean;
    }>,
  ) => {
    const optId = `CTOPT-${String(optSeq++).padStart(3, '0')}`;
    options.push({
      id: optId,
      garment_type_id,
      group_key,
      label_bn,
      label_en,
      required: true,
      sort_order: optSeq,
      is_active: true,
    });
    items.forEach((it, idx) => {
      values.push({
        id: `CTVAL-${String(valSeq++).padStart(3, '0')}`,
        option_id: optId,
        code: it.code,
        label_bn: it.bn,
        label_en: it.en,
        description_bn: it.desc_bn,
        description_en: it.desc_en,
        extra_price_bdt: it.extra,
        preview_swatch_hex: it.hex,
        is_default: Boolean(it.isDefault ?? idx === 0),
        is_active: true,
        sort_order: idx + 1,
      });
    });
  };

  // PANJABI
  addOption('CTG-PANJABI', 'collar', 'কলার স্টাইল', 'Collar Style', [
    { code: 'band_classic', bn: 'ক্লাসিক ব্যান্ড কলার', en: 'Classic Band Collar', desc_bn: 'পরিপাটি ১.২৫ ইঞ্চি ব্যান্ড কলার', desc_en: 'Clean 1.25" mandarin band collar', extra: 0, isDefault: true },
    { code: 'band_piping', bn: 'পাইপিং ব্যান্ড কলার', en: 'Piped Band Collar', desc_bn: 'শ্যাম্পেইন বা কন্ট্রাস্ট সূক্ষ্ম পাইপিং', desc_en: 'Refined contrast micro-piping', extra: 180 },
    { code: 'chinese_split', bn: 'স্লিম চাইনিজ কাট', en: 'Split Mandarin Cut', desc_bn: 'সামনে হালকা ভি-নচ আধুনিক কাট', desc_en: 'Contemporary V-notch collar opening', extra: 150 },
  ]);
  addOption('CTG-PANJABI', 'sleeve', 'হাতা / স্লিভ', 'Sleeve Finish', [
    { code: 'straight', bn: 'স্ট্রেট ওপেন স্লিভ', en: 'Straight Open Sleeve', desc_bn: 'ঐতিহ্যবাহী আরামদায়ক হাতা', desc_en: 'Classic breathable straight cuff', extra: 0, isDefault: true },
    { code: 'cuff_button', bn: 'বোতাম কাফ স্লিভ', en: 'Buttoned Cuff Sleeve', desc_bn: '১-বোতাম শার্প কাফ', desc_en: 'Single-button tailored cuff', extra: 120 },
  ]);
  addOption('CTG-PANJABI', 'placket', 'প্ল্যাকেট / বোতাম প্লেট', 'Placket Style', [
    { code: 'standard', bn: 'ক্লাসিক ওপেন প্ল্যাকেট', en: 'Classic Open Placket', desc_bn: 'পরিষ্কার ৪-বোতাম ফিনিশ', desc_en: 'Clean 4-button front placket', extra: 0, isDefault: true },
    { code: 'concealed', bn: 'গোপন (কনসিলড) প্ল্যাকেট', en: 'Concealed Placket', desc_bn: 'বোতাম লুকানো মিনিমাল লুক', desc_en: 'Hidden-button minimalist front', extra: 160 },
  ]);
  addOption('CTG-PANJABI', 'button', 'বোতাম নির্বাচন', 'Buttons', [
    { code: 'matte_tonal', bn: 'ম্যাট টোনাল বোতাম', en: 'Matte Tonal', desc_bn: 'কাপড়ের রঙের সাথে মানানসই', desc_en: 'Color-matched matte buttons', extra: 0, hex: '#4B5563', isDefault: true },
    { code: 'pearl', bn: 'মাদার অব পার্ল', en: 'Mother of Pearl', desc_bn: 'প্রাকৃতিক উজ্জ্বল ফিনিশ', desc_en: 'Iridescent shell-style finish', extra: 220, hex: '#EFECE6' },
    { code: 'antique_brass', bn: 'অ্যান্টিক ব্রাস', en: 'Antique Brass', desc_bn: 'উৎসবের জন্য সোনালী ছোঁয়া', desc_en: 'Subtle heritage gold tone', extra: 260, hex: '#B8924A' },
  ]);
  addOption('CTG-PANJABI', 'embroidery', 'এমব্রয়ডারি / কাজ', 'Embroidery', [
    { code: 'none', bn: 'সাদামাটা (কাজ ছাড়া)', en: 'None (Clean Finish)', desc_bn: 'মিনিমাল ও আভিজাত্যপূর্ণ লুক', desc_en: 'Pure fabric elegance', extra: 0, isDefault: true },
    { code: 'collar_subtle', bn: 'কলার ও প্ল্যাকেটে সূক্ষ্ম কাজ', en: 'Subtle Collar & Placket', desc_bn: 'হাতে করা সূক্ষ্ম থ্রেড ডিটেইলিং', desc_en: 'Refined tonal threadwork', extra: 650 },
  ]);
  addOption('CTG-PANJABI', 'fit', 'ফিটিং ধরন', 'Fit Silhouette', [
    { code: 'regular', bn: 'রেগুলার ফিট', en: 'Regular Fit', desc_bn: 'নিত্যব্যবহারে আরামদায়ক', desc_en: 'Classic easy drape', extra: 0, isDefault: true },
    { code: 'slim', bn: 'স্লিম টেইলার্ড ফিট', en: 'Slim Tailored Fit', desc_bn: 'আধুনিক শার্প সিলুয়েট', desc_en: 'Sculpted close silhouette', extra: 0 },
  ]);

  // JUBBA
  addOption('CTG-JUBBA', 'collar', 'কলার স্টাইল', 'Collar Style', [
    { code: 'mandarin', bn: 'স্ট্যান্ড ম্যান্ডারিন কলার', en: 'Stand Mandarin Collar', desc_bn: 'শালীন ও সুগঠিত কলার', desc_en: 'Structured modest collar', extra: 0, isDefault: true },
    { code: 'round_soft', bn: 'সফট রাউন্ড নেক', en: 'Soft Round Neck', desc_bn: 'কলারবিহীন আরামদায়ক ফিনিশ', desc_en: 'Minimal collarless finish', extra: 0 },
  ]);
  addOption('CTG-JUBBA', 'placket', 'সামনের ফিনিশ', 'Front Opening', [
    { code: 'zipper_hidden', bn: 'গোপন জিপার', en: 'Hidden Zipper', desc_bn: 'ঝামেলামুক্ত মসৃণ লাইন', desc_en: 'Clean concealed zip front', extra: 150, isDefault: true },
    { code: 'snap_hidden', bn: 'কনসিলড স্ন্যাপ বোতাম', en: 'Concealed Snap Buttons', desc_bn: 'মসৃণ আরবিক লুক', desc_en: 'Discreet Arabic snap placket', extra: 100 },
  ]);
  addOption('CTG-JUBBA', 'cuff', 'হাতার কাফ', 'Sleeve Cuff', [
    { code: 'open_wide', bn: 'ওপেন আরবিক স্লিভ', en: 'Open Straight Cuff', desc_bn: 'সহজ চলাচল ও আরাম', desc_en: 'Classic open cuff', extra: 0, isDefault: true },
    { code: 'tailored_cuff', bn: 'বোতামযুক্ত কাফ', en: 'Buttoned Cuff', desc_bn: 'পরিপাটি ফরমাল ফিনিশ', desc_en: 'Clean single-button cuff', extra: 140 },
  ]);
  addOption('CTG-JUBBA', 'pocket', 'পকেট বিন্যাস', 'Pockets', [
    { code: 'dual_side', bn: 'দুই পাশে গভীর পকেট', en: 'Dual Side Pockets', desc_bn: 'ফোন ও প্রয়োজনীয় জিনিসের জন্য', desc_en: 'Two concealed deep side pockets', extra: 0, isDefault: true },
    { code: 'chest_plus_side', bn: 'বুক ও দুই সাইড পকেট', en: 'Chest + Dual Side', desc_bn: 'বুক পকেটসহ অতিরিক্ত সুবিধা', desc_en: 'Welt chest pocket plus side pockets', extra: 120 },
  ]);

  // SHIRT
  addOption('CTG-SHIRT', 'collar', 'কলার স্টাইল', 'Collar Style', [
    { code: 'semi_spread', bn: 'সেমি-স্প্রেড কলার', en: 'Semi-Spread Collar', desc_bn: 'টাই বা ওপেন উভয়ের উপযোগী', desc_en: 'Versatile with or without a tie', extra: 0, isDefault: true },
    { code: 'cutaway', bn: 'কাটঅ্যাওয়ে কলার', en: 'Cutaway Collar', desc_bn: 'আধুনিক এক্সিকিউটিভ লুক', desc_en: 'Wide spread executive collar', extra: 120 },
    { code: 'button_down', bn: 'বাটন-ডাউন কলার', en: 'Button-Down Collar', desc_bn: 'স্মার্ট-ক্যাজুয়াল ফিনিশ', desc_en: 'Crisp Oxford-style roll', extra: 100 },
  ]);
  addOption('CTG-SHIRT', 'cuff', 'কাফ স্টাইল', 'Cuff Style', [
    { code: 'single_round', bn: 'রাউন্ড ১-বোতাম কাফ', en: 'Single Rounded Cuff', desc_bn: 'প্রতিদিনের অফিস লুক', desc_en: 'Classic everyday cuff', extra: 0, isDefault: true },
    { code: 'french_cuff', bn: 'ফ্রেঞ্চ ডাবল কাফ', en: 'French Double Cuff', desc_bn: 'কাফলিঙ্ক-উপযোগী ফরমাল কাফ', desc_en: 'Cufflink-ready formal elegance', extra: 250 },
  ]);
  addOption('CTG-SHIRT', 'pocket', 'বুক পকেট', 'Chest Pocket', [
    { code: 'none', bn: 'পকেট ছাড়া (ক্লিন)', en: 'No Pocket (Sleek)', desc_bn: 'ফরমাল স্যুটের নিচে দারুণ', desc_en: 'Clean European tailoring look', extra: 0, isDefault: true },
    { code: 'angled', bn: 'স্ট্যান্ডার্ড বুক পকেট', en: 'Classic Chest Pocket', desc_bn: 'ব্যবহারিক ও পরিপাটি', desc_en: 'Traditional mitered pocket', extra: 60 },
  ]);
  addOption('CTG-SHIRT', 'fit', 'ফিটিং ধরন', 'Fit Silhouette', [
    { code: 'tailored', bn: 'টেইলার্ড ফিট', en: 'Tailored Fit', desc_bn: 'শার্প অথচ আরামদায়ক', desc_en: 'Balanced tapered silhouette', extra: 0, isDefault: true },
    { code: 'slim', bn: 'স্লিম ফিট', en: 'Slim Fit', desc_bn: 'শরীরঘেঁষা আধুনিক ফিট', desc_en: 'Contoured modern silhouette', extra: 0 },
    { code: 'classic', bn: 'ক্লাসিক রেগুলার', en: 'Classic Regular', desc_bn: 'খোলামেলা আরামদায়ক', desc_en: 'Relaxed classic ease', extra: 0 },
  ]);

  // PANT
  addOption('CTG-PANT', 'fit', 'কাটিং ও ফিট', 'Cut & Fit', [
    { code: 'tapered', bn: 'টেইলার্ড ট্যাপার্ড', en: 'Tailored Tapered', desc_bn: 'আধুনিক ফরমাল শেপ', desc_en: 'Clean ankle taper', extra: 0, isDefault: true },
    { code: 'straight', bn: 'ক্লাসিক স্ট্রেট কাট', en: 'Classic Straight', desc_bn: 'সর্বজনীন আরামদায়ক কাট', desc_en: 'Traditional straight drape', extra: 0 },
  ]);
  addOption('CTG-PANT', 'pocket', 'সামনের প্লিট ও পকেট', 'Front Pleats & Pockets', [
    { code: 'flat_front', bn: 'ফ্ল্যাট ফ্রন্ট', en: 'Flat Front', desc_bn: 'আধুনিক পরিষ্কার ফিনিশ', desc_en: 'Smooth crease-only front', extra: 0, isDefault: true },
    { code: 'single_pleat', bn: 'সিঙ্গেল প্লিট', en: 'Single Pleat', desc_bn: 'বসার সময় বাড়তি আরাম', desc_en: 'Classic tailored ease pleat', extra: 120 },
  ]);
  addOption('CTG-PANT', 'button', 'ওয়েস্ট ফিনিশ', 'Waist Closure', [
    { code: 'hook_bar', bn: 'হুক-অ্যান্ড-বার এক্সটেন্ডেড', en: 'Extended Hook & Bar', desc_bn: 'পরিষ্কার প্রিমিয়াম বেল্ট লাইন', desc_en: 'Clean bespoke waistband', extra: 0, isDefault: true },
    { code: 'side_adjuster', bn: 'সাইড অ্যাডজাস্টার (বেল্ট ছাড়া)', en: 'Side Adjusters', desc_bn: 'বেল্টবিহীন স্যাভিল লুক', desc_en: 'Beltless Savile-inspired fit', extra: 280 },
  ]);

  // KOTI
  addOption('CTG-KOTI', 'collar', 'নেকলাইন', 'Neckline', [
    { code: 'nehru', bn: 'নেহরু / ম্যান্ডারিন কলার', en: 'Nehru Band Collar', desc_bn: 'পাঞ্জাবির সাথে আদর্শ', desc_en: 'Crisp standing band collar', extra: 0, isDefault: true },
    { code: 'u_cut', bn: 'ক্লাসিক ইউ-কাট (কলার ছাড়া)', en: 'Classic Open U-Cut', desc_bn: 'টাইমলেস হেরিটেজ লুক', desc_en: 'Timeless waistcoat neckline', extra: 0 },
  ]);
  addOption('CTG-KOTI', 'button', 'বোতাম স্টাইল', 'Buttons', [
    { code: 'antique_brass', bn: 'অ্যান্টিক গোল্ড বোতাম', en: 'Antique Brass', desc_bn: 'উৎসবের জন্য দারুণ উজ্জ্বলতা', desc_en: 'Heritage metallic accent', extra: 200, hex: '#B8924A', isDefault: true },
    { code: 'fabric_covered', bn: 'কাপড়ে মোড়ানো বোতাম', en: 'Fabric-Covered', desc_bn: 'নরম ও পরিপাটি ম্যাচিং', desc_en: 'Self-fabric tailored finish', extra: 150, hex: '#0F3D2E' },
  ]);
  addOption('CTG-KOTI', 'lining', 'ভেতরের লাইনিং', 'Inner Lining', [
    { code: 'standard', bn: 'ব্রেদেবল ভিসকোস লাইনিং', en: 'Breathable Viscose', desc_bn: 'আরামদায়ক ও হালকা', desc_en: 'Smooth breathable interior', extra: 0, isDefault: true },
    { code: 'gold_jacquard', bn: 'শ্যাম্পেইন জ্যাকার্ড লাইনিং', en: 'Champagne Jacquard', desc_bn: 'বিশেষ লাক্সারি ফিনিশ', desc_en: 'Signature patterned lining', extra: 350, hex: '#E5CF9C' },
  ]);

  // SUIT
  addOption('CTG-SUIT', 'lapel', 'ল্যাপেল স্টাইল', 'Lapel Style', [
    { code: 'notch', bn: 'নচ ল্যাপেল', en: 'Notch Lapel', desc_bn: 'অফিস ও ইভেন্টে ক্লাসিক', desc_en: 'Versatile tailored classic', extra: 0, isDefault: true },
    { code: 'peak', bn: 'পিক ল্যাপেল', en: 'Peak Lapel', desc_bn: 'বিয়ে ও গালা অনুষ্ঠানের আভিজাত্য', desc_en: 'Bold formal occasion lapel', extra: 550 },
    { code: 'shawl', bn: 'শাল ল্যাপেল', en: 'Shawl Lapel', desc_bn: 'টাক্সিডো ও ইভনিং স্টাইল', desc_en: 'Smooth evening dinner lapel', extra: 750 },
  ]);
  addOption('CTG-SUIT', 'button', 'ব্রেস্ট ও বোতাম', 'Front Closure', [
    { code: 'single_2', bn: 'সিঙ্গেল ব্রেস্টেড (২ বোতাম)', en: 'Single-Breasted 2-Button', desc_bn: 'সর্বজনীন আধুনিক স্টাইল', desc_en: 'Classic balanced silhouette', extra: 0, isDefault: true },
    { code: 'double_6', bn: 'ডাবল ব্রেস্টেড (৬ বোতাম)', en: 'Double-Breasted 6-Button', desc_bn: 'পাওয়ারফুল সার্টোরিয়াল লুক', desc_en: 'Commanding bespoke silhouette', extra: 950 },
  ]);
  addOption('CTG-SUIT', 'lining', 'লাইনিং কনস্ট্রাকশন', 'Interior Lining', [
    { code: 'full_lining', bn: 'ফুল কাস্টম লাইনিং', en: 'Full Custom Lining', desc_bn: 'পরিপাটি ফর্ম ও স্থায়িত্ব', desc_en: 'Structured full interior', extra: 0, isDefault: true },
    { code: 'half_lining', bn: 'হাফ লাইনিং (গ্রীষ্ম উপযোগী)', en: 'Half Lining (Summer)', desc_bn: 'বাড়তি বাতাস চলাচল', desc_en: 'Breathable warm-climate build', extra: 400 },
  ]);
  addOption('CTG-SUIT', 'fit', 'স্যুট ফিট', 'Suit Fit', [
    { code: 'modern', bn: 'মডার্ন টেইলার্ড', en: 'Modern Tailored', desc_bn: 'স্মার্ট ও ন্যাচারাল ড্রেপ', desc_en: 'Balanced contemporary drape', extra: 0, isDefault: true },
    { code: 'slim', bn: 'স্লিম এক্সিকিউটিভ', en: 'Slim Executive', desc_bn: 'শার্প ও ট্যাপার্ড লুক', desc_en: 'Sculpted close silhouette', extra: 0 },
  ]);

  // SHERWANI
  addOption('CTG-SHERWANI', 'collar', 'কলার ও নেকলাইন', 'Collar Style', [
    { code: 'royal_band', bn: 'রয়্যাল হাই ব্যান্ড কলার', en: 'Royal High Band Collar', desc_bn: 'বিয়ের অনুষ্ঠানের জন্য রাজকীয়', desc_en: 'Sculpted ceremonial collar', extra: 0, isDefault: true },
    { code: 'curved_band', bn: 'কার্ভড ম্যান্ডারিন কলার', en: 'Curved Mandarin Collar', desc_bn: 'আরামদায়ক ও মার্জিত', desc_en: 'Soft contoured mandarin', extra: 0 },
  ]);
  addOption('CTG-SHERWANI', 'button', 'শেরওয়ানি বোতাম', 'Statement Buttons', [
    { code: 'antique_crest', bn: 'অ্যান্টিক ক্রেস্ট গোল্ড', en: 'Antique Crest Gold', desc_bn: 'ঐতিহ্যবাহী নকশা করা বোতাম', desc_en: 'Embossed gold-tone buttons', extra: 450, hex: '#B8924A', isDefault: true },
    { code: 'pearl_gold', bn: 'মুক্তা ও গোল্ড রিম', en: 'Pearl with Gold Rim', desc_bn: 'সফট ও রাজকীয় বৈশিষ্ট্য', desc_en: 'Lustrous bridal accent', extra: 650, hex: '#EFE7D8' },
  ]);
  addOption('CTG-SHERWANI', 'embroidery', 'জরদোজি / হ্যান্ড ওয়ার্ক', 'Handwork & Trim', [
    { code: 'clean_piping', bn: 'গোল্ড পাইপিং ফিনিশ', en: 'Minimal Gold Piping', desc_bn: 'রুচিশীল ক্লাসিক বর লুক', desc_en: 'Understated heritage piping', extra: 0, isDefault: true },
    { code: 'collar_cuff_work', bn: 'কলার ও কাফে কাজ', en: 'Collar & Cuff Accent', desc_bn: 'কলার ও হাতায় সূক্ষ্ম হাতের কাজ', desc_en: 'Focused handwork on collar & cuffs', extra: 2200 },
  ]);
  addOption('CTG-SHERWANI', 'lining', 'ভেতরের লাইনিং', 'Interior Lining', [
    { code: 'satin_ivory', bn: 'সফট আইভরি সাটিন', en: 'Soft Ivory Satin', desc_bn: 'আরামদায়ক মসৃণ ফিনিশ', desc_en: 'Smooth ceremonial satin', extra: 0, isDefault: true },
    { code: 'quilted_shoulder', bn: 'স্ট্রাকচার্ড ক্যানভাস + সাটিন', en: 'Structured Canvas + Satin', desc_bn: 'নিখুঁত বুক ও কাঁধের আকার', desc_en: 'Architectural chest & shoulder hold', extra: 850 },
  ]);

  return { options, values };
}

export function buildCtMeasurementTemplatesSeed(): CtMeasurementTemplate[] {
  const chest = { key: 'chest', label_bn: 'বুক (Chest)', label_en: 'Chest', guide_bn: 'বুকের সবচেয়ে চওড়া অংশে টেপ সোজা রেখে মাপ নিন।', guide_en: 'Measure around the fullest part of your chest, tape level.', required: true, min_in: 30, max_in: 60, default_in: 40 };
  const waist = { key: 'waist', label_bn: 'কোমর (Waist)', label_en: 'Waist', guide_bn: 'স্বাভাবিক কোমরের রেখায় হালকা ধরে মাপ নিন।', guide_en: 'Measure around your natural waistline without pulling tight.', required: true, min_in: 24, max_in: 56, default_in: 34 };
  const shoulder = { key: 'shoulder', label_bn: 'কাঁধ (Shoulder)', label_en: 'Shoulder', guide_bn: 'পিছন দিয়ে এক কাঁধের শেষ হাড় থেকে অন্য কাঁধ পর্যন্ত।', guide_en: 'Across the back from shoulder bone edge to edge.', required: true, min_in: 14, max_in: 26, default_in: 18 };
  const sleeve = { key: 'sleeve', label_bn: 'হাতা (Sleeve)', label_en: 'Sleeve Length', guide_bn: 'কাঁধের সেলাই থেকে কবজি পর্যন্ত মাপ নিন।', guide_en: 'From shoulder seam down to the wrist bone.', required: true, min_in: 18, max_in: 30, default_in: 24.5 };
  const collar = { key: 'collar', label_bn: 'গলা / কলার (Collar)', label_en: 'Collar / Neck', guide_bn: 'গলার চারপাশে এক আঙুল ফাঁকা রেখে মাপ নিন।', guide_en: 'Around base of neck leaving one finger of ease.', required: true, min_in: 13, max_in: 22, default_in: 16 };
  const hip = { key: 'hip', label_bn: 'হিপ (Hip)', label_en: 'Hip', guide_bn: 'হিপের সবচেয়ে চওড়া অংশে সোজা করে মাপ নিন।', guide_en: 'Around the fullest part of the hips.', required: true, min_in: 30, max_in: 60, default_in: 40 };

  return [
    {
      id: 'CTM-PANJABI',
      garment_type_id: 'CTG-PANJABI',
      title_bn: 'পাঞ্জাবির মাপ তালিকা',
      title_en: 'Panjabi Measurements',
      fields: [
        { key: 'length', label_bn: 'ঝুল / লম্বা (Length)', label_en: 'Body Length', guide_bn: 'কাঁধের শীর্ষ থেকে পছন্দমতো নিচ পর্যন্ত মাপ নিন।', guide_en: 'From highest shoulder point down to desired hem.', required: true, min_in: 34, max_in: 52, default_in: 42 },
        chest,
        shoulder,
        sleeve,
        collar,
      ],
      _version: 1,
    },
    {
      id: 'CTM-JUBBA',
      garment_type_id: 'CTG-JUBBA',
      title_bn: 'জুব্বার মাপ তালিকা',
      title_en: 'Jubba Measurements',
      fields: [
        { key: 'length', label_bn: 'পূর্ণ লম্বা (Length)', label_en: 'Full Length', guide_bn: 'কাঁধ থেকে গোড়ালির ওপর পর্যন্ত মাপ নিন।', guide_en: 'From shoulder down to just above the ankle.', required: true, min_in: 46, max_in: 64, default_in: 54 },
        chest,
        shoulder,
        sleeve,
        collar,
      ],
      _version: 1,
    },
    {
      id: 'CTM-KOTI',
      garment_type_id: 'CTG-KOTI',
      title_bn: 'কোটির মাপ তালিকা',
      title_en: 'Koti Measurements',
      fields: [
        { key: 'length', label_bn: 'কোটির লম্বা (Length)', label_en: 'Koti Length', guide_bn: 'কাঁধ থেকে কোমরের নিচ পর্যন্ত মাপ।', guide_en: 'From shoulder point to just below waist.', required: true, min_in: 22, max_in: 34, default_in: 27 },
        chest,
        waist,
        shoulder,
      ],
      _version: 1,
    },
    {
      id: 'CTM-SHIRT',
      garment_type_id: 'CTG-SHIRT',
      title_bn: 'ফরমাল শার্টের মাপ তালিকা',
      title_en: 'Formal Shirt Measurements',
      fields: [
        { key: 'length', label_bn: 'শার্টের লম্বা (Length)', label_en: 'Shirt Length', guide_bn: 'কলারের গোড়া থেকে নিচ পর্যন্ত।', guide_en: 'From base of collar down to hem.', required: true, min_in: 24, max_in: 36, default_in: 30 },
        chest,
        waist,
        shoulder,
        sleeve,
        collar,
      ],
      _version: 1,
    },
    {
      id: 'CTM-PANT',
      garment_type_id: 'CTG-PANT',
      title_bn: 'প্যান্টের মাপ তালিকা',
      title_en: 'Trouser Measurements',
      fields: [
        { key: 'length', label_bn: 'আউটসিম লম্বা (Length)', label_en: 'Outseam Length', guide_bn: 'কোমরের বেল্ট লাইন থেকে গোড়ালি পর্যন্ত।', guide_en: 'From waistband side down to shoe line.', required: true, min_in: 32, max_in: 48, default_in: 40 },
        waist,
        hip,
        { key: 'thigh', label_bn: 'উরু (Thigh)', label_en: 'Thigh', guide_bn: 'উরুর সবচেয়ে চওড়া অংশের ঘের।', guide_en: 'Around the fullest part of the upper thigh.', required: true, min_in: 18, max_in: 34, default_in: 24 },
        { key: 'bottom', label_bn: 'মোহরি (Bottom Opening)', label_en: 'Bottom Opening', guide_bn: 'প্যান্টের নিচের মুখের ঘের।', guide_en: 'Desired hem circumference opening.', required: true, min_in: 12, max_in: 22, default_in: 15 },
      ],
      _version: 1,
    },
    {
      id: 'CTM-SUIT',
      garment_type_id: 'CTG-SUIT',
      title_bn: 'টু-পিস স্যুটের মাপ তালিকা',
      title_en: 'Two-Piece Suit Measurements',
      fields: [
        { key: 'length', label_bn: 'জ্যাকেট লম্বা (Jacket Length)', label_en: 'Jacket Length', guide_bn: 'কলার থেকে সিট লাইন ঢেকে মাপ নিন।', guide_en: 'From base of collar covering the seat.', required: true, min_in: 25, max_in: 35, default_in: 29.5 },
        chest,
        waist,
        hip,
        shoulder,
        sleeve,
        { key: 'pant_length', label_bn: 'প্যান্ট লম্বা (Trouser Length)', label_en: 'Trouser Length', guide_bn: 'কোমর থেকে জুতার ওপর পর্যন্ত।', guide_en: 'From waistband to shoe break.', required: true, min_in: 32, max_in: 48, default_in: 40 },
      ],
      _version: 1,
    },
    {
      id: 'CTM-SHERWANI',
      garment_type_id: 'CTG-SHERWANI',
      title_bn: 'শেরওয়ানির মাপ তালিকা',
      title_en: 'Sherwani Measurements',
      fields: [
        { key: 'length', label_bn: 'শেরওয়ানি লম্বা (Length)', label_en: 'Sherwani Length', guide_bn: 'কাঁধ থেকে হাঁটুর নিচ পর্যন্ত।', guide_en: 'From shoulder point to below the knee.', required: true, min_in: 38, max_in: 54, default_in: 45 },
        chest,
        waist,
        shoulder,
        sleeve,
        collar,
      ],
      _version: 1,
    },
  ];
}

export function buildCtConsumptionRulesSeed(): CtConsumptionRule[] {
  return [
    {
      id: 'CTRULE-PANJABI',
      garment_type_id: 'CTG-PANJABI',
      base_yards: 2.75,
      reference_width_in: 45,
      length_key: 'length',
      reference_length_in: 42,
      per_extra_length_in_yards: 0.06,
      chest_key: 'chest',
      reference_chest_in: 42,
      per_extra_chest_in_yards: 0.04,
      min_yards: 2.25,
      max_yards: 4.5,
      rounding_step_yards: 0.25,
      note_bn: 'এডিটেবল ব্যবসায়িক ডেমো নিয়ম — ৪৫" পানা ও ৪২" লম্বার ভিত্তিতে আনুমানিক কাপড়। চূড়ান্ত কাটিংয়ে মাস্টার নিশ্চিত করবেন।',
      note_en: 'Configurable demo estimate based on 45" reference width and 42" length; confirmed by master cutter before cutting.',
      is_demo_rule: true,
      _version: 1,
    },
    {
      id: 'CTRULE-JUBBA',
      garment_type_id: 'CTG-JUBBA',
      base_yards: 3.5,
      reference_width_in: 56,
      length_key: 'length',
      reference_length_in: 54,
      per_extra_length_in_yards: 0.08,
      chest_key: 'chest',
      reference_chest_in: 42,
      per_extra_chest_in_yards: 0.05,
      min_yards: 3.0,
      max_yards: 5.5,
      rounding_step_yards: 0.25,
      note_bn: 'এডিটেবল ব্যবসায়িক ডেমো নিয়ম — চূড়ান্ত পরিমাণ ওয়ার্কশপে কাটিংয়ের আগে নিশ্চিত করা হবে।',
      note_en: 'Configurable demo estimate; final yardage verified before cutting.',
      is_demo_rule: true,
      _version: 1,
    },
    {
      id: 'CTRULE-KOTI',
      garment_type_id: 'CTG-KOTI',
      base_yards: 1.5,
      reference_width_in: 45,
      length_key: 'length',
      reference_length_in: 27,
      per_extra_length_in_yards: 0.05,
      chest_key: 'chest',
      reference_chest_in: 42,
      per_extra_chest_in_yards: 0.03,
      min_yards: 1.25,
      max_yards: 2.75,
      rounding_step_yards: 0.25,
      note_bn: 'এডিটেবল ব্যবসায়িক ডেমো নিয়ম — লাইনিং আলাদাভাবে হিসাবকৃত নয়।',
      note_en: 'Configurable demo estimate; inner lining managed by tailoring charge.',
      is_demo_rule: true,
      _version: 1,
    },
    {
      id: 'CTRULE-SHIRT',
      garment_type_id: 'CTG-SHIRT',
      base_yards: 1.75,
      reference_width_in: 58,
      length_key: 'length',
      reference_length_in: 30,
      per_extra_length_in_yards: 0.05,
      chest_key: 'chest',
      reference_chest_in: 42,
      per_extra_chest_in_yards: 0.03,
      min_yards: 1.5,
      max_yards: 3.0,
      rounding_step_yards: 0.25,
      note_bn: 'এডিটেবল ব্যবসায়িক ডেমো নিয়ম — ৫৮" স্ট্যান্ডার্ড শার্টিং পানার ভিত্তিতে।',
      note_en: 'Configurable demo estimate based on 58" standard shirting width.',
      is_demo_rule: true,
      _version: 1,
    },
    {
      id: 'CTRULE-PANT',
      garment_type_id: 'CTG-PANT',
      base_yards: 1.5,
      reference_width_in: 58,
      length_key: 'length',
      reference_length_in: 40,
      per_extra_length_in_yards: 0.04,
      chest_key: 'waist',
      reference_chest_in: 34,
      per_extra_chest_in_yards: 0.04,
      min_yards: 1.25,
      max_yards: 2.5,
      rounding_step_yards: 0.25,
      note_bn: 'এডিটেবল ব্যবসায়িক ডেমো নিয়ম — ৫৮" স্যুটিং পানার ভিত্তিতে।',
      note_en: 'Configurable demo estimate based on 58" suiting width.',
      is_demo_rule: true,
      _version: 1,
    },
    {
      id: 'CTRULE-SUIT',
      garment_type_id: 'CTG-SUIT',
      base_yards: 3.5,
      reference_width_in: 60,
      length_key: 'length',
      reference_length_in: 29.5,
      per_extra_length_in_yards: 0.08,
      chest_key: 'chest',
      reference_chest_in: 42,
      per_extra_chest_in_yards: 0.05,
      min_yards: 3.0,
      max_yards: 5.5,
      rounding_step_yards: 0.25,
      note_bn: 'এডিটেবল ব্যবসায়িক ডেমো নিয়ম — জ্যাকেট ও প্যান্টসহ টু-পিস আনুমানিক কাপড়।',
      note_en: 'Configurable demo estimate for a full two-piece suit (jacket + trouser).',
      is_demo_rule: true,
      _version: 1,
    },
    {
      id: 'CTRULE-SHERWANI',
      garment_type_id: 'CTG-SHERWANI',
      base_yards: 3.25,
      reference_width_in: 45,
      length_key: 'length',
      reference_length_in: 45,
      per_extra_length_in_yards: 0.08,
      chest_key: 'chest',
      reference_chest_in: 42,
      per_extra_chest_in_yards: 0.05,
      min_yards: 2.75,
      max_yards: 5.0,
      rounding_step_yards: 0.25,
      note_bn: 'এডিটেবল ব্যবসায়িক ডেমো নিয়ম — ৪৫" ব্রোকেড/সিল্ক পানার ভিত্তিতে।',
      note_en: 'Configurable demo estimate based on 45" ceremonial silk/brocade width.',
      is_demo_rule: true,
      _version: 1,
    },
  ];
}

export function buildCtTailoringChargesSeed(): CtTailoringCharge[] {
  return [
    { id: 'CTCHG-PANJABI', garment_type_id: 'CTG-PANJABI', base_charge_bdt: 850, express_surcharge_bdt: 350, tax_rate: 0, is_active: true, _version: 1 },
    { id: 'CTCHG-JUBBA', garment_type_id: 'CTG-JUBBA', base_charge_bdt: 1100, express_surcharge_bdt: 400, tax_rate: 0, is_active: true, _version: 1 },
    { id: 'CTCHG-KOTI', garment_type_id: 'CTG-KOTI', base_charge_bdt: 1650, express_surcharge_bdt: 500, tax_rate: 0, is_active: true, _version: 1 },
    { id: 'CTCHG-SHIRT', garment_type_id: 'CTG-SHIRT', base_charge_bdt: 650, express_surcharge_bdt: 250, tax_rate: 0, is_active: true, _version: 1 },
    { id: 'CTCHG-PANT', garment_type_id: 'CTG-PANT', base_charge_bdt: 750, express_surcharge_bdt: 250, tax_rate: 0, is_active: true, _version: 1 },
    { id: 'CTCHG-SUIT', garment_type_id: 'CTG-SUIT', base_charge_bdt: 6500, express_surcharge_bdt: 1800, tax_rate: 0, is_active: true, _version: 1 },
    { id: 'CTCHG-SHERWANI', garment_type_id: 'CTG-SHERWANI', base_charge_bdt: 8500, express_surcharge_bdt: 2200, tax_rate: 0, is_active: true, _version: 1 },
  ];
}
