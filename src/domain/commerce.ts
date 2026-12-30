/**
 * Phase 06 — Normalized Readymade & Custom Tailoring Commerce Domain Types
 * Preserves existing 42-table seed contracts while extending the commerce model cleanly.
 */

export type CommerceItemType = 'READYMADE' | 'CUSTOM';

export type OrderProductionStage =
  | 'measurement_pending'
  | 'confirmed'
  | 'cutting'
  | 'stitching'
  | 'quality_check'
  | 'ready'
  | 'shipped'
  | 'delivered';

export const ORDER_STAGE_ORDER: readonly OrderProductionStage[] = [
  'measurement_pending',
  'confirmed',
  'cutting',
  'stitching',
  'quality_check',
  'ready',
  'shipped',
  'delivered',
] as const;

export const ORDER_STAGE_LABELS: Readonly<
  Record<OrderProductionStage, { bn: string; en: string }>
> = {
  measurement_pending: { bn: 'মাপ অপেক্ষমাণ', en: 'Measurement Pending' },
  confirmed: { bn: 'অর্ডার নিশ্চিত', en: 'Confirmed' },
  cutting: { bn: 'কাটিং চলছে', en: 'Cutting' },
  stitching: { bn: 'সেলাই চলছে', en: 'Stitching' },
  quality_check: { bn: 'মান যাচাই', en: 'Quality Check' },
  ready: { bn: 'ডেলিভারির জন্য প্রস্তুত', en: 'Ready' },
  shipped: { bn: 'পাঠানো হয়েছে', en: 'Shipped' },
  delivered: { bn: 'ডেলিভারি সম্পন্ন', en: 'Delivered' },
};

export type MeasurementUnit = 'in' | 'cm';
export type MeasurementMethod = 'new' | 'profile' | 'showroom';
export type MeasurementRecordStatus = 'provided' | 'pending_showroom' | 'staff_approved';

export interface BilingualText {
  bn: string;
  en: string;
}

/* =====================================================================
 * A. READYMADE DRESS — Normalized Catalog Tables
 * ===================================================================== */

export type ReadymadeCategorySlug =
  | 'panjabi'
  | 'jubba'
  | 'koti'
  | 'shirt'
  | 'pant'
  | 'suit'
  | 'sherwani';

export interface RmSizeGuideRow {
  size_code: 'M' | 'L' | 'XL' | 'XXL' | 'XXXL';
  chest_in: string;
  length_in: string;
  shoulder_in: string;
  waist_in?: string;
  sleeve_in?: string;
}

export interface RmCategory {
  id: string;
  slug: ReadymadeCategorySlug;
  name_bn: string;
  name_en: string;
  description_bn: string;
  description_en: string;
  sort_order: number;
  size_guide: RmSizeGuideRow[];
  is_active: boolean;
  is_demo_seed?: boolean;
  _version?: number;
}

export interface RmColor {
  id: string;
  code: string;
  name_bn: string;
  name_en: string;
  hex: string;
}

export interface RmSize {
  id: string;
  code: 'M' | 'L' | 'XL' | 'XXL' | 'XXXL';
  label_bn: string;
  label_en: string;
  sort_order: number;
}

export interface RmProduct {
  id: string;
  slug: string;
  category_id: string;
  category_slug: ReadymadeCategorySlug;
  name_bn: string;
  name_en: string;
  short_desc_bn: string;
  short_desc_en: string;
  details_bn: string;
  details_en: string;
  fabric_summary_bn: string;
  fabric_summary_en: string;
  care_bn: string;
  care_en: string;
  fit_bn: string;
  fit_en: string;
  base_price_bdt: number;
  badge_bn?: string;
  badge_en?: string;
  featured: boolean;
  is_active: boolean;
  is_demo_seed?: boolean;
  _version?: number;
}

export interface RmImage {
  id: string;
  product_id: string;
  color_id: string | null;
  url: string;
  alt_bn: string;
  alt_en: string;
  sort_order: number;
}

export interface RmVariant {
  id: string;
  product_id: string;
  color_id: string;
  size_id: string;
  sku: string;
  price_bdt: number;
  stock_qty: number;
  low_stock_threshold: number;
  is_active: boolean;
  _version?: number;
}

export interface RmProductCardDto {
  id: string;
  slug: string;
  category_id: string;
  category_slug: ReadymadeCategorySlug;
  category_name_bn: string;
  category_name_en: string;
  name_bn: string;
  name_en: string;
  short_desc_bn: string;
  short_desc_en: string;
  badge_bn?: string;
  badge_en?: string;
  min_price_bdt: number;
  max_price_bdt: number;
  total_stock: number;
  in_stock: boolean;
  primary_image: string;
  secondary_image?: string;
  colors: Array<{ id: string; code: string; name_bn: string; name_en: string; hex: string }>;
  sizes: Array<'M' | 'L' | 'XL' | 'XXL' | 'XXXL'>;
  featured: boolean;
}

export interface RmProductDetailDto extends RmProduct {
  category: RmCategory;
  colors: RmColor[];
  sizes: RmSize[];
  images: RmImage[];
  variants: RmVariant[];
}

/* =====================================================================
 * B. CUSTOM TAILORING — Normalized Configurator Tables
 * ===================================================================== */

export interface CtFabricCountry {
  id: string;
  code: string;
  name_bn: string;
  name_en: string;
  origin_region_bn: string;
  origin_region_en: string;
  summary_bn: string;
  summary_en: string;
  specialty_bn: string;
  specialty_en: string;
  hero_image: string;
  sort_order: number;
  is_active: boolean;
  is_demo_seed?: boolean;
  _version?: number;
}

export interface CtFabric {
  id: string;
  country_id: string;
  code: string;
  name_bn: string;
  name_en: string;
  composition_bn: string;
  composition_en: string;
  weave_bn: string;
  weave_en: string;
  description_bn: string;
  description_en: string;
  gsm: number;
  width_in: number;
  unit: 'yard';
  price_per_unit_bdt: number;
  image_url: string;
  texture_note_bn: string;
  texture_note_en: string;
  stock_yards: number;
  is_active: boolean;
  source_note: string;
  is_demo_seed?: boolean;
  _version?: number;
}

export interface CtFabricVariant {
  id: string;
  fabric_id: string;
  color_name_bn: string;
  color_name_en: string;
  hex: string;
  stock_yards: number;
  image_url: string;
  sku: string;
  is_active: boolean;
  _version?: number;
}

export interface CtGarmentType {
  id: string;
  slug: string;
  name_bn: string;
  name_en: string;
  description_bn: string;
  description_en: string;
  image_url: string;
  lead_days: number;
  is_active: boolean;
  sort_order: number;
  _version?: number;
}

export interface CtFabricGarmentCompat {
  id: string;
  fabric_id: string;
  garment_type_id: string;
  is_recommended?: boolean;
}

export type DesignOptionGroupKey =
  | 'collar'
  | 'sleeve'
  | 'cuff'
  | 'pocket'
  | 'button'
  | 'fit'
  | 'length'
  | 'hem'
  | 'embroidery'
  | 'lapel'
  | 'placket'
  | 'lining';

export interface CtDesignOption {
  id: string;
  garment_type_id: string;
  group_key: DesignOptionGroupKey;
  label_bn: string;
  label_en: string;
  required: boolean;
  sort_order: number;
  is_active: boolean;
}

export interface CtDesignValue {
  id: string;
  option_id: string;
  code: string;
  label_bn: string;
  label_en: string;
  description_bn: string;
  description_en: string;
  extra_price_bdt: number;
  preview_swatch_hex?: string;
  illustration_key?: string;
  is_default: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface CtDesignCompatRule {
  id: string;
  garment_type_id: string;
  source_value_id: string;
  incompatible_value_id: string;
  reason_bn: string;
  reason_en: string;
  is_active: boolean;
}

export interface CtSettings {
  id: 'CT-SETTINGS';
  showroom_measurement_enabled: boolean;
  showroom_note_bn: string;
  showroom_note_en: string;
  _version?: number;
}

export interface CtMeasurementField {
  key: string;
  label_bn: string;
  label_en: string;
  guide_bn: string;
  guide_en: string;
  required: boolean;
  min_in: number;
  max_in: number;
  default_in: number;
}

export interface CtMeasurementTemplate {
  id: string;
  garment_type_id: string;
  title_bn: string;
  title_en: string;
  fields: CtMeasurementField[];
  _version?: number;
}

export interface CtMeasurementProfile {
  id: string;
  customer_id: string;
  label: string;
  garment_type_id: string;
  unit: MeasurementUnit;
  values_in: Record<string, number>;
  notes: string;
  created_at: string;
  updated_at: string;
  _version?: number;
}

export interface CtConsumptionRule {
  id: string;
  garment_type_id: string;
  /** Baseline yards at reference width and reference body measurements */
  base_yards: number;
  reference_width_in: number;
  length_key: string;
  reference_length_in: number;
  /** Extra yards added per inch above reference length */
  per_extra_length_in_yards: number;
  chest_key: string;
  reference_chest_in: number;
  /** Extra yards added per inch above reference chest/waist */
  per_extra_chest_in_yards: number;
  min_yards: number;
  max_yards: number;
  rounding_step_yards: number;
  note_bn: string;
  note_en: string;
  is_demo_rule: boolean;
  _version?: number;
}

export interface CtTailoringCharge {
  id: string;
  garment_type_id: string;
  base_charge_bdt: number;
  express_surcharge_bdt: number;
  tax_rate: number;
  is_active: boolean;
  _version?: number;
}

export interface CtConfigurationSnapshot {
  country_id: string;
  country_name_bn: string;
  country_name_en: string;
  fabric_id: string;
  fabric_name_bn: string;
  fabric_name_en: string;
  fabric_variant_id: string;
  fabric_color_bn: string;
  fabric_color_en: string;
  fabric_color_hex: string;
  fabric_width_in: number;
  fabric_price_per_yard_bdt: number;
  garment_type_id: string;
  garment_name_bn: string;
  garment_name_en: string;
  selected_options: Array<{
    option_id: string;
    group_key: DesignOptionGroupKey;
    label_bn: string;
    label_en: string;
    value_id: string;
    value_code?: string;
    value_label_bn: string;
    value_label_en: string;
    extra_price_bdt: number;
  }>;
  measurement_method: MeasurementMethod;
  measurement_status: MeasurementRecordStatus;
  measurement_unit: MeasurementUnit;
  measurements_in: Record<string, number>;
  measurement_profile_id?: string;
  measurement_approved_by?: string;
  measurement_approved_at?: string;
  required_yards: number;
  consumption_rule_id: string;
  fabric_cost_bdt: number;
  tailoring_charge_bdt: number;
  customization_cost_bdt: number;
  price_is_estimate: boolean;
  is_demo_formula: boolean;
}

/* =====================================================================
 * C. UNIFIED COMMERCE ORDERS, ITEMS, STATUS HISTORY & STOCK LEDGER
 * ===================================================================== */

export interface CommerceOrderItem {
  id: string;
  order_id: string;
  item_type: CommerceItemType;
  qty: number;
  unit_price_bdt: number;
  line_total_bdt: number;
  /** Immutable readymade snapshot when item_type === 'READYMADE' */
  readymade_snapshot?: {
    product_id: string;
    product_slug: string;
    product_name_bn: string;
    product_name_en: string;
    variant_id: string;
    sku: string;
    color_name_bn: string;
    color_name_en: string;
    color_hex: string;
    size_code: string;
    image_url: string;
    unit_price_bdt: number;
  };
  /** Immutable custom tailoring snapshot when item_type === 'CUSTOM' */
  custom_snapshot?: CtConfigurationSnapshot;
}

export interface CommerceOrderStatusEntry {
  id: string;
  order_id: string;
  stage: OrderProductionStage;
  note_bn: string;
  note_en: string;
  updated_by: string;
  created_at: string;
}

export type PaymentProviderId =
  | 'sslcommerz'
  | 'bank_transfer'
  | 'bkash'
  | 'nagad'
  | 'rocket'
  | 'upay'
  | 'cash';

export type PaymentLifecycleStatus =
  | 'PAYMENT_PENDING'
  | 'PROCESSING'
  | 'SIMULATED_SUCCESS'
  | 'PAYMENT_PENDING_VERIFICATION'
  | 'VERIFIED_PAID'
  | 'REJECTED'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REFUNDED';

export interface CommercePaymentRecord {
  payment_id: string;
  order_ref: string | null;
  customer_ref: string | null;
  provider: PaymentProviderId;
  payment_method: PaymentProviderId;
  bank_code?: string;
  submitted_tx_ref?: string;
  amount_bdt: number;
  currency: 'BDT';
  payment_mode: 'simulation' | 'live';
  status: PaymentLifecycleStatus;
  transaction_ref: string;
  idempotency_key: string;
  verification_status: 'simulated' | 'pending_verification' | 'unverified' | 'verified';
  payload_fingerprint: string;
  failure_reason?: string;
  created_at: string;
  updated_at: string;
  _version?: number;
}

export interface CommerceOrder {
  id: string;
  order_no: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  delivery_method: 'pickup' | 'courier_narayanganj' | 'courier_bd';
  delivery_address: string;
  payment_method:
    | PaymentProviderId
    | 'cash_on_delivery'
    | 'bkash_sim'
    | 'nagad_sim'
    | 'bank_sim';
  payment_status: 'unpaid' | 'partial' | 'paid' | PaymentLifecycleStatus;
  payment_id?: string;
  transaction_ref?: string;
  payment_mode?: 'simulation' | 'live';
  is_payment_simulation: true;
  subtotal_bdt: number;
  discount_bdt: number;
  discount_code?: string;
  tax_bdt: number;
  delivery_fee_bdt: number;
  total_bdt: number;
  stage: OrderProductionStage;
  measurement_pending?: boolean;
  price_confirmed?: boolean;
  notes: string;
  idempotency_key?: string;
  created_at: string;
  updated_at: string;
  _version?: number;
}

export interface CommerceStockMovement {
  id: string;
  target_type: 'READYMADE_VARIANT' | 'FABRIC_VARIANT';
  target_id: string;
  delta: number;
  reason: 'order_placed' | 'admin_adjustment' | 'order_cancelled';
  ref_order_id?: string;
  note: string;
  created_by: string;
  created_at: string;
}

/* =====================================================================
 * D. CLIENT DRAFT & DIRECT CHECKOUT TYPES
 * ===================================================================== */

export interface ReadymadeCartItem {
  variant_id: string;
  product_id: string;
  slug: string;
  name_bn: string;
  name_en: string;
  color_name_bn: string;
  color_name_en: string;
  color_hex: string;
  size_code: string;
  sku: string;
  image_url: string;
  unit_price_bdt: number;
  qty: number;
}

export interface DirectCheckoutPayload {
  source: 'buy_now' | 'custom_tailoring' | 'readymade_cart';
  created_at: string;
  readymade_items?: Array<{ variant_id: string; qty: number }>;
  custom_config?: {
    country_id: string;
    fabric_id: string;
    fabric_variant_id: string;
    garment_type_id: string;
    option_selections: Record<string, string>;
    measurement_method?: MeasurementMethod;
    measurement_unit: MeasurementUnit;
    measurements_in: Record<string, number>;
    measurement_profile_id?: string;
    qty: number;
  };
}

export interface CustomTailoringDraft {
  step: number;
  country_id: string;
  fabric_id: string;
  fabric_variant_id: string;
  garment_type_id: string;
  option_selections: Record<string, string>;
  measurement_method?: MeasurementMethod;
  measurement_unit: MeasurementUnit;
  measurements_in: Record<string, number>;
  measurement_profile_id?: string;
  measurement_confirmed?: boolean;
  qty: number;
  updated_at: string;
}

export interface CommerceQuoteResponse {
  currency: 'BDT';
  items: Array<{
    item_type: CommerceItemType;
    qty: number;
    unit_price_bdt: number;
    line_total_bdt: number;
    summary_bn: string;
    summary_en: string;
    readymade_snapshot?: CommerceOrderItem['readymade_snapshot'];
    custom_snapshot?: CtConfigurationSnapshot;
  }>;
  subtotal_bdt: number;
  discount_bdt: number;
  discount_code?: string;
  tax_bdt: number;
  delivery_fee_bdt: number;
  total_bdt: number;
  is_demo_pricing: true;
}
