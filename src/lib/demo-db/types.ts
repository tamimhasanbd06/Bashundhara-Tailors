import type { PaymentProviderId } from '../../domain/commerce';

export type DemoStorageKind = 'indexeddb' | 'memory-fallback';

export type DemoResetReason = 'initial' | 'expired_24h' | 'manual_admin' | 'schema_upgrade' | 'corrupt_recovery';

export interface DemoCycleMeta {
  id: 'active_cycle';
  workspace_id: string;
  schema_version: number;
  seed_version: string;
  cycle_id: string;
  initialized_at: string;
  expires_at: string;
  expires_at_ms: number;
  last_reset_at: string;
  reset_reason: DemoResetReason;
  reset_count: number;
  seeded: boolean;
}

export type DemoOrderType = 'READYMADE' | 'CUSTOM' | 'MIXED';

export type DemoOrderStatus =
  | 'measurement_pending'
  | 'pending_payment'
  | 'confirmed'
  | 'cutting'
  | 'stitching'
  | 'quality_check'
  | 'ready'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type DemoPaymentStatus =
  | 'unpaid'
  | 'initiated'
  | 'SIMULATED_SUCCESS'
  | 'SIMULATED_FAILED'
  | 'CANCELLED'
  | 'refunded';

export interface DemoCustomer {
  id: string;
  name_bn: string;
  name_en: string;
  phone: string;
  email: string;
  tier: 'regular' | 'vip' | 'new';
  is_synthetic: true;
  created_at: string;
  updated_at: string;
  workspace_id: string;
  cycle_id: string;
  source: 'baseline' | 'demo_created';
}

export interface DemoCustomerProfile {
  id: string;
  customer_id: string;
  display_name: string;
  preferred_locale: 'bn' | 'en';
  notes: string;
  updated_at: string;
  cycle_id: string;
}

export interface DemoCustomerAddress {
  id: string;
  customer_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  area: string;
  address_line: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
  cycle_id: string;
}

export interface DemoEmployee {
  id: string;
  name_bn: string;
  name_en: string;
  role: 'master_tailor' | 'cutter' | 'tailor' | 'finisher' | 'manager';
  branch_bn: string;
  is_active: boolean;
}

export interface DemoProductOverride {
  id: string; // matches rm_products.id
  product_id: string;
  name_bn?: string;
  name_en?: string;
  base_price_bdt?: number;
  archived?: boolean;
  featured?: boolean;
  updated_at: string;
  updated_by: string;
  cycle_id: string;
}

export interface DemoVariantStock {
  id: string; // matches rm_variants.id
  variant_id: string;
  product_id: string;
  sku: string;
  color_id: string;
  size_id: string;
  price_bdt: number;
  stock_qty: number;
  baseline_stock_qty: number;
  reserved_qty: number;
  low_stock_threshold: number;
  is_active: boolean;
  updated_at: string;
  cycle_id: string;
}

export interface DemoCustomProduct {
  id: string;
  slug: string;
  category_id: string;
  category_slug: string;
  name_bn: string;
  name_en: string;
  details_bn: string;
  details_en: string;
  base_price_bdt: number;
  image_url: string;
  stock_qty: number;
  sku: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  cycle_id: string;
  source: 'demo_created';
}

export interface DemoFabricOverride {
  id: string; // matches ct_fabrics.id
  fabric_id: string;
  name_bn?: string;
  name_en?: string;
  price_per_yard_bdt?: number;
  is_active?: boolean;
  updated_at: string;
  updated_by: string;
  cycle_id: string;
}

export interface DemoFabricStock {
  id: string; // matches ct_fabric_variants.id
  fabric_variant_id: string;
  fabric_id: string;
  color_name_bn: string;
  color_name_en: string;
  hex: string;
  stock_yards: number;
  baseline_stock_yards: number;
  reserved_yards: number;
  low_stock_threshold_yards: number;
  is_active: boolean;
  updated_at: string;
  cycle_id: string;
}

export interface DemoCustomFabric {
  id: string;
  country_id: string;
  name_bn: string;
  name_en: string;
  price_per_yard_bdt: number;
  stock_yards: number;
  color_hex: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  cycle_id: string;
  source: 'demo_created';
}

export interface DemoMediaBlob {
  id: string;
  entity_type: 'product' | 'fabric';
  entity_id: string;
  mime_type: string;
  size_bytes: number;
  blob: Blob;
  created_at: string;
  cycle_id: string;
}

export interface DemoOrderItem {
  id: string;
  order_id: string;
  item_type: 'readymade' | 'custom_tailoring';
  product_id?: string;
  variant_id?: string;
  category_slug?: string;
  fabric_id?: string;
  fabric_variant_id?: string;
  garment_type_id?: string;
  title_bn: string;
  title_en: string;
  sku?: string;
  color_label?: string;
  size_code?: string;
  qty: number;
  unit_price_bdt: number;
  fabric_cost_bdt: number;
  tailoring_charge_bdt: number;
  customization_charge_bdt: number;
  line_total_bdt: number;
  required_yards: number;
  fabric_consumed: boolean;
  snapshot_json: Record<string, unknown>;
  cycle_id: string;
}

export interface DemoOrder {
  id: string;
  order_no: string;
  idempotency_key: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  order_type: DemoOrderType;
  status: DemoOrderStatus;
  payment_status: DemoPaymentStatus;
  payment_method: PaymentProviderId;
  payment_ref: string | null;
  measurement_pending: boolean;
  delivery_method: 'pickup' | 'courier_narayanganj' | 'courier_bd';
  delivery_address: string;
  discount_code: string | null;
  subtotal_bdt: number;
  discount_bdt: number;
  tax_bdt: number;
  delivery_charge_bdt: number;
  total_bdt: number;
  paid_bdt: number;
  refunded_bdt: number;
  due_bdt: number;
  assigned_employee_id: string | null;
  assigned_employee_name: string | null;
  notes: string;
  is_demo: true;
  source: 'baseline' | 'demo_created';
  workspace_id: string;
  cycle_id: string;
  created_at: string;
  updated_at: string;
}

export interface DemoOrderStatusEntry {
  id: string;
  order_id: string;
  from_status: DemoOrderStatus | null;
  to_status: DemoOrderStatus;
  actor_role: 'customer' | 'employee' | 'admin' | 'system';
  actor_name: string;
  note_bn: string;
  note_en: string;
  created_at: string;
  cycle_id: string;
}

export interface DemoPaymentRecord {
  id: string;
  tx_ref: string;
  idempotency_key: string;
  order_id: string;
  order_no: string;
  customer_id: string;
  provider: PaymentProviderId;
  amount_bdt: number;
  status: DemoPaymentStatus;
  is_simulated: true;
  label_notice: 'DEMO — NOT A REAL TRANSACTION';
  created_at: string;
  updated_at: string;
  cycle_id: string;
}

export interface DemoInvoice {
  id: string;
  invoice_no: string;
  order_id: string;
  order_no: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  order_type: DemoOrderType;
  subtotal_bdt: number;
  discount_bdt: number;
  tax_bdt: number;
  delivery_charge_bdt: number;
  total_bdt: number;
  paid_bdt: number;
  due_bdt: number;
  payment_status: DemoPaymentStatus;
  payment_method: PaymentProviderId;
  payment_ref: string | null;
  items_snapshot: DemoOrderItem[];
  notice_en: 'DEMO — NOT A REAL TRANSACTION';
  notice_bn: 'ডেমো — এটি কোনো বাস্তব আর্থিক লেনদেন নয়';
  issued_at: string;
  updated_at: string;
  cycle_id: string;
}

export interface DemoStockMovement {
  id: string;
  variant_id: string;
  product_id: string;
  sku: string;
  order_id: string | null;
  movement_type: 'sale_deduction' | 'cancel_reversal' | 'admin_adjustment' | 'reservation' | 'release';
  qty_delta: number;
  stock_before: number;
  stock_after: number;
  reason: string;
  actor_name: string;
  created_at: string;
  cycle_id: string;
}

export interface DemoFabricMovement {
  id: string;
  fabric_variant_id: string;
  fabric_id: string;
  order_id: string | null;
  movement_type: 'consumption' | 'reservation' | 'release' | 'cancel_reversal' | 'admin_adjustment';
  yards_delta: number;
  yards_before: number;
  yards_after: number;
  reason: string;
  actor_name: string;
  created_at: string;
  cycle_id: string;
}

export interface DemoEmployeeAssignment {
  id: string;
  order_id: string;
  order_no: string;
  employee_id: string;
  employee_name: string;
  stage: DemoOrderStatus;
  status: 'assigned' | 'in_progress' | 'completed' | 'cancelled';
  notes: string;
  assigned_by: string;
  assigned_at: string;
  updated_at: string;
  completed_at: string | null;
  cycle_id: string;
}

export interface DemoMeasurementQuotation {
  id: string;
  order_id: string;
  order_no: string;
  customer_id: string;
  customer_name: string;
  garment_type_label: string;
  estimated_price_bdt: number;
  approved_price_bdt: number | null;
  status: 'pending' | 'approved' | 'rejected';
  synthetic_measurements: Record<string, number> | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  cycle_id: string;
}

export interface DemoNotification {
  id: string;
  audience: 'customer' | 'employee' | 'admin' | 'all';
  target_id: string | null;
  title_bn: string;
  title_en: string;
  body_bn: string;
  body_en: string;
  related_order_id: string | null;
  read: boolean;
  created_at: string;
  cycle_id: string;
}

export interface DemoActivityLog {
  id: string;
  event_type: string;
  entity_type: string;
  entity_id: string;
  actor_role: 'customer' | 'employee' | 'admin' | 'system';
  actor_name: string;
  summary_bn: string;
  summary_en: string;
  created_at: string;
  cycle_id: string;
}

export interface DemoValidationReport {
  ok: boolean;
  checked_at: string;
  issues: string[];
  counts: {
    customers: number;
    orders: number;
    order_items: number;
    payments: number;
    invoices: number;
    variant_stock: number;
    fabric_stock: number;
    stock_movements: number;
    fabric_movements: number;
    assignments: number;
    quotations: number;
    notifications: number;
    product_overrides: number;
    custom_products: number;
    fabric_overrides: number;
    custom_fabrics: number;
  };
}

/**
 * Abstract repository contract so a future permanent database (PostgreSQL / Supabase / etc.)
 * can replace the browser-local IndexedDB implementation without rewriting UI components.
 */
export interface DemoRepositoryAdapter {
  readonly storageKind: DemoStorageKind;
  get<T>(storeName: string, key: string): Promise<T | null>;
  getAll<T>(storeName: string): Promise<T[]>;
  put<T extends { id: string }>(storeName: string, record: T): Promise<void>;
  putMany<T extends { id: string }>(storeName: string, records: T[]): Promise<void>;
  delete(storeName: string, key: string): Promise<void>;
  clearStores(storeNames: string[]): Promise<void>;
  estimateUsageBytes(): Promise<number>;
}
