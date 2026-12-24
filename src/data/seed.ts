import seedAsset from './নমুনা-তথ্য.json';
import measurementAsset from './মাপের-ছক.json';
import {
  DemoStoreState,
  GarmentCategory,
  MeasurementTemplate,
  OrderPiece,
  PaymentEntry,
  PaymentMethod,
} from '../domain/types';
import { paymentMethodLabelBn } from '../domain/format';

/**
 * বসুন্ধরা টেইলার্স — একমাত্র প্রাথমিক Seed উৎস
 * সরাসরি ০৫-অ্যাসেট/নমুনা-তথ্য.json ও ০৫-অ্যাসেট/মাপের-ছক.json থেকে গঠিত।
 * বাসায় গিয়ে মাপ নেওয়া (L05) চূড়ান্ত সিদ্ধান্তে সম্পূর্ণ বাদ।
 */

export const DEMO_SCHEMA_VERSION = seedAsset.schemaVersion;
export const DEMO_SEED_VERSION = 3;

const GARMENT_LABEL_BN: Record<GarmentCategory, string> = {
  panjabi: 'পাঞ্জাবি',
  jubba: 'জুব্বা',
  pajama: 'পায়জামা',
};

const MEASUREMENT_GUIDE_BY_LABEL: Record<string, { guideBn: string; minIn: number; maxIn: number }> = {
  'লম্বা': { guideBn: 'কাঁধের শীর্ষ থেকে নিচের পাড় পর্যন্ত সোজা মাপ (পায়জামায় কোমর থেকে গোড়ালি)।', minIn: 24, maxIn: 66 },
  'বুক': { guideBn: 'বুকের প্রশস্ত অংশে ফিতা পিঠে সমান্তরাল রেখে গোল মাপ।', minIn: 24, maxIn: 60 },
  'পেট': { guideBn: 'পেটের স্বাভাবিক অংশে আরামদায়ক গোল মাপ।', minIn: 22, maxIn: 58 },
  'কাঁধ': { guideBn: 'এক কাঁধের প্রান্ত থেকে অন্য কাঁধের প্রান্ত পর্যন্ত।', minIn: 12, maxIn: 26 },
  'হাতা': { guideBn: 'কাঁধ থেকে পছন্দের দৈর্ঘ্য বা কবজি পর্যন্ত।', minIn: 14, maxIn: 30 },
  'গলা': { guideBn: 'গলার চারপাশে এক আঙুল ফাঁকা রেখে মাপ।', minIn: 11, maxIn: 22 },
  'কবজি': { guideBn: 'কবজির আরামদায়ক গোল মাপ।', minIn: 6, maxIn: 14 },
  'নিচের ঘের': { guideBn: 'পোশাকের নিচের অংশের মোট ঘের।', minIn: 28, maxIn: 80 },
  'হিপ': { guideBn: 'হিপের সবচেয়ে প্রশস্ত অংশে সমান্তরাল গোল মাপ।', minIn: 26, maxIn: 64 },
  'কোমর': { guideBn: 'যেখানে পায়জামা বাঁধবেন সেই অংশের গোল মাপ।', minIn: 20, maxIn: 56 },
  'রান': { guideBn: 'উরুর প্রশস্ত অংশের আরামদায়ক মাপ।', minIn: 14, maxIn: 38 },
  'মুহুরি': { guideBn: 'পায়ের নিচের ঘের বা মুখের মাপ।', minIn: 5, maxIn: 22 },
};

const baseProductFee = new Map<string, number>(
  seedAsset.products.map((p) => [p.id, p.fee_minor]),
);
const wearerById = new Map(seedAsset.wearers.map((w) => [w.id, w]));
const customerById = new Map(seedAsset.customers.map((c) => [c.id, c]));
const productTitleById = new Map(seedAsset.products.map((p) => [p.id, p.title]));
const primarySupplier = seedAsset.suppliers[0];
const primaryRoll = seedAsset.rolls[0];
const primaryOrder = seedAsset.orders[0];

const derivedTemplates: MeasurementTemplate[] = measurementAsset.map((tpl) => {
  const garment = tpl.garment as GarmentCategory;
  return {
    garment,
    labelBn: GARMENT_LABEL_BN[garment],
    version: tpl.version,
    dimensions: tpl.fields.map((f) => {
      const meta = MEASUREMENT_GUIDE_BY_LABEL[f.label] ?? {
        guideBn: 'মাস্টারের নির্দেশনা অনুযায়ী ফিতা সমান্তরাল রেখে মাপ নিন। নিজে থেকে সেলাইয়ের ছাড় যোগ করবেন না।',
        minIn: 4,
        maxIn: 80,
      };
      return {
        code: f.code,
        labelBn: f.label,
        guideBn: meta.guideBn,
        required: f.required,
        minIn: meta.minIn,
        maxIn: meta.maxIn,
      };
    }),
  };
});

const derivedPayments: PaymentEntry[] = (() => {
  let runningDue = primaryOrder.total_minor;
  return seedAsset.payments.map((pay, idx) => {
    const method: PaymentMethod = pay.mode.toLowerCase() === 'cash' ? 'cash' : 'bkash';
    runningDue -= pay.amount_minor;
    return {
      id: pay.id,
      receiptNo: `MR-2026-00${idx + 1}`,
      orderId: pay.order,
      customerId: primaryOrder.customer,
      amountMinor: pay.amount_minor,
      method,
      methodLabelBn:
        pay.mode === 'Cash'
          ? paymentMethodLabelBn('cash')
          : 'ডেমো ওয়ালেট (নমুনা)',
      reference: `${pay.mode.toUpperCase()}-${pay.id}`,
      state: pay.state === 'Received' ? 'Succeeded' : 'Pending',
      collectedBy: pay.mode === 'Cash' ? 'ক্যাশিয়ার (নমুনা)' : 'অনলাইন ডেমো',
      createdAtUtc: idx === 0 ? '2026-12-18T08:15:00Z' : '2026-12-20T10:30:00Z',
      balanceAfterMinor: runningDue,
    };
  });
})();

const totalPaidMinor = derivedPayments
  .filter((p) => p.state === 'Succeeded')
  .reduce((sum, p) => sum + p.amountMinor, 0);

const derivedPieces: OrderPiece[] = primaryOrder.pieces.map((pc, idx) => {
  const category = pc.item as GarmentCategory;
  const feeMinor = baseProductFee.get(pc.item) ?? 80000;
  const wearer = wearerById.get(pc.wearer);
  return {
    id: pc.id,
    pieceNo: `${primaryOrder.id}-${String.fromCharCode(65 + idx)}`,
    orderId: primaryOrder.id,
    wearerId: pc.wearer,
    wearerNameBn: wearer?.name ?? pc.wearer,
    productId: category === 'panjabi' ? 'P1' : category === 'jubba' ? 'P2' : 'P3',
    productNameBn: productTitleById.get(pc.item) ?? GARMENT_LABEL_BN[category],
    category,
    fabricSource: pc.source === 'customer' ? 'customer' : 'shop',
    custodyTag: pc.source === 'customer' ? 'CUST-001' : undefined,
    designSnapshot:
      category === 'jubba'
        ? { collar: 'ব্যান্ড কলার', fit: 'রিল্যাক্সড ফিট' }
        : { collar: 'ব্যান্ড কলার', sleeve: 'ফুল হাতা', fit: 'রেগুলার ফিট' },
    specialNote: 'মাপ বাকি — দোকানে বা অনলাইনে মাপ পাওয়ার পর কাটিং শুরু হবে',
    measurementMode: 'shop',
    measurementSnapshot: null,
    measurementVerified: false,
    status: 'PendingMeasurement',
    assignedTo: 'মাস্টার (নমুনা)',
    dueDate: '2026-12-29',
    stitchingMinor: feeMinor,
    fabricMinor: 0,
    extrasMinor: 0,
    qcPassed: false,
  };
});

export const INITIAL_DEMO_SEED: DemoStoreState = {
  schemaVersion: DEMO_SCHEMA_VERSION,
  seedVersion: DEMO_SEED_VERSION,
  site: {
    brandName: 'বসুন্ধরা টেইলার্স',
    tagline: 'আপনার মাপে, আপনার পছন্দে',
    isDemo: true,
    demoNotice: 'ডেমো সংস্করণ • সব মূল্য উদাহরণ ও নমুনা তথ্য',
    address: null,
    hours: null,
    weeklyOff: null,
    phone: null,
    email: null,
    mapVerified: false,
  },
  session: {
    id: 'guest',
    role: 'guest',
    displayName: 'অতিথি',
    roleLabelBn: 'অতিথি',
  },
  customers: seedAsset.customers.map((c, idx) => ({
    id: c.id,
    nameBn: c.name,
    mobile: idx === 0 ? '01700000001' : '01700000002',
    mobileMasked: idx === 0 ? '০১৭••••০০১' : '০১৭••••০০২',
  })),
  wearers: seedAsset.customers.flatMap((c) =>
    c.wearers.map((wid) => {
      const w = wearerById.get(wid);
      const isSelf = (w?.name ?? '') === 'নিজে';
      return {
        id: wid,
        customerId: c.id,
        displayName: w?.name ?? wid,
        relationship: isSelf ? 'self' : 'family',
        relationshipLabelBn: isSelf ? 'নিজের জন্য' : 'পরিবারের সদস্য',
        active: true,
      };
    }),
  ),
  addresses: [
    {
      id: 'ADDR-1',
      customerId: 'C1',
      recipient: customerById.get('C1')?.name ?? 'নমুনা ক্রেতা',
      phone: '01700000001',
      district: 'ঢাকা',
      area: 'নমুনা এলাকা',
      details: 'বাড়ি ১২, সড়ক ৪ (কাল্পনিক ডেলিভারি ঠিকানা)',
      isPrimary: true,
    },
  ],
  products: [
    {
      id: 'P1',
      slug: 'classic-emerald-panjabi',
      code: 'BT-PNJ-01',
      nameBn: 'পাঞ্জাবি (ক্লাসিক গাঢ় সবুজ)',
      category: 'panjabi',
      categoryLabelBn: 'পাঞ্জাবি',
      colorBn: 'গাঢ় সবুজ',
      materialBn: 'মিশরীয় সুতি (নমুনা)',
      stitchingMinor: baseProductFee.get('panjabi') ?? 80000,
      estimatedDaysMin: 5,
      estimatedDaysMax: 7,
      fitBn: 'রেগুলার ফিট',
      descriptionBn:
        'দৈনন্দিন বা উৎসবের জন্য পরিপাটি ব্যান্ড কলার ও সূক্ষ্ম সেলাইযুক্ত পাঞ্জাবি। শুধু সেলাই মজুরি ও কাপড়ের দাম আলাদাভাবে হিসাব করা হয়।',
      featured: true,
      published: true,
      visualTone: '#184936',
      visualAccent: '#b89b63',
      requiredFabricYards: '2.5',
    },
    {
      id: 'P2',
      slug: 'royal-ivory-jubba',
      code: 'BT-JUB-01',
      nameBn: 'জুব্বা (আইভরি)',
      category: 'jubba',
      categoryLabelBn: 'জুব্বা',
      colorBn: 'আইভরি',
      materialBn: 'লিনেন ব্লেন্ড (নমুনা)',
      stitchingMinor: baseProductFee.get('jubba') ?? 140000,
      estimatedDaysMin: 7,
      estimatedDaysMax: 10,
      fitBn: 'রিল্যাক্সড ফিট',
      descriptionBn:
        'দীর্ঘ দৈর্ঘ্যের পরিপাটি জুব্বা, গোপন প্লাকেট ও আরামদায়ক কাঁধের কাট। নিজের বা দোকানের কাপড়ে অর্ডার করা যায়।',
      featured: true,
      published: true,
      visualTone: '#e8e4d8',
      visualAccent: '#184936',
      requiredFabricYards: '3.5',
    },
    {
      id: 'P3',
      slug: 'tailored-cotton-pajama',
      code: 'BT-PJM-01',
      nameBn: 'পায়জামা (সুতি সাদা)',
      category: 'pajama',
      categoryLabelBn: 'পায়জামা',
      colorBn: 'সাদা',
      materialBn: 'নরম সুতি (নমুনা)',
      stitchingMinor: baseProductFee.get('pajama') ?? 40000,
      estimatedDaysMin: 3,
      estimatedDaysMax: 5,
      fitBn: 'স্ট্রেট ফিট',
      descriptionBn:
        'কোমর ও মুহুরির নিখুঁত মাপে তৈরি আরামদায়ক পায়জামা। পাঞ্জাবি বা জুব্বার সঙ্গে মানানসই।',
      featured: true,
      published: true,
      visualTone: '#dce4de',
      visualAccent: '#184936',
      requiredFabricYards: '2.25',
    },
    {
      id: 'P4',
      slug: 'heritage-charcoal-panjabi',
      code: 'BT-PNJ-02',
      nameBn: 'পাঞ্জাবি (হেরিটেজ চারকোল)',
      category: 'panjabi',
      categoryLabelBn: 'পাঞ্জাবি',
      colorBn: 'কালো',
      materialBn: 'টেক্সচার্ড কটন (নমুনা)',
      stitchingMinor: baseProductFee.get('panjabi') ?? 80000,
      estimatedDaysMin: 6,
      estimatedDaysMax: 8,
      fitBn: 'স্লিম ফিট',
      descriptionBn:
        'আধুনিক স্লিম ফিট ও কাফ বোতামসহ পরিপাটি চারকোল পাঞ্জাবি। চাইলে হালকা এমব্রয়ডারি যুক্ত করা যাবে।',
      featured: true,
      published: true,
      visualTone: '#1d2420',
      visualAccent: '#b89b63',
      requiredFabricYards: '2.5',
    },
  ],
  fabrics: [
    {
      id: 'F1',
      code: 'FAB-GRN-01',
      nameBn: 'গাঢ় সবুজ প্রিমিয়াম সুতি',
      typeBn: '১০০% সুতি (নমুনা)',
      colorBn: 'গাঢ় সবুজ',
      swatchHex: '#184936',
      widthIn: '56',
      pricePerYardMinor: primaryRoll.sell_minor,
      availableYards: String(Number(primaryRoll.qty) - Number(primaryRoll.reserved)),
      reservedYards: String(Number(primaryRoll.reserved)),
      published: true,
    },
    {
      id: 'F2',
      code: 'FAB-IVR-01',
      nameBn: 'আইভরি কটন লিনেন',
      typeBn: 'কটন লিনেন (নমুনা)',
      colorBn: 'আইভরি',
      swatchHex: '#efeade',
      widthIn: '58',
      pricePerYardMinor: 52000,
      availableYards: '48',
      reservedYards: '0',
      published: true,
    },
    {
      id: 'F3',
      code: 'FAB-WHT-01',
      nameBn: 'ধবধবে সাদা কম্বড কটন',
      typeBn: 'কম্বড কটন (নমুনা)',
      colorBn: 'সাদা',
      swatchHex: '#f6f7f4',
      widthIn: '44',
      pricePerYardMinor: 32000,
      availableYards: '60',
      reservedYards: '0',
      published: true,
    },
    {
      id: 'F4',
      code: 'FAB-BLK-01',
      nameBn: 'চারকোল টেক্সচার্ড সুতি',
      typeBn: 'টেক্সচার্ড সুতি (নমুনা)',
      colorBn: 'কালো',
      swatchHex: '#232825',
      widthIn: '56',
      pricePerYardMinor: 48000,
      availableYards: '34',
      reservedYards: '0',
      published: true,
    },
  ],
  designOptions: [
    { id: 'col-band', group: 'collar', groupLabelBn: 'কলার', labelBn: 'ব্যান্ড কলার', feeMinor: 0, categories: ['panjabi', 'jubba'] },
    { id: 'col-shirt', group: 'collar', groupLabelBn: 'কলার', labelBn: 'শার্ট কলার', feeMinor: 10000, categories: ['panjabi'] },
    { id: 'col-mandarin', group: 'collar', groupLabelBn: 'কলার', labelBn: 'নরম ম্যান্ডারিন', feeMinor: 5000, categories: ['panjabi', 'jubba'] },
    { id: 'slv-full', group: 'sleeve', groupLabelBn: 'হাতা', labelBn: 'ফুল হাতা', feeMinor: 0, categories: ['panjabi', 'jubba'] },
    { id: 'slv-three', group: 'sleeve', groupLabelBn: 'হাতা', labelBn: 'থ্রি-কোয়ার্টার', feeMinor: 0, categories: ['panjabi'] },
    { id: 'cuf-plain', group: 'cuff', groupLabelBn: 'কাফ', labelBn: 'সাধারণ কাফ', feeMinor: 0, categories: ['panjabi', 'jubba'] },
    { id: 'cuf-button', group: 'cuff', groupLabelBn: 'কাফ', labelBn: 'বোতাম কাফ', feeMinor: 8000, categories: ['panjabi', 'jubba'] },
    { id: 'pkt-side', group: 'pocket', groupLabelBn: 'পকেট', labelBn: 'দুই পাশে পকেট', feeMinor: 0, categories: ['panjabi', 'jubba', 'pajama'] },
    { id: 'pkt-chest', group: 'pocket', groupLabelBn: 'পকেট', labelBn: 'বুক পকেটসহ', feeMinor: 5000, categories: ['panjabi', 'jubba'] },
    { id: 'btn-std', group: 'button', groupLabelBn: 'বোতাম', labelBn: 'সাধারণ বোতাম', feeMinor: 0, categories: ['panjabi', 'jubba'] },
    { id: 'btn-wood', group: 'button', groupLabelBn: 'বোতাম', labelBn: 'কাঠের বোতাম', feeMinor: 10000, categories: ['panjabi', 'jubba'] },
    { id: 'fit-reg', group: 'fit', groupLabelBn: 'ফিটিং', labelBn: 'রেগুলার ফিট', feeMinor: 0, categories: ['panjabi', 'jubba', 'pajama'] },
    { id: 'fit-slim', group: 'fit', groupLabelBn: 'ফিটিং', labelBn: 'স্লিম ফিট', feeMinor: 0, categories: ['panjabi', 'pajama'] },
    { id: 'fit-loose', group: 'fit', groupLabelBn: 'ফিটিং', labelBn: 'রিল্যাক্সড ফিট', feeMinor: 0, categories: ['panjabi', 'jubba', 'pajama'] },
    { id: 'emb-none', group: 'embroidery', groupLabelBn: 'এমব্রয়ডারি', labelBn: 'নেই', feeMinor: 0, categories: ['panjabi', 'jubba'] },
    { id: 'emb-light', group: 'embroidery', groupLabelBn: 'এমব্রয়ডারি', labelBn: 'কলার ও প্লাকেটে হালকা কাজ', feeMinor: 35000, categories: ['panjabi', 'jubba'] },
    { id: 'wst-draw', group: 'waist', groupLabelBn: 'কোমর', labelBn: 'ফিতা (ড্র-স্ট্রিং)', feeMinor: 0, categories: ['pajama'] },
    { id: 'wst-elastic', group: 'waist', groupLabelBn: 'কোমর', labelBn: 'ইলাস্টিকসহ ফিতা', feeMinor: 5000, categories: ['pajama'] },
    { id: 'muh-plain', group: 'muhuri', groupLabelBn: 'মুহুরি', labelBn: 'সাধারণ মুহুরি', feeMinor: 0, categories: ['pajama'] },
    { id: 'muh-stiff', group: 'muhuri', groupLabelBn: 'মুহুরি', labelBn: 'বখরম মুহুরি', feeMinor: 4000, categories: ['pajama'] },
  ],
  measurementTemplates: derivedTemplates,
  measurements: [
    {
      id: 'M-101',
      wearerId: 'W1',
      customerId: 'C1',
      garment: 'panjabi',
      revision: 1,
      unit: 'in',
      values: {
        panjabi_1: { code: 'panjabi_1', rawInput: '42', unit: 'in', canonicalMm: 1066.8 },
        panjabi_2: { code: 'panjabi_2', rawInput: '38', unit: 'in', canonicalMm: 965.2 },
        panjabi_3: { code: 'panjabi_3', rawInput: '35', unit: 'in', canonicalMm: 889.0 },
        panjabi_4: { code: 'panjabi_4', rawInput: '17.5', unit: 'in', canonicalMm: 444.5 },
        panjabi_5: { code: 'panjabi_5', rawInput: '24', unit: 'in', canonicalMm: 609.6 },
      },
      measuredBy: 'মাস্টার (নমুনা)',
      verifiedBy: 'মাস্টার (নমুনা)',
      verifiedAtUtc: '2026-12-10T06:00:00Z',
      createdAtUtc: '2026-12-10T05:30:00Z',
      status: 'Verified',
    },
    {
      id: 'M-102',
      wearerId: 'W1',
      customerId: 'C1',
      garment: 'pajama',
      revision: 1,
      unit: 'in',
      values: {
        pajama_1: { code: 'pajama_1', rawInput: '32', unit: 'in', canonicalMm: 812.8 },
        pajama_2: { code: 'pajama_2', rawInput: '38', unit: 'in', canonicalMm: 965.2 },
        pajama_3: { code: 'pajama_3', rawInput: '39', unit: 'in', canonicalMm: 990.6 },
        pajama_5: { code: 'pajama_5', rawInput: '14', unit: 'in', canonicalMm: 355.6 },
      },
      measuredBy: 'মাস্টার (নমুনা)',
      verifiedBy: 'মাস্টার (নমুনা)',
      verifiedAtUtc: '2026-12-10T06:10:00Z',
      createdAtUtc: '2026-12-10T05:45:00Z',
      status: 'Verified',
    },
  ],
  orders: [
    {
      id: primaryOrder.id,
      revision: primaryOrder.revision,
      customerId: primaryOrder.customer,
      customerNameBn: customerById.get(primaryOrder.customer)?.name ?? 'নমুনা ক্রেতা',
      customerMobileMasked: '০১৭••••০০১',
      channel: 'counter',
      state: 'Confirmed',
      deliveryMethod: 'pickup',
      requestedDate: '2026-12-28',
      promisedDate: '2026-12-29',
      quoteVersion: 'Q1',
      stitchingMinor: primaryOrder.total_minor,
      fabricMinor: 0,
      extrasMinor: 0,
      deliveryMinor: 0,
      discountMinor: 0,
      totalMinor: primaryOrder.total_minor,
      paidMinor: totalPaidMinor,
      dueMinor: primaryOrder.total_minor - totalPaidMinor,
      createdAtUtc: '2026-12-18T08:00:00Z',
      pieces: derivedPieces,
      payments: derivedPayments,
    },
  ],
  rolls: [
    {
      id: primaryRoll.id,
      code: primaryRoll.id,
      fabricId: 'F1',
      fabricNameBn: 'গাঢ় সবুজ প্রিমিয়াম সুতি',
      supplierId: primaryRoll.supplier,
      supplierNameBn: primarySupplier.name,
      colorBn: 'গাঢ় সবুজ',
      widthIn: '56',
      totalYards: primaryRoll.qty,
      reservedYards: primaryRoll.reserved,
      usedYards: '0.000',
      wasteYards: '0.000',
      uom: 'yd',
      purchaseRateMinor: 21000,
      lowStockThreshold: '15.000',
    },
    {
      id: 'R2',
      code: 'R2',
      fabricId: 'F2',
      fabricNameBn: 'আইভরি কটন লিনেন',
      supplierId: primaryRoll.supplier,
      supplierNameBn: primarySupplier.name,
      colorBn: 'আইভরি',
      widthIn: '58',
      totalYards: '48.000',
      reservedYards: '0.000',
      usedYards: '0.000',
      wasteYards: '0.000',
      uom: 'yd',
      purchaseRateMinor: 36000,
      lowStockThreshold: '12.000',
    },
  ],
  custody: [
    {
      id: 'CUST-1',
      tag: 'CUST-001',
      customerId: 'C1',
      customerNameBn: customerById.get('C1')?.name ?? 'নমুনা ক্রেতা',
      orderId: primaryOrder.id,
      pieceId: primaryOrder.pieces[0].id,
      descriptionBn: 'গ্রাহকের নিজস্ব কাপড় (নমুনা)',
      receivedYards: '5.000',
      usedYards: '4.000',
      wasteYards: '0.000',
      returnedYards: '1.000',
      uom: 'yd',
      receivedAtUtc: '2026-12-18T08:05:00Z',
    },
  ],
  suppliers: [
    {
      id: primarySupplier.id,
      nameBn: primarySupplier.name,
      phone: '০১৭••••৯০১',
      addressBn: 'নমুনা মার্কেট, ঢাকা',
      totalPurchaseMinor: 2100000,
      paidMinor: 1500000,
      dueMinor: 600000,
    },
  ],
  cartBySession: {},
  idempotencyKeys: {},
  quoteCounter: 1002,
  orderCounter: 1002,
  faqs: [
    {
      id: 'faq-1',
      topic: 'measurement',
      topicLabelBn: 'মাপ',
      questionBn: 'নিজের কাপড় দেওয়া যাবে?',
      answerBn: 'অর্ডারে নিজের কাপড় নির্বাচন করুন। কাপড় জমার পর আলাদা ট্যাগ নম্বরে হিসাব রাখা হবে এবং দোকানের স্টকের সঙ্গে মেশানো হবে না।',
    },
    {
      id: 'faq-2',
      topic: 'measurement',
      topicLabelBn: 'মাপ',
      questionBn: 'কীভাবে মাপ দেব?',
      answerBn: 'আপনি অনলাইনে নিজেই মাপ দিতে পারবেন (নতুন অথবা আগের সংরক্ষিত মাপ বেছে) অথবা সরাসরি দোকানে এসে মাপ দিয়ে যেতে পারবেন। বাসায় গিয়ে মাপ নেওয়ার সেবা নেই।',
    },
    {
      id: 'faq-3',
      topic: 'order',
      topicLabelBn: 'অর্ডার',
      questionBn: 'অর্ডার কি সঙ্গে সঙ্গে নিশ্চিত হয়?',
      answerBn: 'দোকান দাম ও সময় যাচাই করে নিশ্চিত করবে। পরিবর্তিত দাম হলে আপনার সম্মতির পরেই কাটিং শুরু হবে।',
    },
    {
      id: 'faq-4',
      topic: 'pricing',
      topicLabelBn: 'মূল্য',
      questionBn: 'সেলাই মজুরি ও কাপড়ের দাম কি আলাদা?',
      answerBn: 'হ্যাঁ। নিজের কাপড় দিলে কেবল সেলাই মজুরি ও নির্বাচিত বাড়তি কাজের খরচ যোগ হবে।',
    },
    {
      id: 'faq-5',
      topic: 'delivery',
      topicLabelBn: 'ডেলিভারি',
      questionBn: 'একই অর্ডারের একটি পোশাক আগে নেওয়া যাবে?',
      answerBn: 'হ্যাঁ। আংশিক ডেলিভারির মাধ্যমে প্রস্তুত পোশাক আগে সংগ্রহ করা যাবে এবং বাকি পোশাক চলমান থাকবে।',
    },
  ],
  policies: [
    {
      slug: 'privacy-policy',
      titleBn: 'গোপনীয়তা নীতি (খসড়া)',
      status: 'draft',
      effectiveDate: 'খসড়া — প্রকাশের আগে অনুমোদন প্রয়োজন',
      sections: [
        {
          headingBn: 'মাপ, ফোন ও ছবি কেন নেওয়া হয়',
          bodyBn: 'আপনার পছন্দের পোশাক তৈরি, ট্রায়াল ও ডেলিভারির সমন্বয়ের জন্যই নাম, মোবাইল নম্বর এবং পোশাকের মাপ সংরক্ষণ করা হয়।',
        },
        {
          headingBn: 'কারা তথ্য দেখেন',
          bodyBn: 'কেবল দায়িত্বপ্রাপ্ত মাস্টার ও কারিগর প্রয়োজনীয় মাপ দেখেন। কারিগরকে গ্রাহকের ফোন নম্বর বা ক্রয়মূল্য দেখানো হয় না।',
        },
      ],
    },
    {
      slug: 'terms',
      titleBn: 'শর্তাবলি (খসড়া)',
      status: 'draft',
      effectiveDate: 'খসড়া — প্রকাশের আগে অনুমোদন প্রয়োজন',
      sections: [
        {
          headingBn: 'দাম ও তারিখ নিশ্চিতকরণ',
          bodyBn: 'অনলাইন অনুরোধের পর দোকান দাম ও সম্ভাব্য তারিখ চূড়ান্ত করবে। অগ্রিমের হার মালিক কর্তৃক নির্ধারিত ও অনুমোদিত হওয়ার পর কার্যকর হবে।',
        },
        {
          headingBn: 'নিজের কাপড়ের দায়িত্ব',
          bodyBn: 'গ্রাহকের আনা কাপড় আলাদা ট্যাগে সংরক্ষণ করা হয় এবং ব্যবহার ও অবশিষ্ট ফেরতের হিসাব আলাদা খাতায় থাকে।',
        },
      ],
    },
    {
      slug: 'return-policy',
      titleBn: 'ফেরত ও সংশোধন নীতি (খসড়া)',
      status: 'draft',
      effectiveDate: 'খসড়া — প্রকাশের আগে অনুমোদন প্রয়োজন',
      sections: [
        {
          headingBn: 'কাটিংয়ের আগে পরিবর্তন',
          bodyBn: 'কাটিং শুরু হওয়ার আগে নকশা বা তারিখ পরিবর্তনের অনুরোধ করা যাবে।',
        },
        {
          headingBn: 'কাটিংয়ের পরে সংশোধন',
          bodyBn: 'কাটিং শেষ হলে ফিটিং সংশোধনের জন্য ট্রায়াল বা সহায়তা পাতা থেকে আবেদন করা যাবে। অনুমোদনহীন টাকা ফেরতের কোনো প্রতিশ্রুতি নেই।',
        },
      ],
    },
  ],
};
