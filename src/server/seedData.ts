/**
 * Deterministic relational demo seed generator for Bashundhara Fabrics & Tailors.
 * Counts:
 * - 54 garments (9 categories × 6 items)
 * - 15 fabrics (5 categories × 3 fabrics), each with image_url & 5 color variants (75 variants total)
 * - 12 customers, 6 employees, 5 suppliers, 10 orders, 10 production jobs, 10 invoices,
 *   6 purchases, 8 inventory movements, 10 payments (simulation flagged), 6 expenses, 4 bank accounts.
 * NOTE: Runtime credentials are NEVER stored in src/data or exposed to the browser.
 */

export interface DbGarment {
  id: string;
  sku: string;
  name_bn: string;
  name_en: string;
  description_bn: string;
  description_en: string;
  category: string;
  price: number;
  fabric_cost_bdt: number;
  tailoring_charge_bdt: number;
  default_fabric_id: string;
  yards_required: number;
  image_url: string;
  status: 'active' | 'limited';
  measurement_options: string[];
}

export interface DbFabricColor {
  id: string;
  name_bn: string;
  name_en: string;
  hex: string;
  image_url: string;
  stock_yards: number;
}

export interface DbFabric {
  id: string;
  sku: string;
  category: 'cotton' | 'linen' | 'wool' | 'silk' | 'blended';
  category_bn: string;
  name_bn: string;
  name_en: string;
  description_bn: string;
  gsm: number;
  cost_per_yard_bdt: number;
  price_per_yard_bdt: number;
  stock_yards: number;
  supplier_id: string;
  image_url: string;
  colors: DbFabricColor[];
}

export interface DbCustomer {
  id: string;
  name_bn: string;
  name_en: string;
  phone: string;
  email: string;
  address_bn: string;
  tier: 'new' | 'regular' | 'vip';
  status: 'active' | 'inactive';
}

export interface DbEmployee {
  id: string;
  name_bn: string;
  name_en: string;
  role: 'owner' | 'manager' | 'master' | 'cutting' | 'tailor' | 'qc' | 'cashier' | 'delivery';
  designation_bn: string;
  designation_en: string;
  branch_bn: string;
  email: string;
  phone: string;
  salary_bdt: number;
  status: 'active' | 'inactive';
  joined_at: string;
}

export interface DbSupplier {
  id: string;
  name_bn: string;
  name_en: string;
  contact_person: string;
  phone: string;
  location_bn: string;
  total_billed_bdt: number;
  total_paid_bdt: number;
  due_bdt: number;
}

export interface DbOrder {
  id: string;
  order_no: string;
  customer_id: string;
  garment_id: string;
  fabric_id: string;
  color_name_bn: string;
  qty: number;
  fabric_cost_bdt: number;
  tailoring_charge_bdt: number;
  subtotal_bdt: number;
  discount_bdt: number;
  tax_bdt: number;
  total_bdt: number;
  advance_bdt: number;
  due_bdt: number;
  status: 'pending_measure' | 'cutting' | 'stitching' | 'qc' | 'ready' | 'delivered';
  assigned_employee_id: string;
  delivery_date: string;
  created_at: string;
}

export interface DbProductionJob {
  id: string;
  order_id: string;
  order_no: string;
  customer_id: string;
  garment_name_bn: string;
  assigned_employee_id: string;
  stage: 'pending_measure' | 'cutting' | 'stitching' | 'qc' | 'ready' | 'delivered';
  updated_at: string;
  note_bn: string;
}

export interface DbInvoice {
  id: string;
  order_id: string;
  order_no: string;
  customer_id: string;
  issued_date: string;
  subtotal_bdt: number;
  discount_bdt: number;
  tax_bdt: number;
  total_bdt: number;
  paid_bdt: number;
  due_bdt: number;
  payment_status: 'paid' | 'partial' | 'unpaid';
}

export interface DbPurchase {
  id: string;
  challan_no: string;
  supplier_id: string;
  fabric_id: string;
  yards: number;
  unit_cost_bdt: number;
  total_bdt: number;
  paid_bdt: number;
  due_bdt: number;
  status: 'paid' | 'partial' | 'unpaid';
  date: string;
  stock_posted: boolean;
}

export interface DbInventoryMovement {
  id: string;
  fabric_id: string;
  type: 'purchase_in' | 'order_out' | 'adjustment';
  yards_delta: number;
  ref_id: string;
  note_bn: string;
  created_at: string;
}

export interface DbPayment {
  id: string;
  direction: 'in' | 'out';
  party_type: 'customer' | 'supplier';
  party_id: string;
  invoice_id?: string;
  purchase_id?: string;
  account_id: string;
  method: 'cash' | 'bank' | 'bkash_sim' | 'nagad_sim';
  amount_bdt: number;
  date: string;
  ref: string;
  is_simulation: boolean;
  note_bn: string;
}

export interface DbExpense {
  id: string;
  category: 'rent' | 'utilities' | 'trims' | 'salary' | 'misc';
  description_bn: string;
  account_id: string;
  amount_bdt: number;
  date: string;
  recorded_by: string;
}

export interface DbBankAccount {
  id: string;
  name_bn: string;
  name_en: string;
  bank_name: string;
  account_no: string;
  type: 'cash' | 'bank' | 'mfs';
  opening_balance_bdt: number;
  balance_bdt: number;
  status: 'active' | 'inactive';
}

export interface DbBankTransaction {
  id: string;
  date: string;
  account_id: string;
  type: 'credit' | 'debit';
  category: string;
  description_bn: string;
  amount_bdt: number;
  ref: string;
  reconciled: boolean;
}

export function buildSuppliersSeed(): DbSupplier[] {
  return [
    { id: 'SUP-01', name_bn: 'ইসলামপুর কটন হাউস', name_en: 'Islampur Cotton House', contact_person: 'হাজী মো. করিম', phone: '01819001101', location_bn: 'ইসলামপুর, ঢাকা', total_billed_bdt: 145000, total_paid_bdt: 115000, due_bdt: 30000 },
    { id: 'SUP-02', name_bn: 'নারায়ণগঞ্জ লিনেন ট্রেডার্স', name_en: 'Narayanganj Linen Traders', contact_person: 'মো. আনোয়ার হোসেন', phone: '01819001102', location_bn: 'টানবাজার, নারায়ণগঞ্জ', total_billed_bdt: 98000, total_paid_bdt: 78000, due_bdt: 20000 },
    { id: 'SUP-03', name_bn: 'রয়্যাল সুটিং মিলস', name_en: 'Royal Suiting Mills', contact_person: 'মিজানুর রহমান', phone: '01819001103', location_bn: 'গুলিস্তান, ঢাকা', total_billed_bdt: 168000, total_paid_bdt: 128000, due_bdt: 40000 },
    { id: 'SUP-04', name_bn: 'মিরপুর সিল্ক ও ব্রোকেড হাউস', name_en: 'Mirpur Silk & Brocade House', contact_person: 'তারেক মাহমুদ', phone: '01819001104', location_bn: 'মিরপুর, ঢাকা', total_billed_bdt: 122000, total_paid_bdt: 122000, due_bdt: 0 },
    { id: 'SUP-05', name_bn: 'সিদ্ধিরগঞ্জ ফেব্রিক সাপ্লাই', name_en: 'Siddhirganj Fabric Supply', contact_person: 'নূরুল আমিন', phone: '01819001105', location_bn: 'চিটাগাং রোড, নারায়ণগঞ্জ', total_billed_bdt: 84000, total_paid_bdt: 64000, due_bdt: 20000 },
  ];
}

export function buildFabricsSeed(): DbFabric[] {
  const palettePool: ReadonlyArray<[string, string, string, string]> = [
    ['পান্না সবুজ', 'Emerald Green', '#184936', '/assets/fabrics/01-emerald-egyptian-cotton.svg'],
    ['আইভরি সাদা', 'Ivory White', '#EFE9DC', '/assets/fabrics/02-ivory-belgian-linen.svg'],
    ['নেভি ব্লু', 'Royal Navy', '#1C2E4A', '/assets/fabrics/03-royal-navy-oxford.svg'],
    ['সোনালি', 'Warm Gold', '#B89B63', '/assets/fabrics/04-gold-mulberry-silk.svg'],
    ['মেরুন', 'Deep Maroon', '#5B1B29', '/assets/fabrics/05-maroon-velvet.svg'],
    ['চারকোল', 'Charcoal', '#2F3438', '/assets/fabrics/07-charcoal-merino-wool.svg'],
    ['সেজ সবুজ', 'Sage Green', '#7A8C7D', '/assets/fabrics/08-sage-jamdani-weave.svg'],
    ['ক্রিম খাদি', 'Cream Khadi', '#E5D8C1', '/assets/fabrics/09-cream-khadi-slub.svg'],
    ['অলিভ', 'Olive Twill', '#556145', '/assets/fabrics/12-olive-cotton-twill.svg'],
    ['বালি বেইজ', 'Sand Beige', '#D6C4A5', '/assets/fabrics/14-sand-linen-herringbone.svg'],
  ];

  const defs: ReadonlyArray<{
    category: DbFabric['category'];
    category_bn: string;
    supplier_id: string;
    items: ReadonlyArray<[string, string, number, number, number, string]>;
  }> = [
    {
      category: 'cotton',
      category_bn: 'সুতি (Cotton)',
      supplier_id: 'SUP-01',
      items: [
        ['মিশরীয় সুতি (Egyptian Cotton)', 'Egyptian Cotton', 130, 420, 650, '/assets/fabrics/01-emerald-egyptian-cotton.svg'],
        ['কমবেড অক্সফোর্ড কটন', 'Combed Oxford Cotton', 145, 380, 580, '/assets/fabrics/03-royal-navy-oxford.svg'],
        ['ইজি-কেয়ার কটন টুইল', 'Easy-Care Cotton Twill', 165, 350, 540, '/assets/fabrics/12-olive-cotton-twill.svg'],
      ],
    },
    {
      category: 'linen',
      category_bn: 'লিনেন (Linen)',
      supplier_id: 'SUP-02',
      items: [
        ['বেলজিয়ান পিওর লিনেন', 'Belgian Pure Linen', 155, 620, 950, '/assets/fabrics/02-ivory-belgian-linen.svg'],
        ['হেরিংবোন স্যান্ড লিনেন', 'Herringbone Sand Linen', 165, 640, 980, '/assets/fabrics/14-sand-linen-herringbone.svg'],
        ['খাদি স্লাব লিনেন', 'Khadi Slub Linen', 140, 480, 740, '/assets/fabrics/09-cream-khadi-slub.svg'],
      ],
    },
    {
      category: 'wool',
      category_bn: 'উল ও সুটিং (Wool / Suiting)',
      supplier_id: 'SUP-03',
      items: [
        ['মেরিনো উল ব্লেজার সুটিং', 'Merino Wool Blazer Suiting', 290, 1080, 1650, '/assets/fabrics/07-charcoal-merino-wool.svg'],
        ['ফরমাল ব্ল্যাক সার্জ', 'Formal Black Serge', 270, 860, 1320, '/assets/fabrics/23-black-suiting-serge.svg'],
        ['উইন্টার স্লেট টুইড', 'Winter Slate Tweed', 320, 1140, 1750, '/assets/fabrics/17-slate-wool-tweed.svg'],
      ],
    },
    {
      category: 'silk',
      category_bn: 'সিল্ক ও ব্রোকেড (Silk / Brocade)',
      supplier_id: 'SUP-04',
      items: [
        ['মালবেরি গোল্ড সিল্ক', 'Mulberry Gold Silk', 120, 940, 1450, '/assets/fabrics/04-gold-mulberry-silk.svg'],
        ['বেনারসি জ্যাকার্ড ব্রোকেড', 'Banarasi Jacquard Brocade', 210, 1180, 1820, '/assets/fabrics/16-burgundy-banarasi-motif.svg'],
        ['আর্ট সিল্ক শ্যাম্পেইন', 'Champagne Art Silk', 130, 680, 1050, '/assets/fabrics/24-champagne-jamdani-silk.svg'],
      ],
    },
    {
      category: 'blended',
      category_bn: 'ব্লেন্ডেড ও ভেলভেট (Blended)',
      supplier_id: 'SUP-05',
      items: [
        ['জামদানি কটন ব্লেন্ড', 'Jamdani Cotton Blend', 160, 520, 820, '/assets/fabrics/25-editorial-jamdani-emerald.jpg'],
        ['কটন-লিনেন সামার ব্লেন্ড', 'Cotton-Linen Summer Blend', 150, 490, 760, '/assets/fabrics/27-editorial-linen-silk.jpg'],
        ['রয়্যাল ভেলভেট ব্রোকেড ব্লেন্ড', 'Royal Velvet Brocade Blend', 310, 1220, 1880, '/assets/fabrics/26-editorial-velvet-brocade.jpg'],
      ],
    },
  ];

  const list: DbFabric[] = [];
  let idx = 1;
  for (const group of defs) {
    for (const [name_bn, name_en, gsm, cost, sell, img] of group.items) {
      const fabId = `FAB-${String(idx).padStart(2, '0')}`;
      const colors: DbFabricColor[] = Array.from({ length: 5 }, (_, ci) => {
        const [cbn, cen, hex, cimg] = palettePool[(idx + ci) % palettePool.length];
        return {
          id: `${fabId}-C${ci + 1}`,
          name_bn: cbn,
          name_en: cen,
          hex,
          image_url: cimg,
          stock_yards: 10 + ((idx * 3 + ci * 4) % 18),
        };
      });
      const stockTotal = colors.reduce((s, c) => s + c.stock_yards, 0);
      list.push({
        id: fabId,
        sku: `BT-FB-${String(idx).padStart(2, '0')}`,
        category: group.category,
        category_bn: group.category_bn,
        name_bn,
        name_en,
        description_bn: `${group.category_bn} শ্রেণির প্রিমিয়াম ${name_bn} — আরামদায়ক ও টেকসই ফিনিশিং।`,
        gsm,
        cost_per_yard_bdt: cost,
        price_per_yard_bdt: sell,
        stock_yards: stockTotal,
        supplier_id: group.supplier_id,
        image_url: img,
        colors,
      });
      idx += 1;
    }
  }
  return list;
}

export function buildGarmentsSeed(): DbGarment[] {
  const blueprints: ReadonlyArray<{
    category: string;
    prefix: string;
    default_fabric_id: string;
    yards: number;
    image_url: string;
    basePrice: number;
    measurement_options: string[];
    variants: ReadonlyArray<[string, string]>;
  }> = [
    {
      category: 'panjabi', prefix: 'PNJ', default_fabric_id: 'FAB-13', yards: 2.5,
      image_url: '/assets/tailoring/panjabi-forest-cotton.jpg', basePrice: 1200,
      measurement_options: ['length', 'chest', 'waist', 'shoulder', 'sleeve', 'collar'],
      variants: [
        ['ক্লাসিক পান্না পাঞ্জাবি', 'Classic Emerald Panjabi'],
        ['ঈদ জামদানি পাঞ্জাবি', 'Eid Jamdani Panjabi'],
        ['স্লিম ফিট সুতি পাঞ্জাবি', 'Slim Fit Cotton Panjabi'],
        ['এমব্রয়ডারি ব্যান্ড কলার পাঞ্জাবি', 'Embroidered Collar Panjabi'],
        ['খাদি লিনেন পাঞ্জাবি', 'Khadi Linen Panjabi'],
        ['কাবলি কাট পাঞ্জাবি', 'Kabli Cut Panjabi'],
      ],
    },
    {
      category: 'jubba', prefix: 'JUB', default_fabric_id: 'FAB-04', yards: 3.5,
      image_url: '/assets/tailoring/jubba-charcoal-tailored.jpg', basePrice: 1650,
      measurement_options: ['length', 'chest', 'waist', 'shoulder', 'sleeve', 'collar'],
      variants: [
        ['আইভরি ক্লাসিক জুব্বা', 'Ivory Classic Jubba'],
        ['চারকোল অ্যারাবিক জুব্বা', 'Charcoal Arabic Jubba'],
        ['মরক্কান কাট জুব্বা', 'Moroccan Cut Jubba'],
        ['গোপন প্লাকেট লিনেন জুব্বা', 'Hidden Placket Linen Jubba'],
        ['জুমা স্পেশাল জুব্বা', 'Friday Special Jubba'],
        ['কটন-সিল্ক প্রিমিয়াম জুব্বা', 'Cotton-Silk Jubba'],
      ],
    },
    {
      category: 'pajama', prefix: 'PAJ', default_fabric_id: 'FAB-01', yards: 2.0,
      image_url: '/assets/tailoring/pajama-ivory-linen.jpg', basePrice: 650,
      measurement_options: ['length', 'waist', 'hip', 'thigh', 'bottom'],
      variants: [
        ['সুতি সাদা পায়জামা', 'White Cotton Pajama'],
        ['আলিগড় কাটিং পায়জামা', 'Aligarh Cut Pajama'],
        ['লিনেন আরামদায়ক পায়জামা', 'Relaxed Linen Pajama'],
        ['চুড়িদার পায়জামা', 'Churidar Pajama'],
        ['কাবলি পায়জামা', 'Kabli Pajama'],
        ['পকেটযুক্ত টেইলার্ড পায়জামা', 'Pocket Tailored Pajama'],
      ],
    },
    {
      category: 'shirt', prefix: 'SHT', default_fabric_id: 'FAB-02', yards: 1.75,
      image_url: '/assets/tailoring/shirt-white-bespoke.jpg', basePrice: 950,
      measurement_options: ['length', 'chest', 'waist', 'shoulder', 'sleeve', 'collar', 'cuff'],
      variants: [
        ['সাদা অক্সফোর্ড ফরমাল শার্ট', 'White Oxford Dress Shirt'],
        ['আকাশি অফিস শার্ট', 'Sky Blue Office Shirt'],
        ['স্লিম ফিট লিনেন শার্ট', 'Slim Fit Linen Shirt'],
        ['নেভি ক্যাজুয়াল শার্ট', 'Navy Casual Shirt'],
        ['ফ্রেঞ্চ কাফ পার্টি শার্ট', 'French Cuff Party Shirt'],
        ['মান্ডারিন কলার শার্ট', 'Mandarin Collar Shirt'],
      ],
    },
    {
      category: 'pant', prefix: 'PNT', default_fabric_id: 'FAB-07', yards: 1.35,
      image_url: '/assets/tailoring/garment-formal-trouser.svg', basePrice: 900,
      measurement_options: ['length', 'waist', 'hip', 'thigh', 'knee', 'bottom'],
      variants: [
        ['ক্লাসিক ফরমাল প্যান্ট', 'Classic Formal Trouser'],
        ['স্লিম ফিট অফিস প্যান্ট', 'Slim Fit Office Pant'],
        ['প্লিটেড চিনো প্যান্ট', 'Pleated Chino Pant'],
        ['চারকোল উল প্যান্ট', 'Charcoal Wool Trouser'],
        ['ডাবল প্লিট গাবাডিন প্যান্ট', 'Double Pleat Gabardine Pant'],
        ['সাইড-ট্যাব টেইলার্ড প্যান্ট', 'Side-Tab Tailored Pant'],
      ],
    },
    {
      category: 'blazer', prefix: 'BLZ', default_fabric_id: 'FAB-07', yards: 2.25,
      image_url: '/assets/tailoring/suit-navy-blazer.jpg', basePrice: 5200,
      measurement_options: ['length', 'chest', 'waist', 'shoulder', 'sleeve', 'hip'],
      variants: [
        ['নেভি সিঙ্গেল ব্রেস্ট ব্লেজার', 'Navy Single-Breasted Blazer'],
        ['চারকোল মেরিনো ব্লেজার', 'Charcoal Merino Blazer'],
        ['ডাবল ব্রেস্টেড ব্লেজার', 'Double-Breasted Blazer'],
        ['পার্টি ভেলভেট ব্লেজার', 'Party Velvet Blazer'],
        ['উইন্টার টুইড ব্লেজার', 'Winter Tweed Blazer'],
        ['অলিভ ক্যাজুয়াল ব্লেজার', 'Olive Casual Blazer'],
      ],
    },
    {
      category: 'blazer_pant', prefix: 'BLP', default_fabric_id: 'FAB-08', yards: 1.4,
      image_url: '/assets/tailoring/garment-formal-trouser.svg', basePrice: 1450,
      measurement_options: ['length', 'waist', 'hip', 'thigh', 'knee', 'bottom'],
      variants: [
        ['ব্লেজার ম্যাচিং নেভি প্যান্ট', 'Matching Navy Blazer Pant'],
        ['স্লিম ক্রিজ চারকোল প্যান্ট', 'Slim Crease Charcoal Pant'],
        ['উলেন সার্জ ব্লেজার প্যান্ট', 'Wool Serge Blazer Pant'],
        ['হাই ওয়েস্ট ব্লেজার প্যান্ট', 'High-Waist Blazer Pant'],
        ['ট্রিমড পার্টি ব্লেজার প্যান্ট', 'Trimmed Party Blazer Pant'],
        ['জেট ব্ল্যাক ব্লেজার প্যান্ট', 'Jet Black Blazer Pant'],
      ],
    },
    {
      category: 'koti', prefix: 'KOT', default_fabric_id: 'FAB-15', yards: 1.5,
      image_url: '/assets/tailoring/garment-kabli-set.svg', basePrice: 2400,
      measurement_options: ['length', 'chest', 'waist', 'shoulder'],
      variants: [
        ['মেরুন ভেলভেট নেহরু কোটি', 'Maroon Velvet Nehru Koti'],
        ['ফরেস্ট গ্রিন জ্যাকার্ড কোটি', 'Forest Jacquard Koti'],
        ['গোল্ড ব্রোকেড উৎসব কোটি', 'Gold Brocade Koti'],
        ['নেভি প্রিন্স কোটি', 'Navy Prince Koti'],
        ['সিল্ক ম্যাচিং কোটি', 'Silk Matching Koti'],
        ['কালো ক্লাসিক ওয়েস্টকোট', 'Black Classic Waistcoat'],
      ],
    },
    {
      category: 'sherwani', prefix: 'SHW', default_fabric_id: 'FAB-10', yards: 3.25,
      image_url: '/assets/fabrics/26-editorial-velvet-brocade.jpg', basePrice: 7800,
      measurement_options: ['length', 'chest', 'waist', 'shoulder', 'sleeve', 'collar', 'hip'],
      variants: [
        ['রাজকীয় আইভরি শেরওয়ানি', 'Royal Ivory Sherwani'],
        ['মেরুন ভেলভেট বর শেরওয়ানি', 'Maroon Velvet Groom Sherwani'],
        ['গোল্ড জ্যাকার্ড শেরওয়ানি', 'Gold Jacquard Sherwani'],
        ['পান্না এমব্রয়ডারি শেরওয়ানি', 'Emerald Embroidered Sherwani'],
        ['শ্যাম্পেইন আর্ট সিল্ক শেরওয়ানি', 'Champagne Art-Silk Sherwani'],
        ['আধুনিক আচকান শেরওয়ানি', 'Modern Achkan Sherwani'],
      ],
    },
  ];

  const items: DbGarment[] = [];
  let gIdx = 1;
  for (const bp of blueprints) {
    bp.variants.forEach(([name_bn, name_en], vi) => {
      const price = bp.basePrice + vi * 250;
      items.push({
        id: `GRM-${String(gIdx).padStart(2, '0')}`,
        sku: `BT-${bp.prefix}-${String(vi + 1).padStart(2, '0')}`,
        name_bn,
        name_en,
        description_bn: `${name_bn} — গ্রাহকের নিখুঁত মাপে, মজবুত সেলাই ও মানসম্মত ফিনিশিংসহ প্রস্তুত।`,
        description_en: `${name_en} tailored to exact customer measurements with crisp finishing.`,
        category: bp.category,
        price,
        fabric_cost_bdt: Math.round(price * 0.4),
        tailoring_charge_bdt: Math.round(price * 0.6),
        default_fabric_id: bp.default_fabric_id,
        yards_required: bp.yards,
        image_url: bp.image_url,
        status: vi === 5 && gIdx % 3 === 0 ? 'limited' : 'active',
        measurement_options: bp.measurement_options,
      });
      gIdx += 1;
    });
  }
  return items;
}

export function buildCustomersSeed(): DbCustomer[] {
  return [
    { id: 'C1', name_bn: 'আব্দুল্লাহ আল মামুন', name_en: 'Abdullah Al Mamun', phone: '01711000003', email: 'customer@gmail.com', address_bn: 'মাদানী নগর, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ', tier: 'regular', status: 'active' },
    { id: 'C2', name_bn: 'তানভীর আহমেদ', name_en: 'Tanvir Ahmed', phone: '01700000002', email: 'customer2@demo.bashundhara.test', address_bn: 'সাইনবোর্ড এলাকা, সিদ্ধিরগঞ্জ', tier: 'new', status: 'active' },
    { id: 'C3', name_bn: 'মো. রাফিকুল ইসলাম', name_en: 'Md. Rafiqul Islam', phone: '01711220003', email: 'rafiq@demo.bashundhara.test', address_bn: 'চিটাগাং রোড, নারায়ণগঞ্জ', tier: 'vip', status: 'active' },
    { id: 'C4', name_bn: 'কামরুল হাসান', name_en: 'Kamrul Hasan', phone: '01711220004', email: 'kamrul@demo.bashundhara.test', address_bn: 'শিমরাইল, সিদ্ধিরগঞ্জ', tier: 'regular', status: 'active' },
    { id: 'C5', name_bn: 'মাহমুদুল হক', name_en: 'Mahmudul Haque', phone: '01711220005', email: 'mahmud@demo.bashundhara.test', address_bn: 'মৌচাক, সিদ্ধিরগঞ্জ', tier: 'vip', status: 'active' },
    { id: 'C6', name_bn: 'সাজ্জাদ হোসেন', name_en: 'Sajjad Hossain', phone: '01711220006', email: 'sajjad@demo.bashundhara.test', address_bn: 'কাঁচপুর, সোনারগাঁও', tier: 'regular', status: 'active' },
    { id: 'C7', name_bn: 'নাজমুল করিম', name_en: 'Nazmul Karim', phone: '01711220007', email: 'nazmul@demo.bashundhara.test', address_bn: 'আদমজী ইপিজেড সংলগ্ন', tier: 'new', status: 'active' },
    { id: 'C8', name_bn: 'ইমরান চৌধুরী', name_en: 'Imran Chowdhury', phone: '01711220008', email: 'imran@demo.bashundhara.test', address_bn: 'চাষাড়া, নারায়ণগঞ্জ', tier: 'vip', status: 'active' },
    { id: 'C9', name_bn: 'ফারহান রহমান', name_en: 'Farhan Rahman', phone: '01711220009', email: 'farhan@demo.bashundhara.test', address_bn: 'যাত্রাবাড়ী, ঢাকা', tier: 'regular', status: 'active' },
    { id: 'C10', name_bn: 'আরিফুল ইসলাম', name_en: 'Ariful Islam', phone: '01711220010', email: 'ariful@demo.bashundhara.test', address_bn: 'ডেমরা, ঢাকা', tier: 'regular', status: 'active' },
    { id: 'C11', name_bn: 'হাসিবুল ইসলাম', name_en: 'Hasibul Islam', phone: '01711220011', email: 'hasib@demo.bashundhara.test', address_bn: 'সাইনবোর্ড, নারায়ণগঞ্জ', tier: 'regular', status: 'active' },
    { id: 'C12', name_bn: 'শফিকুল আলম', name_en: 'Shafiqul Alam', phone: '01711220012', email: 'shafiq@demo.bashundhara.test', address_bn: 'মাদানী নগর, সিদ্ধিরগঞ্জ', tier: 'new', status: 'active' },
  ];
}

export function buildEmployeesSeed(): DbEmployee[] {
  return [
    { id: 'EMP-01', name_bn: 'মো. রফিকুল মাস্টার', name_en: 'Md. Rafiqul Master', role: 'master', designation_bn: 'প্রধান মাস্টার টেইলার', designation_en: 'Head Master Tailor', branch_bn: 'মাদানী নগর (মূল শাখা)', email: 'employee@gmail.com', phone: '01711000002', salary_bdt: 38000, status: 'active', joined_at: '2021-03-10' },
    { id: 'EMP-02', name_bn: 'মো. সাইফুল ইসলাম', name_en: 'Md. Saiful Islam', role: 'cutting', designation_bn: 'কাটিং মাস্টার', designation_en: 'Cutting Master', branch_bn: 'মাদানী নগর (মূল শাখা)', email: 'saiful@demo.bashundhara.test', phone: '01712000002', salary_bdt: 28000, status: 'active', joined_at: '2022-01-15' },
    { id: 'EMP-03', name_bn: 'মো. জাহিদ হাসান', name_en: 'Md. Jahid Hasan', role: 'tailor', designation_bn: 'সিনিয়র দর্জি (ব্লেজার ও কোট)', designation_en: 'Senior Tailor', branch_bn: 'মাদানী নগর (মূল শাখা)', email: 'jahid@demo.bashundhara.test', phone: '01712000003', salary_bdt: 24000, status: 'active', joined_at: '2022-06-01' },
    { id: 'EMP-04', name_bn: 'মো. নাঈম হোসেন', name_en: 'Md. Naim Hossain', role: 'tailor', designation_bn: 'দর্জি (পাঞ্জাবি ও জুব্বা)', designation_en: 'Tailor', branch_bn: 'মাদানী নগর (মূল শাখা)', email: 'naim@demo.bashundhara.test', phone: '01712000004', salary_bdt: 21000, status: 'active', joined_at: '2023-02-20' },
    { id: 'EMP-05', name_bn: 'সুমাইয়া আক্তার', name_en: 'Sumaiya Akter', role: 'cashier', designation_bn: 'ক্যাশিয়ার ও কাউন্টার', designation_en: 'Cashier', branch_bn: 'মাদানী নগর (মূল শাখা)', email: 'sumaiya@demo.bashundhara.test', phone: '01712000005', salary_bdt: 19000, status: 'active', joined_at: '2023-08-05' },
    { id: 'EMP-06', name_bn: 'মো. সোহেল রানা', name_en: 'Md. Sohel Rana', role: 'delivery', designation_bn: 'মান পরীক্ষক ও ডেলিভারি', designation_en: 'QC & Delivery', branch_bn: 'মাদানী নগর (মূল শাখা)', email: 'sohel@demo.bashundhara.test', phone: '01712000006', salary_bdt: 16500, status: 'active', joined_at: '2024-01-10' },
  ];
}

export function buildBankAccountsSeed(): DbBankAccount[] {
  return [
    { id: 'BA-01', name_bn: 'দোকানের নগদ ক্যাশ', name_en: 'Cash Drawer', bank_name: 'Cash in Hand', account_no: 'CASH-MAIN', type: 'cash', opening_balance_bdt: 45000, balance_bdt: 68500, status: 'active' },
    { id: 'BA-02', name_bn: 'ইসলামী ব্যাংক (বিজনেস)', name_en: 'Islami Bank Business', bank_name: 'Islami Bank PLC', account_no: '****-4109', type: 'bank', opening_balance_bdt: 210000, balance_bdt: 284000, status: 'active' },
    { id: 'BA-03', name_bn: 'ডাচ-বাংলা ব্যাংক (চলতি)', name_en: 'DBBL Current', bank_name: 'Dutch-Bangla Bank', account_no: '****-8824', type: 'bank', opening_balance_bdt: 135000, balance_bdt: 162500, status: 'active' },
    { id: 'BA-04', name_bn: 'বিকাশ মার্চেন্ট (সিমুলেশন)', name_en: 'bKash Merchant (Sim)', bank_name: 'bKash', account_no: '01711-00XXXX', type: 'mfs', opening_balance_bdt: 28000, balance_bdt: 46200, status: 'active' },
  ];
}

export function buildInitialOrdersSeed(): DbOrder[] {
  return [
    { id: 'ORD-2001', order_no: 'BT-2001', customer_id: 'C1', garment_id: 'GRM-01', fabric_id: 'FAB-13', color_name_bn: 'পান্না সবুজ', qty: 2, fabric_cost_bdt: 960, tailoring_charge_bdt: 1440, subtotal_bdt: 2400, discount_bdt: 100, tax_bdt: 0, total_bdt: 2300, advance_bdt: 1500, due_bdt: 800, status: 'stitching', assigned_employee_id: 'EMP-04', delivery_date: '2026-12-30', created_at: '2026-12-15' },
    { id: 'ORD-2002', order_no: 'BT-2002', customer_id: 'C1', garment_id: 'GRM-19', fabric_id: 'FAB-02', color_name_bn: 'আইভরি সাদা', qty: 1, fabric_cost_bdt: 380, tailoring_charge_bdt: 570, subtotal_bdt: 950, discount_bdt: 0, tax_bdt: 0, total_bdt: 950, advance_bdt: 950, due_bdt: 0, status: 'delivered', assigned_employee_id: 'EMP-04', delivery_date: '2026-12-18', created_at: '2026-12-08' },
    { id: 'ORD-2003', order_no: 'BT-2003', customer_id: 'C3', garment_id: 'GRM-31', fabric_id: 'FAB-07', color_name_bn: 'নেভি ব্লু', qty: 1, fabric_cost_bdt: 2080, tailoring_charge_bdt: 3120, subtotal_bdt: 5200, discount_bdt: 200, tax_bdt: 0, total_bdt: 5000, advance_bdt: 2000, due_bdt: 3000, status: 'cutting', assigned_employee_id: 'EMP-03', delivery_date: '2027-01-04', created_at: '2026-12-19' },
    { id: 'ORD-2004', order_no: 'BT-2004', customer_id: 'C5', garment_id: 'GRM-49', fabric_id: 'FAB-10', color_name_bn: 'সোনালি', qty: 1, fabric_cost_bdt: 3120, tailoring_charge_bdt: 4680, subtotal_bdt: 7800, discount_bdt: 300, tax_bdt: 0, total_bdt: 7500, advance_bdt: 2500, due_bdt: 5000, status: 'ready', assigned_employee_id: 'EMP-01', delivery_date: '2026-12-28', created_at: '2026-12-10' },
    { id: 'ORD-2005', order_no: 'BT-2005', customer_id: 'C6', garment_id: 'GRM-43', fabric_id: 'FAB-15', color_name_bn: 'মেরুন', qty: 1, fabric_cost_bdt: 960, tailoring_charge_bdt: 1440, subtotal_bdt: 2400, discount_bdt: 0, tax_bdt: 0, total_bdt: 2400, advance_bdt: 400, due_bdt: 2000, status: 'pending_measure', assigned_employee_id: 'EMP-01', delivery_date: '2027-01-06', created_at: '2026-12-21' },
    { id: 'ORD-2006', order_no: 'BT-2006', customer_id: 'C8', garment_id: 'GRM-07', fabric_id: 'FAB-04', color_name_bn: 'চারকোল', qty: 2, fabric_cost_bdt: 1320, tailoring_charge_bdt: 1980, subtotal_bdt: 3300, discount_bdt: 100, tax_bdt: 0, total_bdt: 3200, advance_bdt: 1200, due_bdt: 2000, status: 'qc', assigned_employee_id: 'EMP-06', delivery_date: '2026-12-29', created_at: '2026-12-14' },
    { id: 'ORD-2007', order_no: 'BT-2007', customer_id: 'C9', garment_id: 'GRM-37', fabric_id: 'FAB-08', color_name_bn: 'চারকোল', qty: 2, fabric_cost_bdt: 1160, tailoring_charge_bdt: 1740, subtotal_bdt: 2900, discount_bdt: 100, tax_bdt: 0, total_bdt: 2800, advance_bdt: 2800, due_bdt: 0, status: 'delivered', assigned_employee_id: 'EMP-03', delivery_date: '2026-12-19', created_at: '2026-12-06' },
    { id: 'ORD-2008', order_no: 'BT-2008', customer_id: 'C10', garment_id: 'GRM-25', fabric_id: 'FAB-07', color_name_bn: 'নেভি ব্লু', qty: 2, fabric_cost_bdt: 720, tailoring_charge_bdt: 1080, subtotal_bdt: 1800, discount_bdt: 0, tax_bdt: 0, total_bdt: 1800, advance_bdt: 800, due_bdt: 1000, status: 'stitching', assigned_employee_id: 'EMP-02', delivery_date: '2027-01-02', created_at: '2026-12-20' },
  ];
}

export function buildPurchasesSeed(): DbPurchase[] {
  return [
    { id: 'PUR-01', challan_no: 'CH-1001', supplier_id: 'SUP-01', fabric_id: 'FAB-01', yards: 60, unit_cost_bdt: 420, total_bdt: 25200, paid_bdt: 25200, due_bdt: 0, status: 'paid', date: '2026-11-12', stock_posted: true },
    { id: 'PUR-02', challan_no: 'CH-1002', supplier_id: 'SUP-02', fabric_id: 'FAB-04', yards: 40, unit_cost_bdt: 620, total_bdt: 24800, paid_bdt: 14800, due_bdt: 10000, status: 'partial', date: '2026-11-20', stock_posted: true },
    { id: 'PUR-03', challan_no: 'CH-1003', supplier_id: 'SUP-03', fabric_id: 'FAB-07', yards: 35, unit_cost_bdt: 1080, total_bdt: 37800, paid_bdt: 17800, due_bdt: 20000, status: 'partial', date: '2026-12-01', stock_posted: true },
    { id: 'PUR-04', challan_no: 'CH-1004', supplier_id: 'SUP-04', fabric_id: 'FAB-10', yards: 30, unit_cost_bdt: 940, total_bdt: 28200, paid_bdt: 28200, due_bdt: 0, status: 'paid', date: '2026-12-05', stock_posted: true },
    { id: 'PUR-05', challan_no: 'CH-1005', supplier_id: 'SUP-05', fabric_id: 'FAB-13', yards: 45, unit_cost_bdt: 520, total_bdt: 23400, paid_bdt: 13400, due_bdt: 10000, status: 'partial', date: '2026-12-11', stock_posted: true },
  ];
}

export function buildExpensesSeed(): DbExpense[] {
  return [
    { id: 'EXP-01', category: 'rent', description_bn: 'দোকান ভাড়া (ডিসেম্বর ২০২৬)', account_id: 'BA-02', amount_bdt: 28000, date: '2026-12-02', recorded_by: 'admin' },
    { id: 'EXP-02', category: 'utilities', description_bn: 'বিদ্যুৎ ও ইন্টারনেট বিল', account_id: 'BA-01', amount_bdt: 4800, date: '2026-12-05', recorded_by: 'admin' },
    { id: 'EXP-03', category: 'trims', description_bn: 'বোতাম, চেইন, ফিউজিং ও সুতা ক্রয়', account_id: 'BA-01', amount_bdt: 6200, date: '2026-12-10', recorded_by: 'employee' },
    { id: 'EXP-04', category: 'misc', description_bn: 'দোকানের চা-নাস্তা ও আপ্যায়ন', account_id: 'BA-01', amount_bdt: 1950, date: '2026-12-14', recorded_by: 'employee' },
  ];
}

export function buildBankTransactionsSeed(): DbBankTransaction[] {
  return [
    { id: 'TX-101', date: '2026-12-02', account_id: 'BA-02', type: 'debit', category: 'expense', description_bn: 'দোকান ভাড়া (ডিসেম্বর ২০২৬)', amount_bdt: 28000, ref: 'EXP-01', reconciled: true },
    { id: 'TX-102', date: '2026-12-05', account_id: 'BA-02', type: 'debit', category: 'supplier_payment', description_bn: 'মিরপুর সিল্ক ও ব্রোকেড হাউস CH-1004', amount_bdt: 28200, ref: 'PUR-04', reconciled: true },
    { id: 'TX-103', date: '2026-12-12', account_id: 'BA-03', type: 'credit', category: 'order_payment', description_bn: 'অর্ডার অগ্রিম ও ডেলিভারি বিল আদায়', amount_bdt: 52500, ref: 'ORD-BATCH', reconciled: true },
    { id: 'TX-104', date: '2026-12-18', account_id: 'BA-01', type: 'credit', category: 'order_payment', description_bn: 'কাউন্টার নগদ বিক্রয়', amount_bdt: 18500, ref: 'CASH-W3', reconciled: false },
    { id: 'TX-105', date: '2026-12-20', account_id: 'BA-04', type: 'credit', category: 'order_payment', description_bn: 'বিকাশ মার্চেন্ট সিমুলেটেড অগ্রিম', amount_bdt: 12000, ref: 'SIM-BKASH', reconciled: false },
  ];
}
