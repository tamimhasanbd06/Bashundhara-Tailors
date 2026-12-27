export type AppLocale = 'bn' | 'en';

export const DEFAULT_CURRENCY = 'BDT' as const;
export const DEFAULT_TIMEZONE = 'Asia/Dhaka' as const;

export interface BilingualEntry {
  readonly bn: string;
  readonly en: string;
}

export const GARMENT_CATEGORY_LABELS: Readonly<Record<string, BilingualEntry>> = {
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

/**
 * Reusable bilingual dictionary shared across public storefront and ERP dashboards.
 * Switching locale preserves cart, measurements, selected fabric, and unsaved forms.
 */
export const I18N_DICT = {
  nav: {
    home: { bn: 'হোম', en: 'Home' },
    products: { bn: 'পোশাক', en: 'Garments' },
    fabrics: { bn: 'কাপড়', en: 'Fabrics' },
    customOrder: { bn: 'কাস্টম অর্ডার', en: 'Custom Order' },
    pricing: { bn: 'দাম ও মজুরি', en: 'Pricing' },
    contact: { bn: 'যোগাযোগ', en: 'Contact' },
    about: { bn: 'আমাদের সম্পর্কে', en: 'About Us' },
    measurementGuide: { bn: 'মাপের নিয়ম', en: 'Measurement Guide' },
    trackOrder: { bn: 'অর্ডার অনুসন্ধান', en: 'Track Order' },
    faq: { bn: 'সহায়তা ও প্রশ্নোত্তর', en: 'FAQ & Help' },
    privacy: { bn: 'গোপনীয়তা', en: 'Privacy Policy' },
    terms: { bn: 'শর্ত', en: 'Terms' },
    returns: { bn: 'ফেরত', en: 'Return Policy' },
    login: { bn: 'প্রবেশ করুন', en: 'Sign In' },
    account: { bn: 'অ্যাকাউন্ট', en: 'Account' },
    myOrders: { bn: 'আমার অর্ডার', en: 'My Orders' },
    dashboard: { bn: 'ড্যাশবোর্ড', en: 'Dashboard' },
    admin: { bn: 'অ্যাডমিন', en: 'Admin' },
    skipToContent: { bn: 'মূল অংশে যান', en: 'Skip to main content' },
    returnHome: { bn: 'হোমে ফিরুন', en: 'Back to Home' },
  },
  headings: {
    overview: { bn: 'ওভারভিউ', en: 'Overview' },
    orders: { bn: 'অর্ডার তালিকা', en: 'Orders' },
    production: { bn: 'প্রোডাকশন', en: 'Production' },
    catalog: { bn: 'পোশাক ক্যাটালগ', en: 'Garments Catalog' },
    inventory: { bn: 'কাপড় ও মজুত', en: 'Fabrics & Inventory' },
    purchases: { bn: 'ক্রয় ও চালান', en: 'Purchases & Receipts' },
    customers: { bn: 'গ্রাহক তালিকা', en: 'Customers' },
    employees: { bn: 'কর্মী ব্যবস্থাপনা', en: 'Employees' },
    suppliers: { bn: 'সাপ্লায়ার', en: 'Suppliers' },
    invoices: { bn: 'ইনভয়েস ও বকেয়া', en: 'Invoices & Dues' },
    payments: { bn: 'পেমেন্ট', en: 'Payments' },
    bank: { bn: 'ব্যাংক ও ক্যাশ', en: 'Bank & Cash' },
    expenses: { bn: 'খরচ', en: 'Expenses' },
    reports: { bn: 'রিপোর্ট ও P&L', en: 'Reports & P&L' },
    support: { bn: 'সহায়তা', en: 'Support' },
    policies: { bn: 'নীতিমালা (খসড়া)', en: 'Policies (Draft)' },
  },
  actions: {
    save: { bn: 'সংরক্ষণ করুন', en: 'Save' },
    submit: { bn: 'জমা দিন', en: 'Submit' },
    cancel: { bn: 'বাতিল', en: 'Cancel' },
    refresh: { bn: 'রিফ্রেশ', en: 'Refresh' },
    retry: { bn: 'আবার চেষ্টা করুন', en: 'Try Again' },
    close: { bn: 'বন্ধ করুন', en: 'Close' },
    print: { bn: 'প্রিন্ট করুন', en: 'Print' },
    add: { bn: 'নতুন যোগ করুন', en: 'Add New' },
    logout: { bn: 'বের হয়ে যান', en: 'Sign Out' },
    switchLanguage: { bn: 'EN', en: 'বাংলা' },
    switchLanguageAria: { bn: 'ইংরেজি ভাষায় দেখুন', en: 'Switch to Bengali' },
  },
  forms: {
    identifier: { bn: 'ইমেইল অথবা মোবাইল নম্বর', en: 'Email or Phone Number' },
    password: { bn: 'পাসওয়ার্ড', en: 'Password' },
    customer: { bn: 'গ্রাহক', en: 'Customer' },
    garment: { bn: 'পোশাক', en: 'Garment' },
    fabric: { bn: 'কাপড়', en: 'Fabric' },
    color: { bn: 'রঙ', en: 'Color' },
    quantity: { bn: 'পরিমাণ', en: 'Quantity' },
    discount: { bn: 'ছাড় (৳)', en: 'Discount (BDT)' },
    advance: { bn: 'অগ্রিম (৳)', en: 'Advance (BDT)' },
    account: { bn: 'অ্যাকাউন্ট', en: 'Account' },
    method: { bn: 'মাধ্যম', en: 'Method' },
    amount: { bn: 'টাকার পরিমাণ (৳)', en: 'Amount (BDT)' },
    challanNo: { bn: 'চালান নম্বর', en: 'Challan Number' },
    deliveryDate: { bn: 'ডেলিভারি তারিখ', en: 'Delivery Date' },
  },
  placeholders: {
    search: { bn: 'খুঁজুন...', en: 'Search...' },
    enterPassword: { bn: 'আপনার পাসওয়ার্ড লিখুন', en: 'Enter your password' },
    enterIdentifier: { bn: 'ইমেইল বা ০১৭XXXXXXXX', en: 'Email or phone number' },
    enterNote: { bn: 'প্রয়োজনীয় নোট লিখুন...', en: 'Add optional note...' },
  },
  tables: {
    id: { bn: 'আইডি', en: 'ID' },
    name: { bn: 'নাম', en: 'Name' },
    category: { bn: 'ধরন', en: 'Category' },
    date: { bn: 'তারিখ', en: 'Date' },
    status: { bn: 'অবস্থা', en: 'Status' },
    qty: { bn: 'পরিমাণ', en: 'Qty' },
    total: { bn: 'মোট (৳)', en: 'Total (BDT)' },
    paid: { bn: 'জমা (৳)', en: 'Paid (BDT)' },
    due: { bn: 'বকেয়া (৳)', en: 'Due (BDT)' },
    action: { bn: 'পদক্ষেপ', en: 'Action' },
  },
  statuses: {
    pending_measure: { bn: 'মাপ অপেক্ষমাণ', en: 'Pending Measure' },
    cutting: { bn: 'কাটিং', en: 'Cutting' },
    stitching: { bn: 'সেলাই', en: 'Stitching' },
    qc: { bn: 'মান যাচাই', en: 'Quality Check' },
    ready: { bn: 'প্রস্তুত', en: 'Ready' },
    delivered: { bn: 'ডেলিভারি সম্পন্ন', en: 'Delivered' },
    paid: { bn: 'পরিশোধিত', en: 'Paid' },
    partial: { bn: 'আংশিক পরিশোধ', en: 'Partial' },
    unpaid: { bn: 'বকেয়া', en: 'Unpaid' },
    active: { bn: 'সক্রিয়', en: 'Active' },
    inactive: { bn: 'নিষ্ক্রিয়', en: 'Inactive' },
  },
  notifications: {
    loading: { bn: 'লোড হচ্ছে…', en: 'Loading…' },
    saved: { bn: 'সফলভাবে সংরক্ষিত হয়েছে', en: 'Saved successfully' },
    networkError: { bn: 'নেটওয়ার্ক ত্রুটি। আবার চেষ্টা করুন।', en: 'Network error. Please retry.' },
    demoBanner: {
      bn: 'ডেমো সংস্করণ • বাস্তব পেমেন্ট গেটওয়ে সংযুক্ত নয়',
      en: 'Demo Edition • Simulated payments (no live gateway)',
    },
    footerNotice: {
      bn: 'ডেমো সংস্করণ (বাস্তব লেনদেন বা চূড়ান্ত মূল্য নয়)',
      en: 'Demo edition (not real transactions or final pricing)',
    },
    closeToast: { bn: 'বার্তা বন্ধ করুন', en: 'Dismiss notification' },
  },
  invoices: {
    invoice: { bn: 'ইনভয়েস', en: 'Invoice' },
    receipt: { bn: 'টাকা জমার রসিদ', en: 'Money Receipt' },
    subtotal: { bn: 'উপমোট', en: 'Subtotal' },
    discount: { bn: 'ছাড়', en: 'Discount' },
    tax: { bn: 'ভ্যাট/ট্যাক্স', en: 'Tax' },
    grandTotal: { bn: 'সর্বমোট বিল', en: 'Grand Total' },
    advancePaid: { bn: 'অগ্রিম/জমা', en: 'Paid / Advance' },
    outstandingDue: { bn: 'বকেয়া', en: 'Outstanding Due' },
    simulationNote: {
      bn: 'পেমেন্ট সিমুলেশন — বাস্তব পেমেন্ট গেটওয়ে সংযুক্ত নয়',
      en: 'Payment simulation — no live gateway connected',
    },
  },
  reports: {
    revenue: { bn: 'মোট বিক্রয় / আয়', en: 'Revenue' },
    cogs: { bn: 'উৎপাদন ব্যয় (COGS)', en: 'Cost of Goods Sold' },
    grossProfit: { bn: 'মোট মুনাফা', en: 'Gross Profit' },
    operatingExpenses: { bn: 'পরিচালন ব্যয়', en: 'Operating Expenses' },
    netProfit: { bn: 'নিট মুনাফা', en: 'Net Profit' },
    supplierPayable: { bn: 'সাপ্লায়ার প্রদেয়', en: 'Supplier Payable' },
    inventoryValue: { bn: 'মজুত মূল্য', en: 'Inventory Value' },
    bankCashBalance: { bn: 'ব্যাংক ও ক্যাশ স্থিতি', en: 'Bank & Cash Balance' },
    monthlyPayroll: { bn: 'মাসিক বেতন বিল', en: 'Monthly Payroll' },
  },
} as const;

export type I18nSection = keyof typeof I18N_DICT;

export function getDictText<S extends I18nSection>(
  section: S,
  key: keyof (typeof I18N_DICT)[S],
  locale: AppLocale,
): string {
  const entry = I18N_DICT[section][key] as BilingualEntry | undefined;
  if (!entry) return String(key);
  return locale === 'en' ? entry.en : entry.bn;
}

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

export function formatDhakaDateLocale(isoDate: string | Date, locale: AppLocale): string {
  const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  if (Number.isNaN(date.getTime())) return String(isoDate);
  try {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'bn-BD', {
      timeZone: DEFAULT_TIMEZONE,
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}
