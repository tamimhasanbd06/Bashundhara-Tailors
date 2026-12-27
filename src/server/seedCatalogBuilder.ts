/**
 * Normalized, DB-table-named relational seed builder for Bashundhara Fabrics & Tailors (Part 3/5).
 *
 * Guarantees:
 * - 42 separate table JSON datasets under database/seed/*.json
 * - Every single record includes: id, created_at, updated_at, status, version
 * - Referential integrity across all foreign keys (user_id, role_id, customer_id, garment_id, fabric_id, supplier_id, order_id, invoice_id, account_id, etc.)
 * - login.json contains ONLY synthetic non-reversible scrypt placeholder hashes (NEVER plaintext passwords or .env secrets)
 * - Exact garment category counts requested: Shirt: 6, Trousers: 6, Pajama: 5, Blazer: 5, Blazer Trousers: 5, Waistcoat: 5, Panjabi: 6, Jubba: 6, Sherwani: 6 (= 50 garments)
 * - 5 fabric categories, 15 fabrics (3 per category), 75 color variants (5 per fabric)
 * - 10 customers, 5 employees, 1 admin, 5 suppliers, 30 orders, 20 sales invoices (paid/partial/unpaid + overdue/upcoming)
 * - Verified brand details preserved; L05 (home measurement) and "পাইনাদী ডরিক মাদানী টাওয়ার" permanently excluded.
 */

export interface BaseEntityRecord {
  id: string;
  created_at: string;
  updated_at: string;
  status: string;
  version: number;
}

const TS_BASE = '2026-12-01T04:00:00.000Z';
const TS_UPDATE = '2026-12-20T06:00:00.000Z';

function base(id: string, status = 'active', createdAt = TS_BASE, updatedAt = TS_UPDATE): BaseEntityRecord {
  return { id, created_at: createdAt, updated_at: updatedAt, status, version: 1 };
}

function daysOffsetIso(dayOffsetFromDec1: number): string {
  const dt = new Date(Date.parse(TS_BASE) + dayOffsetFromDec1 * 86_400_000);
  return dt.toISOString();
}

function dateOnly(iso: string): string {
  return iso.slice(0, 10);
}

export const SEED_TABLE_NAMES = [
  // Identity / Access (5)
  'users',
  'login',
  'roles',
  'permissions',
  'role_permissions',
  // Customers / Employees (4)
  'customers',
  'customer_addresses',
  'employees',
  'employee_tasks',
  // Garments / Fabrics (8)
  'garment_categories',
  'garments',
  'garment_images',
  'garment_options',
  'fabric_categories',
  'fabrics',
  'fabric_variants',
  'colors',
  // Measurements / Orders / Production (7)
  'measurement_templates',
  'measurement_profiles',
  'orders',
  'order_items',
  'order_status_history',
  'customer_fabrics',
  'work_orders',
  // Sales / Purchases / Inventory / Accounting / Ops (18)
  'sales_invoices',
  'customer_receipts',
  'payments',
  'suppliers',
  'purchase_orders',
  'purchase_receipts',
  'supplier_payments',
  'stock_movements',
  'bank_accounts',
  'bank_transactions',
  'expenses',
  'chart_of_accounts',
  'journal_entries',
  'appointments',
  'contact_messages',
  'notifications',
  'settings',
  'audit_logs',
] as const;

export type SeedTableName = (typeof SEED_TABLE_NAMES)[number];
export type SeedDataset = Record<SeedTableName, BaseEntityRecord[]>;

export function buildAllSeedTables(): SeedDataset {
  // ── 1. Identity / Access ────────────────────────────────────────────────
  const roles = [
    { ...base('ROLE-ADMIN'), code: 'admin', name_bn: 'অ্যাডমিন / স্বত্বাধিকারী', name_en: 'Administrator / Owner', scope: 'full_access' },
    { ...base('ROLE-MASTER'), code: 'master_tailor', name_bn: 'প্রধান মাস্টার টেইলার', name_en: 'Head Master Tailor', scope: 'production_measure' },
    { ...base('ROLE-CUTTER'), code: 'cutting_master', name_bn: 'কাটিং মাস্টার', name_en: 'Cutting Master', scope: 'cutting_stock' },
    { ...base('ROLE-TAILOR'), code: 'tailor', name_bn: 'দর্জি / কারিগর', name_en: 'Tailor', scope: 'assigned_jobs' },
    { ...base('ROLE-CASHIER'), code: 'cashier', name_bn: 'ক্যাশিয়ার ও কাউন্টার', name_en: 'Cashier & Counter', scope: 'orders_billing' },
    { ...base('ROLE-CUSTOMER'), code: 'customer', name_bn: 'গ্রাহক', name_en: 'Customer', scope: 'self_portal' },
  ];

  const permissions = [
    { ...base('PERM-01'), code: 'orders.read', name_bn: 'অর্ডার দেখা', name_en: 'View Orders' },
    { ...base('PERM-02'), code: 'orders.write', name_bn: 'অর্ডার তৈরি ও হালনাগাদ', name_en: 'Create & Update Orders' },
    { ...base('PERM-03'), code: 'measurements.manage', name_bn: 'মাপ সংরক্ষণ ও যাচাই', name_en: 'Manage Measurements' },
    { ...base('PERM-04'), code: 'production.update', name_bn: 'প্রোডাকশন ধাপ পরিবর্তন', name_en: 'Update Production Stage' },
    { ...base('PERM-05'), code: 'inventory.read', name_bn: 'কাপড় ও মজুত দেখা', name_en: 'View Inventory' },
    { ...base('PERM-06'), code: 'inventory.write', name_bn: 'ক্রয় ও স্টক সমন্বয়', name_en: 'Manage Stock & Purchases' },
    { ...base('PERM-07'), code: 'billing.collect', name_bn: 'বিল ও টাকা গ্রহণ', name_en: 'Collect Payments & Invoices' },
    { ...base('PERM-08'), code: 'accounting.manage', name_bn: 'হিসাব, ব্যাংক ও খরচ', name_en: 'Manage Accounting & Bank' },
    { ...base('PERM-09'), code: 'employees.manage', name_bn: 'কর্মী ও ভূমিকা ব্যবস্থাপনা', name_en: 'Manage Employees & Roles' },
    { ...base('PERM-10'), code: 'reports.view', name_bn: 'রিপোর্ট ও P&L দেখা', name_en: 'View Financial Reports' },
    { ...base('PERM-11'), code: 'audit.view', name_bn: 'অডিট লগ দেখা', name_en: 'View Audit Logs' },
    { ...base('PERM-12'), code: 'portal.self', name_bn: 'নিজের অর্ডার ও মাপ দেখা', name_en: 'Access Own Portal' },
  ];

  const rolePermMap: Record<string, string[]> = {
    'ROLE-ADMIN': permissions.map((p) => p.id),
    'ROLE-MASTER': ['PERM-01', 'PERM-02', 'PERM-03', 'PERM-04', 'PERM-05'],
    'ROLE-CUTTER': ['PERM-01', 'PERM-03', 'PERM-04', 'PERM-05'],
    'ROLE-TAILOR': ['PERM-01', 'PERM-04'],
    'ROLE-CASHIER': ['PERM-01', 'PERM-02', 'PERM-05', 'PERM-07'],
    'ROLE-CUSTOMER': ['PERM-12'],
  };

  let rpSeq = 1;
  const role_permissions = Object.entries(rolePermMap).flatMap(([role_id, permIds]) =>
    permIds.map((permission_id) => ({
      ...base(`RP-${String(rpSeq++).padStart(3, '0')}`),
      role_id,
      permission_id,
    })),
  );

  // 1 Admin + 5 Employees + 10 Customers = 16 users
  const customerPeople = [
    ['C1', 'আব্দুল্লাহ আল মামুন', 'Abdullah Al Mamun', '01711000003', 'abdullah.c1@demo.bashundhara.test', 'regular', 'মাদানী নগর, ৩ নম্বর ওয়ার্ড, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ'],
    ['C2', 'তানভীর আহমেদ', 'Tanvir Ahmed', '01711220002', 'tanvir.c2@demo.bashundhara.test', 'new', 'সাইনবোর্ড এলাকা, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ'],
    ['C3', 'মো. রাফিকুল ইসলাম', 'Md. Rafiqul Islam', '01711220003', 'rafiq.c3@demo.bashundhara.test', 'vip', 'চিটাগাং রোড, নারায়ণগঞ্জ'],
    ['C4', 'কামরুল হাসান', 'Kamrul Hasan', '01711220004', 'kamrul.c4@demo.bashundhara.test', 'regular', 'শিমরাইল, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ'],
    ['C5', 'মাহমুদুল হক', 'Mahmudul Haque', '01711220005', 'mahmud.c5@demo.bashundhara.test', 'vip', 'মৌচাক, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ'],
    ['C6', 'সাজ্জাদ হোসেন', 'Sajjad Hossain', '01711220006', 'sajjad.c6@demo.bashundhara.test', 'regular', 'কাঁচপুর, সোনারগাঁও, নারায়ণগঞ্জ'],
    ['C7', 'নাজমুল করিম', 'Nazmul Karim', '01711220007', 'nazmul.c7@demo.bashundhara.test', 'new', 'আদমজী নগর, সিদ্ধিরগঞ্জ'],
    ['C8', 'ইমরান চৌধুরী', 'Imran Chowdhury', '01711220008', 'imran.c8@demo.bashundhara.test', 'vip', 'চাষাড়া, নারায়ণগঞ্জ'],
    ['C9', 'ফারহান রহমান', 'Farhan Rahman', '01711220009', 'farhan.c9@demo.bashundhara.test', 'regular', 'ডেমরা স্টাফ কোয়ার্টার, ঢাকা'],
    ['C10', 'আরিফুল ইসলাম', 'Ariful Islam', '01711220010', 'ariful.c10@demo.bashundhara.test', 'regular', 'যাত্রাবাড়ী, ঢাকা'],
  ] as const;

  const employeePeople = [
    ['EMP-01', 'মো. রফিকুল মাস্টার', 'Md. Rafiqul Master', 'ROLE-MASTER', 'প্রধান মাস্টার টেইলার', 'Head Master Tailor', '01711000002', 'rafiq.master@demo.bashundhara.test', 38000, '2021-03-10'],
    ['EMP-02', 'মো. সাইফুল ইসলাম', 'Md. Saiful Islam', 'ROLE-CUTTER', 'কাটিং মাস্টার', 'Cutting Master', '01712000002', 'saiful@demo.bashundhara.test', 28000, '2022-01-15'],
    ['EMP-03', 'মো. জাহিদ হাসান', 'Md. Jahid Hasan', 'ROLE-TAILOR', 'সিনিয়র দর্জি (ব্লেজার ও কোট)', 'Senior Tailor', '01712000003', 'jahid@demo.bashundhara.test', 24000, '2022-06-01'],
    ['EMP-04', 'মো. নাঈম হোসেন', 'Md. Naim Hossain', 'ROLE-TAILOR', 'দর্জি (পাঞ্জাবি ও জুব্বা)', 'Tailor', '01712000004', 'naim@demo.bashundhara.test', 21000, '2023-02-20'],
    ['EMP-05', 'সুমাইয়া আক্তার', 'Sumaiya Akter', 'ROLE-CASHIER', 'ক্যাশিয়ার ও কাউন্টার', 'Cashier', '01712000005', 'sumaiya@demo.bashundhara.test', 19000, '2023-08-05'],
  ] as const;

  const users = [
    {
      ...base('USR-ADMIN'),
      role_id: 'ROLE-ADMIN',
      full_name_bn: 'মো. জসিম উদ্দিন (তালিকাভুক্ত/যাচাইসাপেক্ষ)',
      full_name_en: 'Store Administrator (Verification Pending)',
      email: 'admin@demo.bashundhara.test',
      phone: '01711000001',
      account_type: 'admin',
    },
    ...employeePeople.map(([empId, nameBn, nameEn, roleId, , , phone, email]) => ({
      ...base(`USR-${empId}`),
      role_id: roleId,
      full_name_bn: nameBn,
      full_name_en: nameEn,
      email,
      phone,
      account_type: 'employee',
    })),
    ...customerPeople.map(([custId, nameBn, nameEn, phone, email]) => ({
      ...base(`USR-${custId}`),
      role_id: 'ROLE-CUSTOMER',
      full_name_bn: nameBn,
      full_name_en: nameEn,
      email,
      phone,
      account_type: 'customer',
    })),
  ];

  // Synthetic non-reversible placeholder records ONLY — zero plaintext passwords, zero .env secrets.
  const login = users.map((u, idx) => ({
    ...base(`LGN-${String(idx + 1).padStart(3, '0')}`, 'seed_placeholder'),
    user_id: u.id,
    identifier_email: u.email,
    identifier_phone: u.phone,
    role_id: u.role_id,
    hash_algorithm: 'scrypt',
    password_salt: `synthetic_salt_replace_on_provision_${String(idx + 1).padStart(2, '0')}`,
    password_hash: 'DISABLED_SYNTHETIC_SEED_HASH__PROVISION_VIA_SERVER_AUTH_ONLY',
    mfa_enabled: false,
    failed_attempts: 0,
    is_demo_seed_only: true,
    note_bn: 'প্লেইনটেক্সট পাসওয়ার্ড সংরক্ষিত নয়; সার্ভার-সাইড server-data/login.json দিয়ে অথেনটিকেশন পরিচালিত হয়।',
  }));

  // ── 2. Customers & Employees ────────────────────────────────────────────
  const customers = customerPeople.map(([id, name_bn, name_en, phone, email, tier], idx) => ({
    ...base(id, 'active', daysOffsetIso(-60 + idx * 3)),
    user_id: `USR-${id}`,
    customer_code: `BT-C${String(idx + 1).padStart(3, '0')}`,
    name_bn,
    name_en,
    phone,
    email,
    tier,
    preferred_locale: idx % 4 === 0 ? 'en' : 'bn',
    notes_bn: tier === 'vip' ? 'নিয়মিত VIP গ্রাহক; ফিটিংয়ে বিশেষ যত্ন আবশ্যক।' : 'নিয়মিত গ্রাহক।',
  }));

  const customer_addresses = customerPeople.map(([id, , , phone, , , address_bn], idx) => ({
    ...base(`ADDR-${String(idx + 1).padStart(2, '0')}`),
    customer_id: id,
    label_bn: 'মূল ঠিকানা',
    label_en: 'Primary Address',
    address_line_bn: address_bn,
    city_bn: idx >= 8 ? 'ঢাকা' : 'নারায়ণগঞ্জ',
    postal_code: idx >= 8 ? '1360' : '1430',
    phone,
    is_default: true,
  }));

  const employees = employeePeople.map(([id, name_bn, name_en, role_id, designation_bn, designation_en, phone, email, salary_bdt, joined_at]) => ({
    ...base(id),
    user_id: `USR-${id}`,
    role_id,
    name_bn,
    name_en,
    designation_bn,
    designation_en,
    branch_bn: 'মাদানী নগর (৩ নম্বর ওয়ার্ড, সিদ্ধিরগঞ্জ)',
    phone,
    email,
    salary_bdt,
    joined_at,
  }));

  // ── 3. Colors, Fabrics & Garments ───────────────────────────────────────
  const colors = [
    { ...base('CLR-01'), code: 'EMR', name_bn: 'পান্না সবুজ', name_en: 'Emerald Green', hex: '#184936', swatch_image_url: '/assets/fabrics/01-emerald-egyptian-cotton.svg' },
    { ...base('CLR-02'), code: 'IVR', name_bn: 'আইভরি সাদা', name_en: 'Ivory White', hex: '#EFE9DC', swatch_image_url: '/assets/fabrics/02-ivory-belgian-linen.svg' },
    { ...base('CLR-03'), code: 'NVY', name_bn: 'নেভি ব্লু', name_en: 'Royal Navy', hex: '#1C2E4A', swatch_image_url: '/assets/fabrics/03-royal-navy-oxford.svg' },
    { ...base('CLR-04'), code: 'GLD', name_bn: 'সোনালি', name_en: 'Warm Gold', hex: '#B89B63', swatch_image_url: '/assets/fabrics/04-gold-mulberry-silk.svg' },
    { ...base('CLR-05'), code: 'MRN', name_bn: 'মেরুন', name_en: 'Deep Maroon', hex: '#5B1B29', swatch_image_url: '/assets/fabrics/05-maroon-velvet.svg' },
    { ...base('CLR-06'), code: 'CHR', name_bn: 'চারকোল', name_en: 'Charcoal', hex: '#2F3438', swatch_image_url: '/assets/fabrics/07-charcoal-merino-wool.svg' },
    { ...base('CLR-07'), code: 'SGE', name_bn: 'সেজ সবুজ', name_en: 'Sage Green', hex: '#7A8C7D', swatch_image_url: '/assets/fabrics/08-sage-jamdani-weave.svg' },
    { ...base('CLR-08'), code: 'CRM', name_bn: 'ক্রিম খাদি', name_en: 'Cream Khadi', hex: '#E5D8C1', swatch_image_url: '/assets/fabrics/09-cream-khadi-slub.svg' },
    { ...base('CLR-09'), code: 'OLV', name_bn: 'অলিভ', name_en: 'Olive Twill', hex: '#556145', swatch_image_url: '/assets/fabrics/12-olive-cotton-twill.svg' },
    { ...base('CLR-10'), code: 'SND', name_bn: 'বালি বেইজ', name_en: 'Sand Beige', hex: '#D6C4A5', swatch_image_url: '/assets/fabrics/14-sand-linen-herringbone.svg' },
  ];

  const suppliers = [
    { ...base('SUP-01'), name_bn: 'ইসলামপুর কটন হাউস', name_en: 'Islampur Cotton House', contact_person: 'হাজী মো. করিম', phone: '01819001101', location_bn: 'ইসলামপুর, ঢাকা', total_billed_bdt: 145000, total_paid_bdt: 115000, due_bdt: 30000 },
    { ...base('SUP-02'), name_bn: 'নারায়ণগঞ্জ লিনেন ট্রেডার্স', name_en: 'Narayanganj Linen Traders', contact_person: 'মো. আনোয়ার হোসেন', phone: '01819001102', location_bn: 'টানবাজার, নারায়ণগঞ্জ', total_billed_bdt: 98000, total_paid_bdt: 78000, due_bdt: 20000 },
    { ...base('SUP-03'), name_bn: 'রয়্যাল সুটিং মিলস', name_en: 'Royal Suiting Mills', contact_person: 'মিজানুর রহমান', phone: '01819001103', location_bn: 'গুলিস্তান, ঢাকা', total_billed_bdt: 168000, total_paid_bdt: 128000, due_bdt: 40000 },
    { ...base('SUP-04'), name_bn: 'মিরপুর সিল্ক ও ব্রোকেড হাউস', name_en: 'Mirpur Silk & Brocade House', contact_person: 'তারেক মাহমুদ', phone: '01819001104', location_bn: 'মিরপুর, ঢাকা', total_billed_bdt: 122000, total_paid_bdt: 122000, due_bdt: 0 },
    { ...base('SUP-05'), name_bn: 'সিদ্ধিরগঞ্জ ফেব্রিক সাপ্লাই', name_en: 'Siddhirganj Fabric Supply', contact_person: 'নূরুল আমিন', phone: '01819001105', location_bn: 'চিটাগাং রোড, নারায়ণগঞ্জ', total_billed_bdt: 84000, total_paid_bdt: 64000, due_bdt: 20000 },
  ];

  // 5 Fabric Categories: Cotton, Linen, Suiting/Wool Blend, Silk/Silk Blend, Jacquard/Brocade
  const fabric_categories = [
    { ...base('FC-01'), slug: 'cotton', name_bn: 'সুতি (Cotton)', name_en: 'Cotton' },
    { ...base('FC-02'), slug: 'linen', name_bn: 'লিনেন (Linen)', name_en: 'Linen' },
    { ...base('FC-03'), slug: 'suiting_wool', name_bn: 'সুটিং / উল ব্লেন্ড', name_en: 'Suiting / Wool Blend' },
    { ...base('FC-04'), slug: 'silk_blend', name_bn: 'সিল্ক / সিল্ক ব্লেন্ড', name_en: 'Silk / Silk Blend' },
    { ...base('FC-05'), slug: 'jacquard_brocade', name_bn: 'জ্যাকার্ড / ব্রোকেড', name_en: 'Jacquard / Brocade' },
  ];

  const fabricDefs: ReadonlyArray<{
    category_id: string;
    supplier_id: string;
    items: ReadonlyArray<[string, string, string, string, number, number, number, string]>;
  }> = [
    {
      category_id: 'FC-01',
      supplier_id: 'SUP-01',
      items: [
        ['মিশরীয় সুতি (Egyptian Cotton)', 'Egyptian Cotton', 'আরামদায়ক ও শ্বাসপ্রশ্বাসযোগ্য উচ্চমানের সুতি কাপড়।', 'Breathable premium long-staple Egyptian cotton weave.', 130, 420, 650, '/assets/fabrics/01-emerald-egyptian-cotton.svg'],
        ['কমবেড অক্সফোর্ড কটন', 'Combed Oxford Cotton', 'অফিস ও ফরমাল শার্টের জন্য মসৃণ ও টেকসই অক্সফোর্ড বুনন।', 'Crisp combed Oxford cotton ideal for dress shirts.', 145, 380, 580, '/assets/fabrics/03-royal-navy-oxford.svg'],
        ['ইজি-কেয়ার কটন টুইল', 'Easy-Care Cotton Twill', 'ভাঁজ কম পড়া দৈনন্দিন ব্যবহারের টুইল কটন।', 'Low-crease everyday cotton twill for trousers and shirts.', 165, 350, 540, '/assets/fabrics/12-olive-cotton-twill.svg'],
      ],
    },
    {
      category_id: 'FC-02',
      supplier_id: 'SUP-02',
      items: [
        ['বেলজিয়ান পিওর লিনেন', 'Belgian Pure Linen', 'গরমের জন্য শীতল ও আভিজাত্যপূর্ণ বিশুদ্ধ লিনেন।', 'Cool pure Belgian linen with refined drape.', 155, 620, 950, '/assets/fabrics/02-ivory-belgian-linen.svg'],
        ['হেরিংবোন স্যান্ড লিনেন', 'Herringbone Sand Linen', 'সূক্ষ্ম হেরিংবোন প্যাটার্নের সামার লিনেন।', 'Subtle herringbone weave summer linen.', 165, 640, 980, '/assets/fabrics/14-sand-linen-herringbone.svg'],
        ['খাদি স্লাব লিনেন', 'Khadi Slub Linen', 'দেশি ঐতিহ্য ও আধুনিক ফিনিশের খাদি স্লাব লিনেন।', 'Artisan slub texture khadi-linen blend.', 140, 480, 740, '/assets/fabrics/09-cream-khadi-slub.svg'],
      ],
    },
    {
      category_id: 'FC-03',
      supplier_id: 'SUP-03',
      items: [
        ['মেরিনো উল ব্লেজার সুটিং', 'Merino Wool Blazer Suiting', 'ব্লেজার ও ফরমাল স্যুটের জন্য প্রিমিয়াম উল ব্লেন্ড।', 'Structured Merino wool blend for tailored blazers.', 290, 1080, 1650, '/assets/fabrics/07-charcoal-merino-wool.svg'],
        ['ফরমাল ব্ল্যাক সার্জ', 'Formal Black Serge', 'ব্লেজার প্যান্ট ও অফিস ট্রাউজারের জন্য টেকসই সার্জ।', 'Durable worsted serge suiting for formal trousers.', 270, 860, 1320, '/assets/fabrics/23-black-suiting-serge.svg'],
        ['উইন্টার স্লেট টুইড', 'Winter Slate Tweed', 'শীতকালীন কোট ও ব্লেজারের জন্য ভারী টুইড সুটিং।', 'Textured winter tweed suiting for coats and jackets.', 320, 1140, 1750, '/assets/fabrics/17-slate-wool-tweed.svg'],
      ],
    },
    {
      category_id: 'FC-04',
      supplier_id: 'SUP-04',
      items: [
        ['মালবেরি গোল্ড সিল্ক', 'Mulberry Gold Silk', 'উৎসবের পাঞ্জাবি ও কোটির জন্য উজ্জ্বল মালবেরি সিল্ক।', 'Lustrous mulberry silk ideal for festive menswear.', 120, 940, 1450, '/assets/fabrics/04-gold-mulberry-silk.svg'],
        ['কপার র সিল্ক ব্লেন্ড', 'Copper Raw Silk Blend', 'সহজ ফিনিশিং ও আভিজাত্যময় র সিল্ক ব্লেন্ড।', 'Textured raw silk blend with subtle metallic sheen.', 150, 790, 1240, '/assets/fabrics/22-copper-raw-silk.svg'],
        ['আর্ট সিল্ক শ্যাম্পেইন', 'Champagne Art Silk', 'নরম ও আরামদায়ক শ্যাম্পেইন আর্ট সিল্ক।', 'Soft champagne art-silk blend for occasion wear.', 130, 680, 1050, '/assets/fabrics/24-champagne-jamdani-silk.svg'],
      ],
    },
    {
      category_id: 'FC-05',
      supplier_id: 'SUP-05',
      items: [
        ['বেনারসি জ্যাকার্ড ব্রোকেড', 'Banarasi Jacquard Brocade', 'শেরওয়ানি ও উৎসব কোটির জন্য কারুকার্যময় ব্রোকেড।', 'Woven Banarasi brocade suited for sherwani and waistcoats.', 210, 1180, 1820, '/assets/fabrics/16-burgundy-banarasi-motif.svg'],
        ['অ্যান্টিক জ্যাকার্ড মোটিফ', 'Antique Jacquard Motif', 'ঐতিহ্যবাহী নকশায় তৈরি জ্যাকার্ড ফেব্রিক।', 'Classic woven jacquard fabric with heirloom motifs.', 230, 1120, 1740, '/assets/fabrics/10-antique-brocade-jacquard.svg'],
        ['রয়্যাল ভেলভেট ব্রোকেড', 'Royal Velvet Brocade', 'বর ও বিশেষ অনুষ্ঠানের জন্য রাজকীয় ভেলভেট ব্রোকেড।', 'Plush velvet brocade crafted for ceremonial sherwanis.', 310, 1220, 1880, '/assets/fabrics/26-editorial-velvet-brocade.jpg'],
      ],
    },
  ];

  const fabrics: Array<BaseEntityRecord & Record<string, unknown>> = [];
  const fabric_variants: Array<BaseEntityRecord & Record<string, unknown>> = [];
  let fabIdx = 1;
  for (const grp of fabricDefs) {
    for (const [name_bn, name_en, description_bn, description_en, gsm, cost, price, image_url] of grp.items) {
      const fabId = `FAB-${String(fabIdx).padStart(2, '0')}`;
      let totalStock = 0;
      for (let ci = 0; ci < 5; ci++) {
        const color = colors[(fabIdx + ci) % colors.length];
        const variantStock = 12 + ((fabIdx * 3 + ci * 5) % 24);
        totalStock += variantStock;
        fabric_variants.push({
          ...base(`${fabId}-V${ci + 1}`),
          fabric_id: fabId,
          color_id: color.id,
          sku: `BT-FV-${String(fabIdx).padStart(2, '0')}-${color.code}`,
          name_bn: `${name_bn} — ${color.name_bn}`,
          name_en: `${name_en} — ${color.name_en}`,
          swatch_hex: color.hex,
          image_url: color.swatch_image_url,
          stock_yards: variantStock,
          price_per_yard_bdt: price,
        });
      }
      fabrics.push({
        ...base(fabId),
        sku: `BT-FB-${String(fabIdx).padStart(2, '0')}`,
        category_id: grp.category_id,
        supplier_id: grp.supplier_id,
        name_bn,
        name_en,
        description_bn,
        description_en,
        gsm,
        cost_per_yard_bdt: cost,
        price_per_yard_bdt: price,
        stock_yards: totalStock,
        image_url,
      });
      fabIdx += 1;
    }
  }

  // Exact Part 3/5 garment distribution: 6+6+5+5+5+5+6+6+6 = 50 garments
  const garmentCategoryDefs: ReadonlyArray<{
    id: string;
    slug: string;
    prefix: string;
    name_bn: string;
    name_en: string;
    default_fabric_id: string;
    yards: number;
    baseTailoring: number;
    baseFabricCost: number;
    image_url: string;
    alt_image_url: string;
    measurement_keys: string[];
    options: ReadonlyArray<[string, string, string[]]>;
    items: ReadonlyArray<[string, string]>;
  }> = [
    {
      id: 'GC-01', slug: 'shirt', prefix: 'SHT', name_bn: 'শার্ট', name_en: 'Shirt',
      default_fabric_id: 'FAB-02', yards: 1.75, baseTailoring: 580, baseFabricCost: 660,
      image_url: '/assets/tailoring/shirt-white-bespoke.jpg', alt_image_url: '/assets/tailoring/fabric-oxford-navy.svg',
      measurement_keys: ['length', 'chest', 'waist', 'shoulder', 'sleeve', 'collar', 'cuff'],
      options: [['collar_style', 'কলার ধরন', ['Spread', 'Button-Down', 'Mandarin']], ['cuff_style', 'কাফ ধরন', ['Single', 'French']]],
      items: [
        ['সাদা অক্সফোর্ড ফরমাল শার্ট', 'White Oxford Dress Shirt'],
        ['আকাশি অফিস শার্ট', 'Sky Blue Office Shirt'],
        ['স্লিম ফিট লিনেন শার্ট', 'Slim Fit Linen Shirt'],
        ['নেভি ক্যাজুয়াল শার্ট', 'Navy Casual Shirt'],
        ['ফ্রেঞ্চ কাফ পার্টি শার্ট', 'French Cuff Party Shirt'],
        ['মান্ডারিন কলার শার্ট', 'Mandarin Collar Shirt'],
      ],
    },
    {
      id: 'GC-02', slug: 'trousers', prefix: 'TRS', name_bn: 'প্যান্ট / ট্রাউজার্স', name_en: 'Trousers',
      default_fabric_id: 'FAB-03', yards: 1.35, baseTailoring: 620, baseFabricCost: 540,
      image_url: '/assets/tailoring/garment-formal-trouser.svg', alt_image_url: '/assets/fabrics/23-black-suiting-serge.svg',
      measurement_keys: ['length', 'waist', 'hip', 'thigh', 'knee', 'bottom'],
      options: [['pleat', 'প্লিট', ['Flat Front', 'Single Pleat', 'Double Pleat']], ['fit', 'ফিট', ['Regular', 'Slim']]],
      items: [
        ['ক্লাসিক ফরমাল প্যান্ট', 'Classic Formal Trousers'],
        ['স্লিম ফিট অফিস ট্রাউজার', 'Slim Fit Office Trousers'],
        ['প্লিটেড চিনো প্যান্ট', 'Pleated Chino Trousers'],
        ['চারকোল উল ট্রাউজার', 'Charcoal Wool Trousers'],
        ['ডাবল প্লিট গাবাডিন প্যান্ট', 'Double Pleat Gabardine Trousers'],
        ['সাইড-ট্যাব টেইলার্ড প্যান্ট', 'Side-Tab Tailored Trousers'],
      ],
    },
    {
      id: 'GC-03', slug: 'pajama', prefix: 'PAJ', name_bn: 'পায়জামা', name_en: 'Pajama',
      default_fabric_id: 'FAB-01', yards: 2.0, baseTailoring: 350, baseFabricCost: 480,
      image_url: '/assets/tailoring/pajama-ivory-linen.jpg', alt_image_url: '/assets/tailoring/fabric-linen-ivory.svg',
      measurement_keys: ['length', 'waist', 'hip', 'thigh', 'bottom'],
      options: [['cut', 'কাট', ['Straight', 'Aligarh', 'Churidar']]],
      items: [
        ['সুতি সাদা পায়জামা', 'White Cotton Pajama'],
        ['আলিগড় কাটিং পায়জামা', 'Aligarh Cut Pajama'],
        ['লিনেন আরামদায়ক পায়জামা', 'Relaxed Linen Pajama'],
        ['চুড়িদার পায়জামা', 'Churidar Pajama'],
        ['পকেটযুক্ত টেইলার্ড পায়জামা', 'Pocket Tailored Pajama'],
      ],
    },
    {
      id: 'GC-04', slug: 'blazer', prefix: 'BLZ', name_bn: 'ব্লেজার', name_en: 'Blazer',
      default_fabric_id: 'FAB-07', yards: 2.25, baseTailoring: 3200, baseFabricCost: 2450,
      image_url: '/assets/tailoring/suit-navy-blazer.jpg', alt_image_url: '/assets/fabrics/07-charcoal-merino-wool.svg',
      measurement_keys: ['length', 'chest', 'waist', 'shoulder', 'sleeve', 'hip'],
      options: [['lapel', 'ল্যাপেল', ['Notch', 'Peak', 'Shawl']], ['button', 'বোতাম', ['2-Button', 'Double-Breasted']]],
      items: [
        ['নেভি সিঙ্গেল ব্রেস্ট ব্লেজার', 'Navy Single-Breasted Blazer'],
        ['চারকোল মেরিনো ব্লেজার', 'Charcoal Merino Blazer'],
        ['ডাবল ব্রেস্টেড ব্লেজার', 'Double-Breasted Blazer'],
        ['পার্টি ভেলভেট ব্লেজার', 'Party Velvet Blazer'],
        ['উইন্টার টুইড ব্লেজার', 'Winter Tweed Blazer'],
      ],
    },
    {
      id: 'GC-05', slug: 'blazer_trousers', prefix: 'BLT', name_bn: 'ব্লেজারের প্যান্ট', name_en: 'Blazer Trousers',
      default_fabric_id: 'FAB-08', yards: 1.4, baseTailoring: 820, baseFabricCost: 1180,
      image_url: '/assets/tailoring/garment-formal-trouser.svg', alt_image_url: '/assets/fabrics/17-slate-wool-tweed.svg',
      measurement_keys: ['length', 'waist', 'hip', 'thigh', 'knee', 'bottom'],
      options: [['rise', 'ওয়েস্ট রাইজ', ['Mid Rise', 'High Rise']]],
      items: [
        ['ম্যাচিং নেভি ব্লেজার প্যান্ট', 'Matching Navy Blazer Trousers'],
        ['স্লিম ক্রিজ চারকোল প্যান্ট', 'Slim Crease Charcoal Blazer Trousers'],
        ['উলেন সার্জ ব্লেজার প্যান্ট', 'Wool Serge Blazer Trousers'],
        ['হাই ওয়েস্ট ব্লেজার প্যান্ট', 'High-Waist Blazer Trousers'],
        ['জেট ব্ল্যাক ব্লেজার প্যান্ট', 'Jet Black Blazer Trousers'],
      ],
    },
    {
      id: 'GC-06', slug: 'waistcoat', prefix: 'WST', name_bn: 'কোটি / ওয়েস্টকোট', name_en: 'Waistcoat',
      default_fabric_id: 'FAB-13', yards: 1.5, baseTailoring: 1350, baseFabricCost: 1250,
      image_url: '/assets/tailoring/garment-kabli-set.svg', alt_image_url: '/assets/fabrics/16-burgundy-banarasi-motif.svg',
      measurement_keys: ['length', 'chest', 'waist', 'shoulder'],
      options: [['neck', 'গলা/কলার', ['Band Collar', 'V-Neck']]],
      items: [
        ['মেরুন ভেলভেট নেহরু কোটি', 'Maroon Velvet Nehru Waistcoat'],
        ['ফরেস্ট গ্রিন জ্যাকার্ড কোটি', 'Forest Jacquard Waistcoat'],
        ['গোল্ড ব্রোকেড উৎসব কোটি', 'Gold Brocade Festive Waistcoat'],
        ['নেভি প্রিন্স কোটি', 'Navy Prince Waistcoat'],
        ['কালো ক্লাসিক ওয়েস্টকোট', 'Black Classic Waistcoat'],
      ],
    },
    {
      id: 'GC-07', slug: 'panjabi', prefix: 'PNJ', name_bn: 'পাঞ্জাবি', name_en: 'Panjabi',
      default_fabric_id: 'FAB-01', yards: 2.5, baseTailoring: 650, baseFabricCost: 920,
      image_url: '/assets/tailoring/panjabi-forest-cotton.jpg', alt_image_url: '/assets/fabrics/25-editorial-jamdani-emerald.jpg',
      measurement_keys: ['length', 'chest', 'waist', 'shoulder', 'sleeve', 'collar'],
      options: [['placket', 'প্লাকেট', ['Open', 'Hidden']], ['fit', 'ফিট', ['Classic', 'Slim']]],
      items: [
        ['ক্লাসিক পান্না পাঞ্জাবি', 'Classic Emerald Panjabi'],
        ['ঈদ জামদানি পাঞ্জাবি', 'Eid Jamdani Panjabi'],
        ['স্লিম ফিট সুতি পাঞ্জাবি', 'Slim Fit Cotton Panjabi'],
        ['এমব্রয়ডারি ব্যান্ড কলার পাঞ্জাবি', 'Embroidered Collar Panjabi'],
        ['খাদি লিনেন পাঞ্জাবি', 'Khadi Linen Panjabi'],
        ['কাবলি কাট পাঞ্জাবি', 'Kabli Cut Panjabi'],
      ],
    },
    {
      id: 'GC-08', slug: 'jubba', prefix: 'JUB', name_bn: 'জুব্বা', name_en: 'Jubba',
      default_fabric_id: 'FAB-04', yards: 3.5, baseTailoring: 950, baseFabricCost: 1380,
      image_url: '/assets/tailoring/jubba-charcoal-tailored.jpg', alt_image_url: '/assets/fabrics/02-ivory-belgian-linen.svg',
      measurement_keys: ['length', 'chest', 'waist', 'shoulder', 'sleeve', 'collar'],
      options: [['pocket', 'পকেট', ['Side Pockets', 'Chest + Side']]],
      items: [
        ['আইভরি ক্লাসিক জুব্বা', 'Ivory Classic Jubba'],
        ['চারকোল অ্যারাবিক জুব্বা', 'Charcoal Arabic Jubba'],
        ['মরক্কান কাট জুব্বা', 'Moroccan Cut Jubba'],
        ['গোপন প্লাকেট লিনেন জুব্বা', 'Hidden Placket Linen Jubba'],
        ['জুমা স্পেশাল জুব্বা', 'Friday Special Jubba'],
        ['কটন-সিল্ক প্রিমিয়াম জুব্বা', 'Cotton-Silk Premium Jubba'],
      ],
    },
    {
      id: 'GC-09', slug: 'sherwani', prefix: 'SHW', name_bn: 'শেরওয়ানি', name_en: 'Sherwani',
      default_fabric_id: 'FAB-15', yards: 3.25, baseTailoring: 4500, baseFabricCost: 3900,
      image_url: '/assets/fabrics/26-editorial-velvet-brocade.jpg', alt_image_url: '/assets/fabrics/10-antique-brocade-jacquard.svg',
      measurement_keys: ['length', 'chest', 'waist', 'shoulder', 'sleeve', 'collar', 'hip'],
      options: [['embroidery', 'কাজ', ['Minimal', 'Zari Motif', 'Heavy Bridal']], ['lining', 'লাইনিং', ['Silk Satin', 'Cotton Breathable']]],
      items: [
        ['রাজকীয় আইভরি শেরওয়ানি', 'Royal Ivory Sherwani'],
        ['মেরুন ভেলভেট বর শেরওয়ানি', 'Maroon Velvet Groom Sherwani'],
        ['গোল্ড জ্যাকার্ড শেরওয়ানি', 'Gold Jacquard Sherwani'],
        ['পান্না এমব্রয়ডারি শেরওয়ানি', 'Emerald Embroidered Sherwani'],
        ['শ্যাম্পেইন আর্ট সিল্ক শেরওয়ানি', 'Champagne Art-Silk Sherwani'],
        ['আধুনিক আচকান শেরওয়ানি', 'Modern Achkan Sherwani'],
      ],
    },
  ];

  const garment_categories = garmentCategoryDefs.map((c) => ({
    ...base(c.id),
    slug: c.slug,
    name_bn: c.name_bn,
    name_en: c.name_en,
    item_count: c.items.length,
    default_yards_required: c.yards,
  }));

  const garments: Array<BaseEntityRecord & Record<string, unknown>> = [];
  const garment_images: Array<BaseEntityRecord & Record<string, unknown>> = [];
  const garment_options: Array<BaseEntityRecord & Record<string, unknown>> = [];
  let gIdx = 1;
  let giIdx = 1;
  let goIdx = 1;

  for (const cat of garmentCategoryDefs) {
    cat.items.forEach(([name_bn, name_en], idx) => {
      const gid = `GRM-${String(gIdx).padStart(2, '0')}`;
      const tailoring_charge_bdt = cat.baseTailoring + idx * 120;
      const fabric_cost_bdt = cat.baseFabricCost + idx * 150;
      const total_price_bdt = tailoring_charge_bdt + fabric_cost_bdt;
      garments.push({
        ...base(gid),
        sku: `BT-${cat.prefix}-${String(idx + 1).padStart(2, '0')}`,
        category_id: cat.id,
        category_slug: cat.slug,
        name_bn,
        name_en,
        description_bn: `${name_bn} — গ্রাহকের নিখুঁত মাপে, মজবুত সেলাই ও মানসম্মত ফিনিশিংসহ প্রস্তুত।`,
        description_en: `${name_en} crafted to exact customer measurements with crisp tailoring finish.`,
        default_fabric_id: cat.default_fabric_id,
        yards_required: cat.yards,
        tailoring_charge_bdt,
        fabric_cost_bdt,
        price_bdt: total_price_bdt,
        image_url: cat.image_url,
        measurement_template_id: `MT-${cat.prefix}`,
      });
      garment_images.push(
        {
          ...base(`GI-${String(giIdx++).padStart(3, '0')}`),
          garment_id: gid,
          url: cat.image_url,
          alt_bn: `${name_bn} — মূল ছবি`,
          alt_en: `${name_en} — Primary view`,
          sort_order: 1,
          is_primary: true,
        },
        {
          ...base(`GI-${String(giIdx++).padStart(3, '0')}`),
          garment_id: gid,
          url: cat.alt_image_url,
          alt_bn: `${name_bn} — কাপড়ের টেক্সচার`,
          alt_en: `${name_en} — Fabric weave detail`,
          sort_order: 2,
          is_primary: false,
        },
      );
      for (const [optKey, labelBn, values] of cat.options) {
        garment_options.push({
          ...base(`GO-${String(goIdx++).padStart(3, '0')}`),
          garment_id: gid,
          option_key: optKey,
          label_bn: labelBn,
          values,
          default_value: values[0],
        });
      }
      gIdx += 1;
    });
  }

  // ── 4. Measurements, Orders & Production ────────────────────────────────
  const measurement_templates = garmentCategoryDefs.map((cat) => ({
    ...base(`MT-${cat.prefix}`),
    garment_category_id: cat.id,
    name_bn: `${cat.name_bn} মাপের ছক`,
    name_en: `${cat.name_en} Measurement Template`,
    unit_default: 'inch',
    fields: cat.measurement_keys,
    allowed_methods: ['self_online', 'in_store'], // L05 permanently excluded
  }));

  const measurement_profiles = customers.map((c, idx) => ({
    ...base(`MP-${String(idx + 1).padStart(2, '0')}`, 'verified', daysOffsetIso(-35 + idx)),
    customer_id: c.id,
    template_id: idx % 2 === 0 ? 'MT-PNJ' : 'MT-SHT',
    capture_method: idx % 3 === 0 ? 'in_store' : 'self_online', // L05 excluded
    unit: 'inch',
    values: {
      length: 40 + (idx % 4),
      chest: 38 + (idx % 6),
      waist: 32 + (idx % 6),
      shoulder: 17 + (idx % 3) * 0.5,
      sleeve: 24 + (idx % 3) * 0.5,
      collar: 15 + (idx % 3) * 0.5,
    },
    verified_by_employee_id: 'EMP-01',
  }));

  const customer_fabrics = [
    {
      ...base('CF-01', 'in_custody', daysOffsetIso(-12)),
      customer_id: 'C1',
      title_bn: 'নিজের আনা সাদা লিনেন (২.৫ গজ)',
      title_en: 'Customer-supplied white linen (2.5 yds)',
      yards: 2.5,
      color_note_bn: 'আইভরি সাদা',
      received_date: dateOnly(daysOffsetIso(-12)),
      linked_order_id: 'ORD-3001',
    },
    {
      ...base('CF-02', 'in_custody', daysOffsetIso(-9)),
      customer_id: 'C3',
      title_bn: 'বিদেশি উল সুটিং কাপড় (৩ গজ)',
      title_en: 'Customer-supplied wool suiting (3 yds)',
      yards: 3.0,
      color_note_bn: 'চারকোল গ্রে',
      received_date: dateOnly(daysOffsetIso(-9)),
      linked_order_id: 'ORD-3005',
    },
    {
      ...base('CF-03', 'used', daysOffsetIso(-20)),
      customer_id: 'C8',
      title_bn: 'ঈদের সুতি কাপড় (২.৫ গজ)',
      title_en: 'Eid cotton length (2.5 yds)',
      yards: 2.5,
      color_note_bn: 'পান্না সবুজ',
      received_date: dateOnly(daysOffsetIso(-20)),
      linked_order_id: 'ORD-3011',
    },
  ];

  // 30 Orders + 30 Order Items + Order Status History + Work Orders
  const stageCycle = ['pending_measure', 'cutting', 'stitching', 'qc', 'ready', 'delivered'] as const;
  const orders: Array<BaseEntityRecord & Record<string, unknown>> = [];
  const order_items: Array<BaseEntityRecord & Record<string, unknown>> = [];
  const order_status_history: Array<BaseEntityRecord & Record<string, unknown>> = [];
  const work_orders: Array<BaseEntityRecord & Record<string, unknown>> = [];

  let oshSeq = 1;
  for (let i = 0; i < 30; i++) {
    const orderId = `ORD-${3001 + i}`;
    const orderNo = `BT-${3001 + i}`;
    const customer = customers[i % customers.length];
    const garment = garments[(i * 2) % garments.length];
    const fabric = fabrics[(i * 3) % fabrics.length];
    const emp = employees[i % 4]; // tailors/masters
    const qty = (i % 3 === 0 ? 2 : 1);
    const unitPrice = Number(garment.price_bdt);
    const subtotal_bdt = unitPrice * qty;
    const discount_bdt = i % 5 === 0 ? 150 : 0;
    const total_bdt = subtotal_bdt - discount_bdt;
    const stage = stageCycle[i % stageCycle.length];
    const createdIso = daysOffsetIso(-28 + i);
    const deliveryDate = dateOnly(daysOffsetIso(-14 + i));

    // Match invoice payment pattern for first 20 invoiced orders
    const advance_bdt =
      i < 8 ? total_bdt : i < 15 ? Math.round(total_bdt * 0.45) : 0;
    const due_bdt = total_bdt - advance_bdt;

    orders.push({
      ...base(orderId, stage, createdIso, createdIso),
      order_no: orderNo,
      customer_id: customer.id,
      customer_address_id: customer_addresses[i % customer_addresses.length].id,
      measurement_profile_id: measurement_profiles[i % measurement_profiles.length].id,
      assigned_employee_id: emp.id,
      subtotal_bdt,
      discount_bdt,
      tax_bdt: 0,
      total_bdt,
      advance_bdt,
      due_bdt,
      delivery_date: deliveryDate,
      measurement_method: i % 2 === 0 ? 'in_store' : 'self_online',
    });

    order_items.push({
      ...base(`OI-${String(i + 1).padStart(3, '0')}`, 'active', createdIso, createdIso),
      order_id: orderId,
      garment_id: garment.id,
      fabric_id: fabric.id,
      fabric_variant_id: `${fabric.id}-V${(i % 5) + 1}`,
      qty,
      unit_price_bdt: unitPrice,
      yards_allocated: Number(garment.yards_required) * qty,
      line_total_bdt: subtotal_bdt,
    });

    order_status_history.push({
      ...base(`OSH-${String(oshSeq++).padStart(3, '0')}`, 'recorded', createdIso, createdIso),
      order_id: orderId,
      from_status: 'draft',
      to_status: 'pending_measure',
      changed_by_user_id: 'USR-EMP-05',
      note_bn: 'অর্ডার গ্রহণ করা হয়েছে।',
    });
    if (stage !== 'pending_measure') {
      order_status_history.push({
        ...base(`OSH-${String(oshSeq++).padStart(3, '0')}`, 'recorded', createdIso, TS_UPDATE),
        order_id: orderId,
        from_status: 'pending_measure',
        to_status: stage,
        changed_by_user_id: emp.user_id,
        note_bn: `বর্তমান ধাপ: ${stage}`,
      });
    }

    work_orders.push({
      ...base(`WO-${4001 + i}`, stage, createdIso, TS_UPDATE),
      order_id: orderId,
      order_no: orderNo,
      assigned_employee_id: emp.id,
      stage,
      priority: i % 4 === 0 ? 'high' : 'normal',
      target_date: deliveryDate,
      note_bn: 'মানসম্মত ফিনিশিং ও মাপ যাচাই নিশ্চিত করুন।',
    });
  }

  // ── 5. Sales Invoices (20: paid/partial/unpaid + overdue/upcoming) ───────
  const bank_accounts = [
    { ...base('BA-01'), name_bn: 'দোকানের নগদ ক্যাশ', name_en: 'Cash Drawer', bank_name: 'Cash in Hand', account_no: 'CASH-MAIN', type: 'cash', opening_balance_bdt: 45000, balance_bdt: 68500 },
    { ...base('BA-02'), name_bn: 'ইসলামী ব্যাংক (বিজনেস)', name_en: 'Islami Bank Business', bank_name: 'Islami Bank PLC', account_no: '****-4109', type: 'bank', opening_balance_bdt: 210000, balance_bdt: 284000 },
    { ...base('BA-03'), name_bn: 'ডাচ-বাংলা ব্যাংক (চলতি)', name_en: 'DBBL Current', bank_name: 'Dutch-Bangla Bank', account_no: '****-8824', type: 'bank', opening_balance_bdt: 135000, balance_bdt: 162500 },
    { ...base('BA-04'), name_bn: 'বিকাশ মার্চেন্ট (সিমুলেশন)', name_en: 'bKash Merchant (Sim)', bank_name: 'bKash', account_no: '01711-00XXXX', type: 'mfs', opening_balance_bdt: 28000, balance_bdt: 46200 },
  ];

  const sales_invoices: Array<BaseEntityRecord & Record<string, unknown>> = [];
  const customer_receipts: Array<BaseEntityRecord & Record<string, unknown>> = [];
  const payments: Array<BaseEntityRecord & Record<string, unknown>> = [];

  let paySeq = 1;
  for (let i = 0; i < 20; i++) {
    const ord = orders[i];
    const invId = `INV-${5001 + i}`;
    const total = Number(ord.total_bdt);
    const paid = Number(ord.advance_bdt);
    const due = total - paid;
    const payStatus = due === 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
    const isOverdue = due > 0 && i % 2 === 0;
    const dueDate = isOverdue ? '2026-12-18' : '2027-01-10';

    sales_invoices.push({
      ...base(invId, payStatus, String(ord.created_at), TS_UPDATE),
      invoice_no: `SI-${5001 + i}`,
      order_id: ord.id,
      customer_id: ord.customer_id,
      issued_date: dateOnly(String(ord.created_at)),
      due_date: dueDate,
      due_schedule: due === 0 ? 'settled' : isOverdue ? 'overdue' : 'upcoming',
      subtotal_bdt: ord.subtotal_bdt,
      discount_bdt: ord.discount_bdt,
      tax_bdt: 0,
      total_bdt: total,
      paid_bdt: paid,
      due_bdt: due,
    });

    if (paid > 0) {
      const accountId = i % 3 === 0 ? 'BA-01' : i % 3 === 1 ? 'BA-02' : 'BA-04';
      const method = i % 3 === 2 ? 'bkash_sim' : i % 3 === 1 ? 'bank' : 'cash';
      const payId = `PAY-${String(paySeq++).padStart(4, '0')}`;
      payments.push({
        ...base(payId, 'completed', String(ord.created_at)),
        direction: 'in',
        party_type: 'customer',
        party_id: ord.customer_id,
        invoice_id: invId,
        account_id: accountId,
        method,
        amount_bdt: paid,
        is_simulation: true,
        ref: `SIM-${ord.order_no}`,
        note_bn: 'পেমেন্ট সিমুলেশন — বাস্তব গেটওয়ে সংযুক্ত নয়।',
      });
      customer_receipts.push({
        ...base(`RCPT-${String(customer_receipts.length + 1).padStart(4, '0')}`, 'issued', String(ord.created_at)),
        receipt_no: `MR-${5001 + i}`,
        customer_id: ord.customer_id,
        invoice_id: invId,
        payment_id: payId,
        amount_bdt: paid,
        method,
        is_simulation: true,
      });
    }
  }

  // Purchases, Goods Receipts, Supplier Payments & Stock Movements
  const purchase_orders = [
    { ...base('PO-01', 'paid', daysOffsetIso(-40)), challan_no: 'CH-1001', supplier_id: 'SUP-01', fabric_id: 'FAB-01', yards: 60, unit_cost_bdt: 420, total_bdt: 25200, paid_bdt: 25200, due_bdt: 0 },
    { ...base('PO-02', 'partial', daysOffsetIso(-32)), challan_no: 'CH-1002', supplier_id: 'SUP-02', fabric_id: 'FAB-04', yards: 40, unit_cost_bdt: 620, total_bdt: 24800, paid_bdt: 14800, due_bdt: 10000 },
    { ...base('PO-03', 'partial', daysOffsetIso(-24)), challan_no: 'CH-1003', supplier_id: 'SUP-03', fabric_id: 'FAB-07', yards: 35, unit_cost_bdt: 1080, total_bdt: 37800, paid_bdt: 17800, due_bdt: 20000 },
    { ...base('PO-04', 'paid', daysOffsetIso(-18)), challan_no: 'CH-1004', supplier_id: 'SUP-04', fabric_id: 'FAB-10', yards: 30, unit_cost_bdt: 940, total_bdt: 28200, paid_bdt: 28200, due_bdt: 0 },
    { ...base('PO-05', 'partial', daysOffsetIso(-10)), challan_no: 'CH-1005', supplier_id: 'SUP-05', fabric_id: 'FAB-13', yards: 45, unit_cost_bdt: 1180, total_bdt: 53100, paid_bdt: 33100, due_bdt: 20000 },
  ];

  const purchase_receipts = purchase_orders.map((po, idx) => ({
    ...base(`GRN-${String(idx + 1).padStart(3, '0')}`, 'received', po.created_at),
    purchase_order_id: po.id,
    supplier_id: po.supplier_id,
    fabric_id: po.fabric_id,
    received_yards: po.yards,
    challan_no: po.challan_no,
    received_by_employee_id: 'EMP-02',
  }));

  const supplier_payments = purchase_orders.map((po, idx) => {
    const payId = `PAY-${String(paySeq++).padStart(4, '0')}`;
    payments.push({
      ...base(payId, 'completed', po.created_at),
      direction: 'out',
      party_type: 'supplier',
      party_id: po.supplier_id,
      purchase_order_id: po.id,
      account_id: 'BA-02',
      method: 'bank',
      amount_bdt: po.paid_bdt,
      is_simulation: true,
      ref: po.challan_no,
      note_bn: 'সাপ্লায়ার বিল পরিশোধ (সিমুলেশন)।',
    });
    return {
      ...base(`SPAY-${String(idx + 1).padStart(3, '0')}`, 'completed', po.created_at),
      supplier_id: po.supplier_id,
      purchase_order_id: po.id,
      payment_id: payId,
      account_id: 'BA-02',
      amount_bdt: po.paid_bdt,
      method: 'bank',
    };
  });

  const stock_movements = [
    ...purchase_receipts.map((grn, idx) => ({
      ...base(`STK-IN-${String(idx + 1).padStart(3, '0')}`, 'posted', grn.created_at),
      fabric_id: grn.fabric_id,
      direction: 'in',
      yards_delta: grn.received_yards,
      ref_type: 'purchase_receipt',
      ref_id: grn.id,
      note_bn: `চালান ${grn.challan_no} স্টকে গৃহীত।`,
    })),
    ...order_items.slice(0, 6).map((oi, idx) => ({
      ...base(`STK-OUT-${String(idx + 1).padStart(3, '0')}`, 'posted', oi.created_at),
      fabric_id: oi.fabric_id,
      fabric_variant_id: oi.fabric_variant_id,
      direction: 'out',
      yards_delta: -Number(oi.yards_allocated),
      ref_type: 'order_item',
      ref_id: oi.id,
      note_bn: 'অর্ডার কাটিংয়ের জন্য কাপড় ইস্যু।',
    })),
  ];

  const expenses = [
    { ...base('EXP-01', 'posted', daysOffsetIso(-20)), category: 'rent', account_id: 'BA-02', description_bn: 'দোকান ভাড়া (ডিসেম্বর ২০২৬)', amount_bdt: 28000, recorded_by_user_id: 'USR-ADMIN' },
    { ...base('EXP-02', 'posted', daysOffsetIso(-16)), category: 'utilities', account_id: 'BA-01', description_bn: 'বিদ্যুৎ ও ইন্টারনেট বিল', amount_bdt: 4800, recorded_by_user_id: 'USR-ADMIN' },
    { ...base('EXP-03', 'posted', daysOffsetIso(-11)), category: 'trims', account_id: 'BA-01', description_bn: 'বোতাম, চেইন, ফিউজিং ও সুতা ক্রয়', amount_bdt: 6200, recorded_by_user_id: 'USR-EMP-05' },
    { ...base('EXP-04', 'posted', daysOffsetIso(-7)), category: 'misc', account_id: 'BA-01', description_bn: 'দোকানের আপ্যায়ন ও পরিচ্ছন্নতা', amount_bdt: 1950, recorded_by_user_id: 'USR-EMP-05' },
  ];

  const bank_transactions = [
    { ...base('BTX-101', 'reconciled', daysOffsetIso(-20)), account_id: 'BA-02', type: 'debit', category: 'expense', amount_bdt: 28000, ref: 'EXP-01', description_bn: 'দোকান ভাড়া' },
    { ...base('BTX-102', 'reconciled', daysOffsetIso(-18)), account_id: 'BA-02', type: 'debit', category: 'supplier_payment', amount_bdt: 28200, ref: 'PO-04', description_bn: 'মিরপুর সিল্ক ও ব্রোকেড হাউস' },
    { ...base('BTX-103', 'reconciled', daysOffsetIso(-12)), account_id: 'BA-03', type: 'credit', category: 'order_payment', amount_bdt: 52500, ref: 'INV-BATCH', description_bn: 'অর্ডার অগ্রিম ও ডেলিভারি বিল' },
    { ...base('BTX-104', 'pending', daysOffsetIso(-5)), account_id: 'BA-01', type: 'credit', category: 'order_payment', amount_bdt: 18500, ref: 'CASH-W3', description_bn: 'কাউন্টার নগদ বিক্রয়' },
    { ...base('BTX-105', 'pending', daysOffsetIso(-2)), account_id: 'BA-04', type: 'credit', category: 'order_payment', amount_bdt: 12000, ref: 'SIM-BKASH', description_bn: 'বিকাশ মার্চেন্ট সিমুলেটেড অগ্রিম' },
  ];

  const chart_of_accounts = [
    { ...base('COA-1010'), code: '1010', name_bn: 'নগদ ক্যাশ', name_en: 'Cash in Hand', type: 'asset' },
    { ...base('COA-1020'), code: '1020', name_bn: 'ব্যাংক ও MFS হিসাব', name_en: 'Bank & MFS Accounts', type: 'asset' },
    { ...base('COA-1200'), code: '1200', name_bn: 'গ্রাহকের বকেয়া (Receivable)', name_en: 'Accounts Receivable', type: 'asset' },
    { ...base('COA-1400'), code: '1400', name_bn: 'কাপড় মজুত (Inventory)', name_en: 'Fabric Inventory', type: 'asset' },
    { ...base('COA-2010'), code: '2010', name_bn: 'সাপ্লায়ার প্রদেয় (Payable)', name_en: 'Accounts Payable', type: 'liability' },
    { ...base('COA-3010'), code: '3010', name_bn: 'মালিকানা মূলধন', name_en: 'Owner Equity', type: 'equity' },
    { ...base('COA-4010'), code: '4010', name_bn: 'টেইলারিং ও কাপড় বিক্রয় আয়', name_en: 'Tailoring & Fabric Revenue', type: 'income' },
    { ...base('COA-5010'), code: '5010', name_bn: 'উৎপাদন ব্যয় (COGS)', name_en: 'Cost of Goods Sold', type: 'expense' },
    { ...base('COA-5200'), code: '5200', name_bn: 'দোকান ভাড়া ও পরিচালন ব্যয়', name_en: 'Operating Expenses', type: 'expense' },
  ];

  const journal_entries = [
    {
      ...base('JE-001', 'posted', daysOffsetIso(-20)),
      ref_type: 'expense',
      ref_id: 'EXP-01',
      description_bn: 'ডিসেম্বর ২০২৬ দোকান ভাড়া পরিশোধ',
      total_debit_bdt: 28000,
      total_credit_bdt: 28000,
      lines: [
        { account_id: 'COA-5200', debit_bdt: 28000, credit_bdt: 0 },
        { account_id: 'COA-1020', debit_bdt: 0, credit_bdt: 28000 },
      ],
    },
    {
      ...base('JE-002', 'posted', daysOffsetIso(-18)),
      ref_type: 'purchase_order',
      ref_id: 'PO-04',
      description_bn: 'সিল্ক কাপড় ক্রয় ও পরিশোধ (CH-1004)',
      total_debit_bdt: 28200,
      total_credit_bdt: 28200,
      lines: [
        { account_id: 'COA-1400', debit_bdt: 28200, credit_bdt: 0 },
        { account_id: 'COA-1020', debit_bdt: 0, credit_bdt: 28200 },
      ],
    },
    {
      ...base('JE-003', 'posted', daysOffsetIso(-12)),
      ref_type: 'sales_batch',
      ref_id: 'INV-BATCH',
      description_bn: 'অর্ডার অগ্রিম ও ডেলিভারি বিল আদায়',
      total_debit_bdt: 52500,
      total_credit_bdt: 52500,
      lines: [
        { account_id: 'COA-1020', debit_bdt: 52500, credit_bdt: 0 },
        { account_id: 'COA-4010', debit_bdt: 0, credit_bdt: 52500 },
      ],
    },
  ];

  const appointments = [
    { ...base('APT-01', 'confirmed', daysOffsetIso(-3)), customer_id: 'C2', type: 'in_store_measure', scheduled_at: '2026-12-29T11:00:00+06:00', assigned_employee_id: 'EMP-01', note_bn: 'পাঞ্জাবি ও পায়জামার মাপ (দোকানে এসে)।' },
    { ...base('APT-02', 'confirmed', daysOffsetIso(-2)), customer_id: 'C4', type: 'trial_fitting', scheduled_at: '2026-12-30T16:30:00+06:00', assigned_employee_id: 'EMP-03', note_bn: 'ব্লেজার ট্রায়াল ফিটিং।' },
    { ...base('APT-03', 'pending', daysOffsetIso(-1)), customer_id: 'C7', type: 'fabric_consultation', scheduled_at: '2027-01-02T14:00:00+06:00', assigned_employee_id: 'EMP-05', note_bn: 'বিয়ের শেরওয়ানির কাপড় নির্বাচন।' },
  ];

  const contact_messages = [
    { ...base('MSG-01', 'open', daysOffsetIso(-4)), sender_name: 'রাকিবুল হাসান', phone: '01755001122', subject_bn: 'ঈদের পাঞ্জাবি অর্ডার সময়সীমা', message_bn: 'কাস্টম পাঞ্জাবি সেলাই করতে সাধারণত কতদিন সময় লাগে?' },
    { ...base('MSG-02', 'replied', daysOffsetIso(-8)), sender_name: 'আশরাফুল আলম', phone: '01855001133', subject_bn: 'ব্লেজারের মজুরি ও কাপড়', message_bn: 'নিজের কাপড় দিয়ে ব্লেজার বানাতে কত খরচ পড়বে?' },
  ];

  const notifications = [
    { ...base('NTF-01', 'unread', daysOffsetIso(-2)), user_id: 'USR-ADMIN', channel: 'in_app', title_bn: 'বকেয়া ইনভয়েস সতর্কতা', body_bn: 'কয়েকটি ইনভয়েসের নির্ধারিত তারিখ অতিক্রম করেছে।' },
    { ...base('NTF-02', 'unread', daysOffsetIso(-1)), user_id: 'USR-EMP-01', channel: 'in_app', title_bn: 'ট্রায়াল ফিটিং নির্ধারিত', body_bn: 'আগামীকাল ব্লেজার ট্রায়াল ফিটিং রয়েছে (APT-02)।' },
    { ...base('NTF-03', 'read', daysOffsetIso(-5)), user_id: 'USR-C1', channel: 'in_app', title_bn: 'অর্ডার সেলাই চলছে', body_bn: 'আপনার অর্ডার BT-3001 বর্তমানে সেলাই পর্যায়ে আছে।' },
  ];

  const settings = [
    {
      ...base('SET-BRAND', 'active'),
      key: 'brand_identity',
      value: {
        name_bn: 'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স',
        name_en: 'Bashundhara Fabrics & Tailors',
        verified_area_bn: 'মাদানী নগর, নারায়ণগঞ্জ সিটি কর্পোরেশনের ৩ নম্বর ওয়ার্ড, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ',
        owner_note_bn: 'উল্লিখিত/তৎকালীন মালিক: মো. জসিম উদ্দিন (২০২১ সালের সূত্র অনুযায়ী; বর্তমান মালিকানা ও শাখা সংখ্যা যাচাইসাপেক্ষ)',
        facebook_page_id: '61571978537828',
        facebook_verification_status: 'pending_verification',
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        default_locale: 'bn',
        home_measurement_enabled: false, // L05 permanently excluded
      },
    },
    {
      ...base('SET-BILLING', 'active'),
      key: 'billing_defaults',
      value: {
        currency: 'BDT',
        tax_rate_percent: 0,
        payment_gateway_mode: 'simulation',
        demo_notice_bn: 'ডেমো সংস্করণ • বাস্তব পেমেন্ট গেটওয়ে সংযুক্ত নয়',
      },
    },
  ];

  const audit_logs = [
    { ...base('AUD-001', 'recorded', daysOffsetIso(-20)), actor_user_id: 'USR-ADMIN', action: 'seed.initialized', entity_type: 'system', entity_id: 'SET-BRAND', summary_bn: 'ডেটাবেজ সিড ইনিশিয়ালাইজেশন সম্পন্ন (কোনো প্লেইনটেক্সট পাসওয়ার্ড সংরক্ষিত নয়)।' },
    { ...base('AUD-002', 'recorded', daysOffsetIso(-18)), actor_user_id: 'USR-ADMIN', action: 'purchase.approved', entity_type: 'purchase_orders', entity_id: 'PO-04', summary_bn: 'চালান CH-1004 অনুমোদন ও স্টকে গৃহীত।' },
    { ...base('AUD-003', 'recorded', daysOffsetIso(-5)), actor_user_id: 'USR-EMP-05', action: 'receipt.issued', entity_type: 'customer_receipts', entity_id: 'RCPT-0001', summary_bn: 'গ্রাহকের সিমুলেটেড অগ্রিম রসিদ ইস্যু করা হয়েছে।' },
  ];

  return {
    users,
    login,
    roles,
    permissions,
    role_permissions,
    customers,
    customer_addresses,
    employees,
    employee_tasks: work_orders.slice(0, 12).map((wo, i) => ({
      ...base(`TASK-${String(i + 1).padStart(3, '0')}`, i % 3 === 0 ? 'in_progress' : 'assigned', wo.created_at),
      employee_id: wo.assigned_employee_id,
      work_order_id: wo.id,
      order_id: wo.order_id,
      title_bn: `অর্ডার ${wo.order_no} — ${wo.stage}`,
      due_date: wo.target_date,
    })),
    garment_categories,
    garments,
    garment_images,
    garment_options,
    fabric_categories,
    fabrics,
    fabric_variants,
    colors,
    measurement_templates,
    measurement_profiles,
    orders,
    order_items,
    order_status_history,
    customer_fabrics,
    work_orders,
    sales_invoices,
    customer_receipts,
    payments,
    suppliers,
    purchase_orders,
    purchase_receipts,
    supplier_payments,
    stock_movements,
    bank_accounts,
    bank_transactions,
    expenses,
    chart_of_accounts,
    journal_entries,
    appointments,
    contact_messages,
    notifications,
    settings,
    audit_logs,
  };
}
