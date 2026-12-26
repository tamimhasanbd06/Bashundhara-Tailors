import garmentsCatalogSeed from '../data/garments_catalog.json';
import fabricCategoriesSeed from '../data/fabric_categories.json';
import fabricColorsSeed from '../data/fabric_colors.json';
import customersSeed from '../data/customers.json';
import employeesSeed from '../data/employees.json';
import suppliersSeed from '../data/suppliers.json';
import bankAccountsSeed from '../data/bank_accounts.json';
import bankTransactionsSeed from '../data/bank_transactions.json';
import ordersSeed from '../data/orders.json';
import invoicesSeed from '../data/invoices.json';
import measurementsSeed from '../data/measurements.json';
import authUsersSeed from '../data/auth_users.json';
import { UserRole } from '../domain/types';
import { isAdminRole } from './roleData';
import { readStorageJson, STORAGE_KEYS, writeStorageJson } from './localStorageStore';

export interface GarmentCatalogItem {
  id: string;
  sku: string;
  name_bn: string;
  name_en: string;
  category: string;
  price: number;
  stitching_cost_bdt: number;
  fabric_cost_bdt: number;
  fabric_id: string;
  image_url: string;
  status: string;
  measurements_required: string[];
}

export interface FabricCategoryItem {
  id: string;
  slug: string;
  name_bn: string;
  name_en: string;
  gsm: number;
  price_per_yard_bdt: number;
  cost_per_yard_bdt: number;
  stock_yards: number;
  image_url: string;
  supplier_id: string;
  description_bn: string;
  description_en: string;
}

export interface FabricColorItem {
  id: string;
  fabric_id: string;
  name_bn: string;
  name_en: string;
  hex: string;
  image_url: string;
  in_stock: boolean;
  stock_yards: number;
}

export interface ErpCustomerRecord {
  id: string;
  name_bn: string;
  name_en: string;
  phone: string;
  email: string;
  address_bn: string;
  tier: string;
  total_orders: number;
  total_spent_bdt: number;
  total_paid_bdt: number;
  total_due_bdt: number;
  status: string;
}

export interface ErpEmployeeRecord {
  id: string;
  name_bn: string;
  name_en: string;
  role: string;
  designation_bn: string;
  designation_en: string;
  branch_bn: string;
  email: string;
  phone: string;
  salary_bdt: number;
  status: 'active' | 'inactive';
  joined_at: string;
}

export interface SupplierChallan {
  id: string;
  date: string;
  fabric_bn: string;
  amount_bdt: number;
  paid_bdt: number;
  status: 'paid' | 'partial' | 'unpaid';
}

export interface SupplierPayment {
  id: string;
  date: string;
  method: string;
  amount_bdt: number;
  ref: string;
}

export interface ErpSupplierRecord {
  id: string;
  name_bn: string;
  name_en: string;
  contact_person: string;
  phone: string;
  location_bn: string;
  fabric_categories: string[];
  total_billed_bdt: number;
  total_paid_bdt: number;
  due_bdt: number;
  challans: SupplierChallan[];
  payments: SupplierPayment[];
}

export interface BankAccountRecord {
  id: string;
  name_bn: string;
  name_en: string;
  bank_name: string;
  account_no: string;
  branch: string;
  type: 'cash' | 'bank' | 'mfs';
  opening_balance_bdt: number;
  balance_bdt: number;
  status: 'active' | 'inactive';
}

export interface BankTransactionRecord {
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

export interface ErpOrderRecord {
  id: string;
  order_no: string;
  customer_id: string;
  garment_id: string;
  qty: number;
  fabric_id: string;
  subtotal_bdt: number;
  discount_bdt: number;
  tax_bdt: number;
  tailoring_charge_bdt: number;
  fabric_cost_bdt: number;
  total_bdt: number;
  advance_bdt: number;
  due_bdt: number;
  status: string;
  delivery_date: string;
  assigned_employee_id: string;
}

export interface ErpInvoiceRecord {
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

export interface ErpMeasurementRecord {
  id: string;
  customer_id: string;
  garment_category: string;
  unit: string;
  method: 'shop_visit' | 'online_self';
  verified_by: string;
  updated_at: string;
  values: Record<string, number>;
}

export interface ErpAuthUser {
  id: string;
  role: UserRole;
  role_group: 'admin' | 'employee' | 'customer';
  customer_id?: string;
  name_bn: string;
  name_en: string;
  email: string;
  phone: string;
  password_demo: string;
  redirect_path: string;
  status: 'active' | 'inactive';
}

export interface ErpState {
  garments: GarmentCatalogItem[];
  fabricCategories: FabricCategoryItem[];
  fabricColors: FabricColorItem[];
  customers: ErpCustomerRecord[];
  employees: ErpEmployeeRecord[];
  suppliers: ErpSupplierRecord[];
  bankAccounts: BankAccountRecord[];
  bankTransactions: BankTransactionRecord[];
  orders: ErpOrderRecord[];
  invoices: ErpInvoiceRecord[];
  measurements: ErpMeasurementRecord[];
}

export function getSeedErpState(): ErpState {
  return {
    garments: structuredClone(garmentsCatalogSeed) as GarmentCatalogItem[],
    fabricCategories: structuredClone(fabricCategoriesSeed) as FabricCategoryItem[],
    fabricColors: structuredClone(fabricColorsSeed) as FabricColorItem[],
    customers: structuredClone(customersSeed) as ErpCustomerRecord[],
    employees: structuredClone(employeesSeed) as ErpEmployeeRecord[],
    suppliers: structuredClone(suppliersSeed) as ErpSupplierRecord[],
    bankAccounts: structuredClone(bankAccountsSeed) as BankAccountRecord[],
    bankTransactions: structuredClone(bankTransactionsSeed) as BankTransactionRecord[],
    orders: structuredClone(ordersSeed) as ErpOrderRecord[],
    invoices: structuredClone(invoicesSeed) as ErpInvoiceRecord[],
    measurements: structuredClone(measurementsSeed) as unknown as ErpMeasurementRecord[],
  };
}

export function loadErpState(): ErpState {
  const seed = getSeedErpState();
  const saved = readStorageJson<Partial<ErpState> | null>(STORAGE_KEYS.erpState, null);
  if (!saved || typeof saved !== 'object') return seed;
  return {
    garments: Array.isArray(saved.garments) && saved.garments.length >= 50 ? saved.garments : seed.garments,
    fabricCategories:
      Array.isArray(saved.fabricCategories) && saved.fabricCategories.length >= 5
        ? saved.fabricCategories
        : seed.fabricCategories,
    fabricColors:
      Array.isArray(saved.fabricColors) && saved.fabricColors.length >= 25
        ? saved.fabricColors
        : seed.fabricColors,
    customers:
      Array.isArray(saved.customers) && saved.customers.length >= 10 ? saved.customers : seed.customers,
    employees:
      Array.isArray(saved.employees) && saved.employees.length >= 5 ? saved.employees : seed.employees,
    suppliers: Array.isArray(saved.suppliers) && saved.suppliers.length > 0 ? saved.suppliers : seed.suppliers,
    bankAccounts:
      Array.isArray(saved.bankAccounts) && saved.bankAccounts.length > 0
        ? saved.bankAccounts
        : seed.bankAccounts,
    bankTransactions: Array.isArray(saved.bankTransactions)
      ? saved.bankTransactions
      : seed.bankTransactions,
    orders: Array.isArray(saved.orders) && saved.orders.length > 0 ? saved.orders : seed.orders,
    invoices: Array.isArray(saved.invoices) && saved.invoices.length > 0 ? saved.invoices : seed.invoices,
    measurements:
      Array.isArray(saved.measurements) && saved.measurements.length > 0
        ? saved.measurements
        : seed.measurements,
  };
}

export function saveErpState(state: ErpState): boolean {
  return writeStorageJson(STORAGE_KEYS.erpState, state);
}

export function getErpAuthUsers(): readonly ErpAuthUser[] {
  return (authUsersSeed.users ?? []) as unknown as readonly ErpAuthUser[];
}

export function authenticateFromAuthJson(
  identifier: string,
  password: string,
  expectedGroup?: 'admin' | 'employee' | 'customer',
): ErpAuthUser | null {
  const idClean = identifier.trim().toLowerCase();
  const passClean = password.trim();
  if (!idClean || !passClean) return null;
  const match = getErpAuthUsers().find(
    (u) =>
      u.status === 'active' &&
      (u.email.toLowerCase() === idClean || u.phone === idClean) &&
      u.password_demo === passClean,
  );
  if (!match) return null;
  if (expectedGroup && match.role_group !== expectedGroup) return null;
  return match;
}

/**
 * RBAC: কেবল Admin (owner / manager) নতুন এমপ্লয়ি তৈরি, এডিট বা ডিঅ্যাক্টিভেট করতে পারবে।
 */
export function assertAdminEmployeeAccess(actorRole: UserRole): void {
  if (!isAdminRole(actorRole)) {
    throw new Error('শুধুমাত্র অ্যাডমিন এমপ্লয়ি তৈরি, সম্পাদনা বা নিষ্ক্রিয় করতে পারবেন।');
  }
}

export function createErpEmployee(
  state: ErpState,
  actorRole: UserRole,
  input: {
    name_bn: string;
    name_en: string;
    role: string;
    designation_bn: string;
    designation_en: string;
    branch_bn: string;
    email: string;
    phone: string;
    salary_bdt: number;
  },
): ErpState {
  assertAdminEmployeeAccess(actorRole);
  const nextId = `EMP-${String(state.employees.length + 1).padStart(2, '0')}`;
  const today = new Date().toISOString().slice(0, 10);
  const newEmp: ErpEmployeeRecord = {
    id: nextId,
    name_bn: input.name_bn.trim(),
    name_en: input.name_en.trim() || input.name_bn.trim(),
    role: input.role.trim() || 'tailor',
    designation_bn: input.designation_bn.trim(),
    designation_en: input.designation_en.trim() || input.designation_bn.trim(),
    branch_bn: input.branch_bn.trim() || 'মাদানী নগর (মূল শাখা)',
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    salary_bdt: Math.max(0, Math.round(Number(input.salary_bdt) || 0)),
    status: 'active',
    joined_at: today,
  };
  const nextState: ErpState = {
    ...state,
    employees: [...state.employees, newEmp],
  };
  saveErpState(nextState);
  return nextState;
}

export function updateErpEmployee(
  state: ErpState,
  actorRole: UserRole,
  employeeId: string,
  patch: Partial<Pick<ErpEmployeeRecord, 'name_bn' | 'designation_bn' | 'branch_bn' | 'phone' | 'salary_bdt' | 'status'>>,
): ErpState {
  assertAdminEmployeeAccess(actorRole);
  const nextEmployees = state.employees.map((emp) =>
    emp.id === employeeId
      ? {
          ...emp,
          ...patch,
          salary_bdt:
            patch.salary_bdt !== undefined
              ? Math.max(0, Math.round(Number(patch.salary_bdt) || 0))
              : emp.salary_bdt,
        }
      : emp,
  );
  const nextState: ErpState = { ...state, employees: nextEmployees };
  saveErpState(nextState);
  return nextState;
}

export function toggleBankTxReconciled(state: ErpState, txId: string): ErpState {
  const nextTx = state.bankTransactions.map((tx) =>
    tx.id === txId ? { ...tx, reconciled: !tx.reconciled } : tx,
  );
  const nextState: ErpState = { ...state, bankTransactions: nextTx };
  saveErpState(nextState);
  return nextState;
}

export function recordBankTransfer(
  state: ErpState,
  fromAccountId: string,
  toAccountId: string,
  amountBdt: number,
  noteBn: string,
): ErpState {
  const amount = Math.round(Number(amountBdt));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('ট্রান্সফারের সঠিক টাকার পরিমাণ দিন।');
  }
  if (fromAccountId === toAccountId) {
    throw new Error('একই অ্যাকাউন্টে ট্রান্সফার করা যাবে না।');
  }
  const source = state.bankAccounts.find((a) => a.id === fromAccountId);
  const target = state.bankAccounts.find((a) => a.id === toAccountId);
  if (!source || !target) throw new Error('অ্যাকাউন্ট পাওয়া যায়নি।');
  if (source.balance_bdt < amount) throw new Error('উৎস অ্যাকাউন্টে পর্যাপ্ত ব্যালেন্স নেই।');

  const today = new Date().toISOString().slice(0, 10);
  const ref = `TRF-${Date.now().toString().slice(-5)}`;
  const nextAccounts = state.bankAccounts.map((a) => {
    if (a.id === fromAccountId) return { ...a, balance_bdt: a.balance_bdt - amount };
    if (a.id === toAccountId) return { ...a, balance_bdt: a.balance_bdt + amount };
    return a;
  });
  const debitTx: BankTransactionRecord = {
    id: `TX-${Date.now()}-D`,
    date: today,
    account_id: fromAccountId,
    type: 'debit',
    category: 'transfer',
    description_bn: noteBn.trim() || `${target.name_bn}-এ ট্রান্সফার`,
    amount_bdt: amount,
    ref,
    reconciled: true,
  };
  const creditTx: BankTransactionRecord = {
    id: `TX-${Date.now()}-C`,
    date: today,
    account_id: toAccountId,
    type: 'credit',
    category: 'transfer',
    description_bn: noteBn.trim() || `${source.name_bn} থেকে প্রাপ্ত`,
    amount_bdt: amount,
    ref,
    reconciled: true,
  };
  const nextState: ErpState = {
    ...state,
    bankAccounts: nextAccounts,
    bankTransactions: [creditTx, debitTx, ...state.bankTransactions],
  };
  saveErpState(nextState);
  return nextState;
}
