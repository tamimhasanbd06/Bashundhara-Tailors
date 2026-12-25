/**
 * বসুন্ধরা টেইলার্স — ডোমেন টাইপ ও চুক্তি
 * সকল আর্থিক অঙ্ক BDT পয়সা (integer minor unit: amount_minor)।
 * দৈর্ঘ্য দশমিক স্ট্রিং + পৃথক UOM।
 * তারিখ YYYY-MM-DD, ইভেন্ট সময় UTC ও প্রদর্শন Asia/Dhaka।
 */

export type GarmentCategory = 'panjabi' | 'jubba' | 'pajama';
export type FabricSource = 'customer' | 'shop';
export type LengthUnit = 'in' | 'cm' | 'yd' | 'm';
export type MeasurementUnit = 'in' | 'cm';
export type MeasurementMode = 'previous' | 'new' | 'shop';
export type DeliveryMethod = 'pickup' | 'delivery';

export type OrderState =
  | 'Requested'
  | 'UnderReview'
  | 'AwaitingConsent'
  | 'Confirmed'
  | 'InProduction'
  | 'PartiallyDelivered'
  | 'Completed'
  | 'Cancelled';

export type PieceStatus =
  | 'PendingMeasurement'
  | 'MeasurementVerified'
  | 'PendingFabric'
  | 'ReadyToCut'
  | 'Cutting'
  | 'Sewing'
  | 'Trial'
  | 'Alteration'
  | 'QualityCheck'
  | 'Ready'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'cash' | 'bkash' | 'nagad' | 'rocket' | 'card' | 'bank';
export type PaymentState = 'Pending' | 'Succeeded' | 'Failed' | 'Cancelled' | 'Refunded';

export type UserRole =
  | 'guest'
  | 'customer'
  | 'owner'
  | 'manager'
  | 'sales'
  | 'master'
  | 'cutting'
  | 'tailor'
  | 'qc'
  | 'cashier'
  | 'accountant'
  | 'warehouse'
  | 'delivery';

export type ErrorCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'STALE_VERSION'
  | 'OUT_OF_STOCK'
  | 'VALIDATION'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'NETWORK';

export class ServiceError extends Error {
  readonly code: ErrorCode;
  readonly field?: string;

  constructor(code: ErrorCode, message: string, field?: string) {
    super(message);
    this.name = 'ServiceError';
    this.code = code;
    this.field = field;
  }
}

export interface SiteInfo {
  brandName: string;
  tagline: string;
  isDemo: boolean;
  demoNotice: string;
  address: string | null;
  hours: string | null;
  weeklyOff: string | null;
  phone: string | null;
  email: string | null;
  mapVerified: boolean;
}

export interface SessionUser {
  id: string;
  role: UserRole;
  displayName: string;
  customerId?: string;
  mobileMasked?: string;
  roleLabelBn: string;
}

export interface Wearer {
  id: string;
  customerId: string;
  displayName: string;
  relationship: 'self' | 'family' | 'other';
  relationshipLabelBn: string;
  active: boolean;
}

export interface Address {
  id: string;
  customerId: string;
  recipient: string;
  phone: string;
  district: string;
  area: string;
  details: string;
  isPrimary: boolean;
}

export interface Product {
  id: string;
  slug: string;
  code: string;
  nameBn: string;
  category: GarmentCategory;
  categoryLabelBn: string;
  colorBn: string;
  materialBn: string;
  stitchingMinor: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  fitBn: string;
  descriptionBn: string;
  featured: boolean;
  published: boolean;
  visualTone: string;
  visualAccent: string;
  requiredFabricYards: string;
  imageSrc?: string;
  styleGroupBn?: string;
}

export interface Fabric {
  id: string;
  code: string;
  nameBn: string;
  typeBn: string;
  colorBn: string;
  swatchHex: string;
  widthIn: string;
  pricePerYardMinor: number;
  availableYards: string;
  reservedYards: string;
  published: boolean;
  imageSrc?: string;
}

export interface DesignOption {
  id: string;
  group: 'collar' | 'sleeve' | 'cuff' | 'pocket' | 'button' | 'fit' | 'embroidery' | 'waist' | 'muhuri';
  groupLabelBn: string;
  labelBn: string;
  feeMinor: number;
  categories: GarmentCategory[];
}

export interface MeasurementDimension {
  code: string;
  labelBn: string;
  guideBn: string;
  required: boolean;
  minIn: number;
  maxIn: number;
}

export interface MeasurementTemplate {
  garment: GarmentCategory;
  labelBn: string;
  version: number;
  dimensions: MeasurementDimension[];
}

export interface MeasurementValue {
  code: string;
  rawInput: string;
  unit: MeasurementUnit;
  canonicalMm: number;
}

export interface MeasurementRecord {
  id: string;
  wearerId: string;
  customerId: string;
  garment: GarmentCategory;
  revision: number;
  unit: MeasurementUnit;
  values: Record<string, MeasurementValue>;
  measuredBy: string;
  verifiedBy: string | null;
  verifiedAtUtc: string | null;
  createdAtUtc: string;
  status: 'Pending' | 'Verified';
}

export interface DesignSelections {
  collar?: string;
  sleeve?: string;
  cuff?: string;
  pocket?: string;
  button?: string;
  fit?: string;
  embroidery?: string;
  waist?: string;
  muhuri?: string;
}

export interface CartLine {
  id: string;
  productId: string;
  productNameBn: string;
  category: GarmentCategory;
  wearerId: string;
  wearerNameBn: string;
  qty: number;
  fabricSource: FabricSource;
  fabricId?: string;
  fabricNameBn?: string;
  fabricYardsPerPiece?: string;
  customerFabricNote?: string;
  design: DesignSelections;
  extraFeeMinor: number;
  stitchingMinor: number;
  fabricMinor: number;
  specialNote: string;
  measurementMode: MeasurementMode;
  measurementRevision?: number;
  measurementValues?: Record<string, MeasurementValue>;
  measurementUnit?: MeasurementUnit;
  referencePhotoName?: string;
}

export interface QuoteBreakdown {
  quoteVersion: string;
  stitchingMinor: number;
  fabricMinor: number;
  extrasMinor: number;
  deliveryMinor: number;
  discountMinor: number;
  taxMinor: number;
  totalMinor: number;
  suggestedAdvanceMinor: number;
  expiresAtUtc: string;
}

export interface OrderPiece {
  id: string;
  pieceNo: string;
  orderId: string;
  wearerId: string;
  wearerNameBn: string;
  productId: string;
  productNameBn: string;
  category: GarmentCategory;
  fabricSource: FabricSource;
  fabricId?: string;
  fabricNameBn?: string;
  custodyTag?: string;
  designSnapshot: DesignSelections;
  specialNote: string;
  measurementMode: MeasurementMode;
  measurementSnapshot: MeasurementValue[] | null;
  measurementVerified: boolean;
  status: PieceStatus;
  assignedTo?: string;
  trialDate?: string;
  dueDate?: string;
  stitchingMinor: number;
  fabricMinor: number;
  extrasMinor: number;
  qcPassed: boolean;
  deliveredAtUtc?: string;
  receivedBy?: string;
}

export interface PaymentEntry {
  id: string;
  receiptNo: string;
  orderId: string;
  customerId: string;
  amountMinor: number;
  method: PaymentMethod;
  methodLabelBn: string;
  reference: string;
  state: PaymentState;
  collectedBy: string;
  createdAtUtc: string;
  balanceAfterMinor: number;
}

export interface OrderRecord {
  id: string;
  revision: number;
  customerId: string;
  customerNameBn: string;
  customerMobileMasked: string;
  channel: 'online' | 'counter';
  state: OrderState;
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: string;
  requestedDate: string;
  promisedDate: string | null;
  quoteVersion: string;
  stitchingMinor: number;
  fabricMinor: number;
  extrasMinor: number;
  deliveryMinor: number;
  discountMinor: number;
  totalMinor: number;
  paidMinor: number;
  dueMinor: number;
  pieces: OrderPiece[];
  payments: PaymentEntry[];
  createdAtUtc: string;
  notes?: string;
  cancelReason?: string;
}

export interface RollRecord {
  id: string;
  code: string;
  fabricId: string;
  fabricNameBn: string;
  supplierId: string;
  supplierNameBn: string;
  colorBn: string;
  widthIn: string;
  totalYards: string;
  reservedYards: string;
  usedYards: string;
  wasteYards: string;
  uom: 'yd' | 'm';
  purchaseRateMinor: number;
  lowStockThreshold: string;
}

export interface CustodyItem {
  id: string;
  tag: string;
  customerId: string;
  customerNameBn: string;
  orderId: string;
  pieceId: string;
  descriptionBn: string;
  receivedYards: string;
  usedYards: string;
  wasteYards: string;
  returnedYards: string;
  uom: 'yd' | 'm';
  receivedAtUtc: string;
}

export interface SupplierRecord {
  id: string;
  nameBn: string;
  phone: string;
  addressBn: string;
  totalPurchaseMinor: number;
  paidMinor: number;
  dueMinor: number;
}

export interface FaqItem {
  id: string;
  topic: 'measurement' | 'pricing' | 'order' | 'delivery';
  topicLabelBn: string;
  questionBn: string;
  answerBn: string;
}

export interface PolicyDoc {
  slug: 'privacy-policy' | 'terms' | 'return-policy';
  titleBn: string;
  status: 'draft' | 'approved';
  effectiveDate: string;
  sections: { headingBn: string; bodyBn: string }[];
}

export interface DemoStoreState {
  schemaVersion: number;
  seedVersion: number;
  site: SiteInfo;
  session: SessionUser;
  customers: {
    id: string;
    nameBn: string;
    mobile: string;
    mobileMasked: string;
  }[];
  wearers: Wearer[];
  addresses: Address[];
  products: Product[];
  fabrics: Fabric[];
  designOptions: DesignOption[];
  measurementTemplates: MeasurementTemplate[];
  measurements: MeasurementRecord[];
  orders: OrderRecord[];
  rolls: RollRecord[];
  custody: CustodyItem[];
  suppliers: SupplierRecord[];
  cartBySession: Record<string, CartLine[]>;
  idempotencyKeys: Record<string, { payloadDigest: string; orderId: string }>;
  quoteCounter: number;
  orderCounter: number;
  faqs: FaqItem[];
  policies: PolicyDoc[];
}

export interface DeskSummary {
  newOrders: number;
  pendingMeasurement: number;
  todaysTrials: number;
  todaysDeliveries: number;
  delayedPieces: number;
  totalSalesMinor: number;
  totalCollectedMinor: number;
  totalDueMinor: number;
  cashCollectedMinor: number;
  onlineCollectedMinor: number;
}
