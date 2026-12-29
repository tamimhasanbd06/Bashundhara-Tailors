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
  mobileNav: {
    home: { bn: 'হোম', en: 'Home' },
    readymade: { bn: 'রেডিমেড', en: 'Readymade' },
    tailoring: { bn: 'পোশাক বানান', en: 'Tailoring' },
    bag: { bn: 'ব্যাগ', en: 'Bag' },
    account: { bn: 'অ্যাকাউন্ট', en: 'Account' },
  },
  login: {
    heading: { bn: 'অ্যাকাউন্টে প্রবেশ করুন', en: 'Sign In to Your Account' },
    subtitle: {
      bn: 'আপনার ভূমিকা নির্বাচন করে নিরাপদে প্রবেশ করুন।',
      en: 'Choose your role and sign in securely.',
    },
    tabCustomer: { bn: 'গ্রাহক', en: 'Customer' },
    tabEmployee: { bn: 'কর্মচারী', en: 'Employee' },
    tabAdmin: { bn: 'অ্যাডমিন', en: 'Admin' },
    hintCustomer: {
      bn: 'আপনার অর্ডার, মাপ ও সংরক্ষিত ঠিকানা দেখুন।',
      en: 'Access your orders, measurements, and saved addresses.',
    },
    hintEmployee: {
      bn: 'মাপ, কাটিং, সেলাই ও অর্ডার আপডেট পরিচালনা করুন।',
      en: 'Manage measurements, cutting, stitching, and assigned work.',
    },
    hintAdmin: {
      bn: 'স্টোর, ইনভেন্টরি, কর্মী ও আর্থিক হিসাব পরিচালনা করুন।',
      en: 'Manage store operations, inventory, staff, and accounts.',
    },
    identifierLabel: { bn: 'ইমেইল অথবা মোবাইল নম্বর', en: 'Email or Phone Number' },
    identifierPlaceholderCustomer: { bn: 'ইমেইল বা ০১৭XXXXXXXX', en: 'Email or phone number' },
    identifierPlaceholderStaff: { bn: 'কর্মচারীর ইমেইল বা ফোন', en: 'Staff email or phone' },
    identifierPlaceholderAdmin: { bn: 'অ্যাডমিন ইমেইল বা ফোন', en: 'Admin email or phone' },
    passwordLabel: { bn: 'পাসওয়ার্ড', en: 'Password' },
    passwordPlaceholder: { bn: 'আপনার পাসওয়ার্ড লিখুন', en: 'Enter your password' },
    showPassword: { bn: 'পাসওয়ার্ড দেখুন', en: 'Show password' },
    hidePassword: { bn: 'পাসওয়ার্ড লুকান', en: 'Hide password' },
    signIn: { bn: 'প্রবেশ করুন', en: 'Sign In' },
    signingIn: { bn: 'যাচাই হচ্ছে…', en: 'Signing in…' },
    validationMissing: {
      bn: 'ইমেইল/মোবাইল নম্বর এবং পাসওয়ার্ড উভয়ই লিখুন।',
      en: 'Please enter both your email/phone and password.',
    },
    alreadySignedIn: { bn: 'বর্তমানে প্রবেশকৃত:', en: 'Signed in as:' },
    goDashboard: { bn: 'ড্যাশবোর্ডে যান', en: 'Open Dashboard' },
    signOut: { bn: 'বের হয়ে যান', en: 'Sign Out' },
    signedOutToast: { bn: 'অ্যাকাউন্ট থেকে বের হয়েছেন।', en: 'Signed out successfully.' },
    footerDemoHint: {
      bn: 'নিরাপদ কুকি সেশন · সার্ভার-যাচাইকৃত প্রবেশাধিকার।',
      en: 'Secure cookie session · Server-verified access control.',
    },
  },
  payment: {
    sectionTitle: { bn: 'পেমেন্ট মাধ্যম নির্বাচন করুন', en: 'Select Payment Method' },
    sectionSubtitle: {
      bn: 'অর্ডার নিশ্চিত করার আগে পেমেন্ট সম্পন্ন করতে হবে (ডেমো সিমুলেশন)।',
      en: 'Payment must be completed before order confirmation (simulation mode).',
    },
    simulationBanner: {
      bn: 'সিমুলেশন মোড: কোনো বাস্তব টাকা কাটা হবে না এবং কোনো PIN, OTP বা কার্ড নম্বর চাওয়া হয় না।',
      en: 'Simulation Mode: No real charge occurs and no PIN, OTP, or card number is collected.',
    },
    groupGateway: { bn: 'অনলাইন গেটওয়ে', en: 'Online Gateway' },
    groupBank: { bn: 'সরাসরি ব্যাংক ট্রান্সফার', en: 'Direct Bank Transfer' },
    groupMfs: { bn: 'মোবাইল ব্যাংকিং (MFS)', en: 'Mobile Banking (MFS)' },
    groupCash: { bn: 'নগদ অর্থ (সরাসরি পেমেন্ট)', en: 'Cash Payment (Direct)' },
    bankSelectLabel: { bn: 'ডেমো ব্যাংক নির্বাচন করুন', en: 'Choose Demo Bank' },
    cashNotice: {
      bn: 'এটি ক্যাশ অন ডেলিভারি নয় — সরাসরি নগদ জমার রসিদ সিমুলেশন। লাইভ মোডে কর্মচারীর যাচাই প্রয়োজন হবে।',
      en: 'This is not Cash on Delivery — it simulates a direct cash receipt. Live mode requires staff verification.',
    },
    sslcommerzDesc: {
      bn: 'কার্ড, ইন্টারনেট ব্যাংকিং ও ওয়ালেট (সিমুলেটেড গেটওয়ে)',
      en: 'Cards, internet banking & wallets (simulated gateway)',
    },
    bankDesc: {
      bn: 'ব্যাংক ট্রান্সফার রেফারেন্স যাচাই (কোনো আসল অ্যাকাউন্ট নম্বর নেই)',
      en: 'Simulated bank transfer reference (no real account numbers shown)',
    },
    mfsDesc: {
      bn: 'পছন্দের মোবাইল ব্যাংকিং সেবা নির্বাচন করুন (কোনো PIN/OTP নয়)',
      en: 'Choose your preferred mobile wallet (no PIN or OTP required)',
    },
    startPayment: { bn: 'পেমেন্ট শুরু করুন', en: 'Start Payment' },
    simulateSuccess: { bn: 'সফল পেমেন্ট সিমুলেট করুন', en: 'Simulate Payment Success' },
    simulateFailure: { bn: 'ব্যর্থতা সিমুলেট করুন', en: 'Simulate Failure' },
    simulateCancel: { bn: 'বাতিল করুন', en: 'Cancel Payment' },
    retryPayment: { bn: 'পুনরায় পেমেন্ট চেষ্টা করুন', en: 'Retry Payment' },
    changeMethod: { bn: 'মাধ্যম পরিবর্তন করুন', en: 'Change Method' },
    statusPending: { bn: 'পেমেন্ট অপেক্ষমাণ', en: 'Payment Pending' },
    statusProcessing: { bn: 'প্রক্রিয়াকরণ চলছে…', en: 'Processing…' },
    statusSimulatedSuccess: { bn: 'সিমুলেটেড পেমেন্ট সফল', en: 'Simulated Payment Successful' },
    statusVerifiedPaid: { bn: 'যাচাইকৃত পরিশোধ', en: 'Verified Paid' },
    statusFailed: { bn: 'পেমেন্ট ব্যর্থ হয়েছে', en: 'Payment Failed' },
    statusCancelled: { bn: 'পেমেন্ট বাতিল হয়েছে', en: 'Payment Cancelled' },
    confirmOrderBtn: { bn: 'অর্ডার নিশ্চিত করুন', en: 'Confirm Order' },
    submitQuotationBtn: { bn: 'মাপ অনুরোধ জমা দিন', en: 'Submit Measurement Request' },
    blockedHelper: {
      bn: 'অর্ডার নিশ্চিত করতে প্রথমে উপরের পেমেন্ট ধাপটি সম্পন্ন করুন।',
      en: 'Complete the payment step above to unlock order confirmation.',
    },
    receiptTitle: { bn: 'পেমেন্ট ও অর্ডার রসিদ (ডেমো)', en: 'Payment & Order Receipt (Demo)' },
    printReceipt: { bn: 'রসিদ প্রিন্ট করুন', en: 'Print Receipt' },
    paymentIdLabel: { bn: 'পেমেন্ট আইডি', en: 'Payment ID' },
    txRefLabel: { bn: 'লেনদেন রেফারেন্স', en: 'Transaction Ref' },
    providerLabel: { bn: 'পেমেন্ট মাধ্যম', en: 'Provider' },
    ephemeralWarning: {
      bn: 'অস্থায়ী ডেমো স্টোরেজ: সার্ভার রিস্টার্ট হলে এই ডেমো রেকর্ড মুছে যেতে পারে।',
      en: 'Temporary demo storage: this demo record may reset across serverless restarts.',
    },
    showroomQuotationNotice: {
      bn: 'শোরুম মাপ অপেক্ষমাণ: এটি এখনো নিশ্চিত অর্ডার বা পরিশোধিত বিল নয়। শোরুমে মাপ ও চূড়ান্ত মূল্য অনুমোদনের পর পেমেন্ট সম্পন্ন করতে হবে।',
      en: 'Showroom measurement pending: this is an unconfirmed quotation request until measurements and final price are approved and paid.',
    },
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

/**
 * Maps common backend English/mixed API error messages into clean localized user-facing copy.
 * Never exposes stack traces or internal filenames.
 */
export function localizeApiError(rawError: string | undefined | null, locale: AppLocale): string {
  const msg = (rawError ?? '').trim();
  if (!msg) {
    return t(locale, 'অনুরোধটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।', 'Request could not be completed. Please try again.');
  }
  const lower = msg.toLowerCase();

  if (lower.includes('invalid credential') || lower.includes('wrong password') || lower.includes('unauthorized') || lower.includes('verify your email')) {
    return t(locale, 'ইমেইল/ফোন নম্বর বা পাসওয়ার্ড সঠিক নয়।', 'Invalid email/phone or password.');
  }
  if (lower.includes('too many') || lower.includes('rate limit') || lower.includes('429')) {
    return t(locale, 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।', 'Too many attempts. Please wait a moment and try again.');
  }
  if (lower.includes('role') && lower.includes('mismatch')) {
    return t(locale, 'নির্বাচিত ট্যাবের সাথে এই অ্যাকাউন্টের ভূমিকা মিলছে না।', 'This account does not match the selected role tab.');
  }
  if (lower.includes('payment verification is required') || lower.includes('payment is not complete')) {
    return t(locale, 'অর্ডার নিশ্চিত করার আগে পেমেন্ট সম্পন্ন করতে হবে।', 'Please complete payment verification before confirming your order.');
  }
  if (lower.includes('order items or total changed after payment')) {
    return t(locale, 'পেমেন্টের পর অর্ডার বা মোট মূল্য পরিবর্তিত হয়েছে। নতুন করে পেমেন্ট সম্পন্ন করুন।', 'Order items or total changed after payment. Please complete payment again.');
  }
  if (lower.includes('already been used for another order')) {
    return t(locale, 'এই পেমেন্ট রেফারেন্সটি ইতিমধ্যেই ব্যবহৃত হয়েছে।', 'This payment reference has already been used for another order.');
  }
  if (lower.includes('insufficient stock')) {
    return t(locale, 'নির্বাচিত পণ্যের পর্যাপ্ত মজুত নেই।', 'Insufficient stock available for the selected item.');
  }
  if (lower.includes('insufficient fabric')) {
    return t(locale, 'নির্বাচিত কাপড়ের পর্যাপ্ত মজুত নেই।', 'Insufficient fabric yardage available.');
  }
  if (lower.includes('delivery address is required')) {
    return t(locale, 'কুরিয়ার ডেলিভারির জন্য সম্পূর্ণ ঠিকানা দিন।', 'Please enter a full delivery address for courier shipping.');
  }
  if (lower.includes('customer name and phone')) {
    return t(locale, 'সঠিক নাম ও মোবাইল নম্বর দিন।', 'Please enter a valid customer name and phone number.');
  }
  if (lower.includes('storage integrity')) {
    return t(locale, 'ডেটা যাচাইয়ে সাময়িক সমস্যা হয়েছে। একটু পরে চেষ্টা করুন।', 'Temporary data integrity issue. Please try again shortly.');
  }
  if (lower.includes('live payment provider') && lower.includes('not configured')) {
    return t(locale, 'লাইভ পেমেন্ট গেটওয়ে এখনো সক্রিয় নয়।', 'Live payment gateway is not enabled yet.');
  }
  if (lower.includes('showroom measurement')) {
    return t(locale, 'শোরুম মাপ অপেক্ষমাণ অর্ডার আগে মাপ অনুরোধ হিসেবে জমা দিতে হবে।', 'Orders awaiting showroom measurement must be submitted as a measurement request first.');
  }
  return msg;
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
