/**
 * IndexedDB Schema Definition for `bashundhara_demo_db` (Schema Version 1).
 *
 * Categories:
 * - Meta store: `meta` (workspace lifecycle, 24h cycle timestamp, seed version)
 * - Category B mutable operational stores (ALL cleared on 24h reset):
 *   21 structured object stores with unique keys and query indexes.
 * - Category A (immutable deployment catalog in `database/deployment/`) is NEVER mutated.
 * - Category C (language preference, PWA install state, UI settings) lives outside demo DB
 *   and is NEVER cleared by business-data resets.
 */

export const DEMO_STORES = {
  META: 'meta',
  CUSTOMERS: 'customers',
  PROFILES: 'profiles',
  ADDRESSES: 'addresses',
  EMPLOYEES: 'employees',
  PRODUCT_OVERRIDES: 'product_overrides',
  VARIANT_STOCK: 'variant_stock',
  CUSTOM_PRODUCTS: 'custom_products',
  FABRIC_OVERRIDES: 'fabric_overrides',
  FABRIC_STOCK: 'fabric_stock',
  CUSTOM_FABRICS: 'custom_fabrics',
  MEDIA_BLOBS: 'media_blobs',
  ORDERS: 'orders',
  ORDER_ITEMS: 'order_items',
  ORDER_STATUS_HISTORY: 'order_status_history',
  PAYMENTS: 'payments',
  INVOICES: 'invoices',
  STOCK_MOVEMENTS: 'stock_movements',
  FABRIC_MOVEMENTS: 'fabric_movements',
  ASSIGNMENTS: 'assignments',
  MEASUREMENT_QUOTATIONS: 'measurement_quotations',
  NOTIFICATIONS: 'notifications',
  ACTIVITY_LOGS: 'activity_logs',
} as const;

export type DemoStoreName = (typeof DEMO_STORES)[keyof typeof DEMO_STORES];

export interface IndexSpec {
  name: string;
  keyPath: string | string[];
  unique?: boolean;
}

export interface StoreSchemaSpec {
  name: DemoStoreName;
  keyPath: string;
  indexes: IndexSpec[];
  resetOnCycle: boolean;
}

export const DEMO_STORE_SCHEMAS: StoreSchemaSpec[] = [
  { name: DEMO_STORES.META, keyPath: 'id', indexes: [], resetOnCycle: false },
  {
    name: DEMO_STORES.CUSTOMERS,
    keyPath: 'id',
    indexes: [
      { name: 'by_phone', keyPath: 'phone' },
      { name: 'by_email', keyPath: 'email' },
      { name: 'by_cycle', keyPath: 'cycle_id' },
    ],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.PROFILES,
    keyPath: 'id',
    indexes: [{ name: 'by_customer', keyPath: 'customer_id', unique: true }],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.ADDRESSES,
    keyPath: 'id',
    indexes: [{ name: 'by_customer', keyPath: 'customer_id' }],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.EMPLOYEES,
    keyPath: 'id',
    indexes: [{ name: 'by_role', keyPath: 'role' }],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.PRODUCT_OVERRIDES,
    keyPath: 'id',
    indexes: [{ name: 'by_product', keyPath: 'product_id', unique: true }],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.VARIANT_STOCK,
    keyPath: 'id',
    indexes: [
      { name: 'by_product', keyPath: 'product_id' },
      { name: 'by_sku', keyPath: 'sku', unique: true },
    ],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.CUSTOM_PRODUCTS,
    keyPath: 'id',
    indexes: [
      { name: 'by_slug', keyPath: 'slug', unique: true },
      { name: 'by_category', keyPath: 'category_slug' },
    ],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.FABRIC_OVERRIDES,
    keyPath: 'id',
    indexes: [{ name: 'by_fabric', keyPath: 'fabric_id', unique: true }],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.FABRIC_STOCK,
    keyPath: 'id',
    indexes: [{ name: 'by_fabric', keyPath: 'fabric_id' }],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.CUSTOM_FABRICS,
    keyPath: 'id',
    indexes: [{ name: 'by_country', keyPath: 'country_id' }],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.MEDIA_BLOBS,
    keyPath: 'id',
    indexes: [{ name: 'by_entity', keyPath: 'entity_id' }],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.ORDERS,
    keyPath: 'id',
    indexes: [
      { name: 'by_order_no', keyPath: 'order_no', unique: true },
      { name: 'by_idempotency', keyPath: 'idempotency_key', unique: true },
      { name: 'by_customer', keyPath: 'customer_id' },
      { name: 'by_status', keyPath: 'status' },
      { name: 'by_employee', keyPath: 'assigned_employee_id' },
      { name: 'by_created', keyPath: 'created_at' },
    ],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.ORDER_ITEMS,
    keyPath: 'id',
    indexes: [
      { name: 'by_order', keyPath: 'order_id' },
      { name: 'by_variant', keyPath: 'variant_id' },
      { name: 'by_fabric_variant', keyPath: 'fabric_variant_id' },
    ],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.ORDER_STATUS_HISTORY,
    keyPath: 'id',
    indexes: [{ name: 'by_order', keyPath: 'order_id' }],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.PAYMENTS,
    keyPath: 'id',
    indexes: [
      { name: 'by_tx_ref', keyPath: 'tx_ref', unique: true },
      { name: 'by_order', keyPath: 'order_id' },
      { name: 'by_status', keyPath: 'status' },
      { name: 'by_idempotency', keyPath: 'idempotency_key', unique: true },
    ],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.INVOICES,
    keyPath: 'id',
    indexes: [
      { name: 'by_invoice_no', keyPath: 'invoice_no', unique: true },
      { name: 'by_order', keyPath: 'order_id', unique: true },
      { name: 'by_customer', keyPath: 'customer_id' },
    ],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.STOCK_MOVEMENTS,
    keyPath: 'id',
    indexes: [
      { name: 'by_variant', keyPath: 'variant_id' },
      { name: 'by_order', keyPath: 'order_id' },
    ],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.FABRIC_MOVEMENTS,
    keyPath: 'id',
    indexes: [
      { name: 'by_fabric_variant', keyPath: 'fabric_variant_id' },
      { name: 'by_order', keyPath: 'order_id' },
    ],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.ASSIGNMENTS,
    keyPath: 'id',
    indexes: [
      { name: 'by_order', keyPath: 'order_id' },
      { name: 'by_employee', keyPath: 'employee_id' },
      { name: 'by_status', keyPath: 'status' },
    ],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.MEASUREMENT_QUOTATIONS,
    keyPath: 'id',
    indexes: [
      { name: 'by_order', keyPath: 'order_id', unique: true },
      { name: 'by_status', keyPath: 'status' },
    ],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.NOTIFICATIONS,
    keyPath: 'id',
    indexes: [
      { name: 'by_audience', keyPath: 'audience' },
      { name: 'by_created', keyPath: 'created_at' },
    ],
    resetOnCycle: true,
  },
  {
    name: DEMO_STORES.ACTIVITY_LOGS,
    keyPath: 'id',
    indexes: [
      { name: 'by_entity', keyPath: 'entity_id' },
      { name: 'by_created', keyPath: 'created_at' },
    ],
    resetOnCycle: true,
  },
];

export const RESETTABLE_STORES: DemoStoreName[] = DEMO_STORE_SCHEMAS.filter(
  (s) => s.resetOnCycle,
).map((s) => s.name);
