'use client';

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  Landmark,
  Layers,
  Lock,
  Package,
  Plus,
  Receipt,
  RotateCw,
  ShieldAlert,
  Shirt,
  ShoppingBag,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  formatIntLocale,
  formatMoneyLocale,
  GARMENT_CATEGORY_LABELS,
  t,
} from '../../services/i18n';
import { isAdminRole } from '../../services/roleData';
import { buildAuthHeaders } from '../../services/serverSession';
import { useApp } from '../../state/AppContext';
import { CustomInput, CustomSelect } from '../forms';

type ErpTab =
  | 'overview'
  | 'orders'
  | 'production'
  | 'catalog'
  | 'inventory'
  | 'purchases'
  | 'customers'
  | 'employees'
  | 'suppliers'
  | 'invoices'
  | 'payments'
  | 'bank'
  | 'expenses'
  | 'reports';

interface ServerOverviewData {
  actor: { id: string; role: string; role_group: 'admin' | 'employee' | 'customer'; name_bn: string };
  summary: Record<string, number>;
  counts: Record<string, number>;
  garments: Array<{ id: string; sku: string; name_bn: string; name_en: string; category: string; price: number; fabric_cost_bdt: number; tailoring_charge_bdt: number; default_fabric_id: string; image_url: string; measurement_options: string[] }>;
  fabrics: Array<{ id: string; sku: string; category: string; category_bn: string; name_bn: string; name_en: string; stock_yards: number; cost_per_yard_bdt: number; price_per_yard_bdt: number; image_url: string; colors: Array<{ id: string; name_bn: string; name_en: string; hex: string; image_url: string; stock_yards: number }> }>;
  customers: Array<{ id: string; name_bn: string; name_en: string; phone: string; email: string; address_bn: string; tier: string }>;
  employees: Array<{ id: string; name_bn: string; name_en: string; role: string; designation_bn: string; branch_bn: string; email: string; phone: string; salary_bdt: number; status: 'active' | 'inactive' }>;
  suppliers: Array<{ id: string; name_bn: string; name_en: string; contact_person: string; phone: string; location_bn: string; total_billed_bdt: number; total_paid_bdt: number; due_bdt: number }>;
  orders: Array<{ id: string; order_no: string; customer_id: string; garment_id: string; fabric_id: string; qty: number; subtotal_bdt: number; discount_bdt: number; total_bdt: number; advance_bdt: number; due_bdt: number; status: string; delivery_date: string }>;
  productionJobs: Array<{ id: string; order_no: string; customer_id: string; garment_name_bn: string; stage: string; updated_at: string; note_bn: string }>;
  invoices: Array<{ id: string; order_no: string; customer_id: string; issued_date: string; total_bdt: number; paid_bdt: number; due_bdt: number; payment_status: string }>;
  purchases: Array<{ id: string; challan_no: string; supplier_id: string; fabric_id: string; yards: number; unit_cost_bdt: number; total_bdt: number; paid_bdt: number; due_bdt: number; status: string; date: string }>;
  inventoryMovements: Array<{ id: string; fabric_id: string; type: string; yards_delta: number; ref_id: string; note_bn: string; created_at: string }>;
  payments: Array<{ id: string; direction: string; party_type: string; party_id: string; invoice_id?: string; account_id: string; method: string; amount_bdt: number; date: string; ref: string; is_simulation: boolean; note_bn: string }>;
  expenses: Array<{ id: string; category: string; description_bn: string; account_id: string; amount_bdt: number; date: string; recorded_by: string }>;
  bankAccounts: Array<{ id: string; name_bn: string; name_en: string; bank_name: string; account_no: string; type: string; balance_bdt: number; status: string }>;
  bankTransactions: Array<{ id: string; date: string; account_id: string; type: string; category: string; description_bn: string; amount_bdt: number; ref: string; reconciled: boolean }>;
}

const makeKey = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

export function ErpWorkspace() {
  const { session, locale, navigate, showToast } = useApp();
  const [tab, setTab] = useState<ErpTab>('overview');
  const [data, setData] = useState<ServerOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [catFilter, setCatFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedFabricId, setSelectedFabricId] = useState('FAB-01');

  // Forms state
  const [ordCust, setOrdCust] = useState('C1');
  const [ordGarment, setOrdGarment] = useState('GRM-01');
  const [ordFabric, setOrdFabric] = useState('FAB-13');
  const [ordQty, setOrdQty] = useState('1');
  const [ordDiscount, setOrdDiscount] = useState('0');
  const [ordAdvance, setOrdAdvance] = useState('500');

  const [purSup, setPurSup] = useState('SUP-01');
  const [purFab, setPurFab] = useState('FAB-01');
  const [purChallan, setPurChallan] = useState('');
  const [purYards, setPurYards] = useState('25');
  const [purUnitCost, setPurUnitCost] = useState('420');
  const [purPaid, setPurPaid] = useState('5000');

  const [payParty, setPayParty] = useState<'customer' | 'supplier'>('customer');
  const [payInvoice, setPayInvoice] = useState('');
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const payInvoiceRef = useRef(payInvoice);
  payInvoiceRef.current = payInvoice;
  const [paySupplier, setPaySupplier] = useState('SUP-01');
  const [payAccount, setPayAccount] = useState('BA-01');
  const [payMethod, setPayMethod] = useState('cash');
  const [payAmount, setPayAmount] = useState('');

  const [expCat, setExpCat] = useState('trims');
  const [expDesc, setExpDesc] = useState('');
  const [expAccount, setExpAccount] = useState('BA-01');
  const [expAmount, setExpAmount] = useState('');

  const [trfFrom, setTrfFrom] = useState('BA-01');
  const [trfTo, setTrfTo] = useState('BA-02');
  const [trfAmount, setTrfAmount] = useState('');

  const [empName, setEmpName] = useState('');
  const [empRole, setEmpRole] = useState('tailor');
  const [empEmail, setEmpEmail] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [empSalary, setEmpSalary] = useState('20000');

  const isAdmin = isAdminRole(session.role);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    setActionError(null);
    try {
      const res = await fetch('/api/erp/overview', {
        headers: buildAuthHeaders(),
        credentials: 'include',
      });
      if (res.status === 401) {
        setData(null);
        setAuthError(t(localeRef.current, 'সার্ভার সেশন সক্রিয় করতে /login থেকে ইমেইল/ফোন ও পাসওয়ার্ড দিয়ে প্রবেশ করুন।', 'Sign in via /login with email/phone and password to unlock live server data.'));
        return;
      }
      if (res.status === 403) {
        setData(null);
        setAuthError(t(localeRef.current, '৪০৩: এই প্যানেল দেখার অনুমতি আপনার নেই।', '403: You do not have permission to access this panel.'));
        return;
      }
      if (!res.ok) {
        throw new Error('Failed to load overview');
      }
      const json = (await res.json()) as ServerOverviewData;
      setData(json);
      const dueInv = json.invoices.find((i) => i.due_bdt > 0);
      if (dueInv && !payInvoiceRef.current) setPayInvoice(dueInv.id);
    } catch {
      setAuthError(t(localeRef.current, 'সার্ভার থেকে ERP ডেটা লোড করা যায়নি।', 'Failed to load ERP data from server.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const postJson = async (url: string, body: Record<string, unknown>, method: 'POST' | 'PATCH' = 'POST') => {
    setActionError(null);
    const res = await fetch(url, {
      method,
      headers: buildAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      const msg = json.error || `Request failed (${res.status})`;
      setActionError(msg);
      throw new Error(msg);
    }
    return json;
  };

  const handleOrderSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await postJson('/api/erp/orders', {
        idempotencyKey: makeKey('ord'),
        customer_id: ordCust,
        garment_id: ordGarment,
        fabric_id: ordFabric,
        qty: Number(ordQty),
        discount_bdt: Number(ordDiscount),
        advance_bdt: Number(ordAdvance),
      });
      showToast(t(locale, 'অর্ডার, ইনভয়েস ও স্টক আপডেট সম্পন্ন হয়েছে', 'Order, invoice & stock updated'));
      await loadOverview();
    } catch { /* shown inline */ }
  };

  const handlePurchaseSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await postJson('/api/erp/purchases', {
        idempotencyKey: makeKey('pur'),
        supplier_id: purSup,
        fabric_id: purFab,
        challan_no: purChallan,
        yards: Number(purYards),
        unit_cost_bdt: Number(purUnitCost),
        paid_bdt: Number(purPaid),
      });
      setPurChallan('');
      showToast(t(locale, 'ক্রয় চালান স্টক ও দেনায় যুক্ত হয়েছে', 'Purchase posted to stock & payable'));
      await loadOverview();
    } catch { /* shown inline */ }
  };

  const handlePaymentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await postJson('/api/erp/payments', {
        idempotencyKey: makeKey('pay'),
        party_type: payParty,
        invoice_id: payParty === 'customer' ? payInvoice : undefined,
        supplier_id: payParty === 'supplier' ? paySupplier : undefined,
        account_id: payAccount,
        method: payMethod,
        amount_bdt: Number(payAmount),
      });
      setPayAmount('');
      showToast(t(locale, 'পেমেন্ট সিমুলেশন লেজারে নথিভুক্ত হয়েছে', 'Simulated payment recorded'));
      await loadOverview();
    } catch { /* shown inline */ }
  };

  const handleExpenseSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await postJson('/api/erp/expenses', {
        idempotencyKey: makeKey('exp'),
        category: expCat,
        description_bn: expDesc,
        account_id: expAccount,
        amount_bdt: Number(expAmount),
      });
      setExpDesc('');
      setExpAmount('');
      showToast(t(locale, 'খরচ লেজারে সংরক্ষিত হয়েছে', 'Expense saved to ledger'));
      await loadOverview();
    } catch { /* shown inline */ }
  };

  const handleTransferSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await postJson('/api/erp/bank', {
        idempotencyKey: makeKey('trf'),
        from_account_id: trfFrom,
        to_account_id: trfTo,
        amount_bdt: Number(trfAmount),
      });
      setTrfAmount('');
      showToast(t(locale, 'অ্যাকাউন্ট ট্রান্সফার সম্পন্ন', 'Account transfer completed'));
      await loadOverview();
    } catch { /* shown inline */ }
  };

  const handleCreateEmployee = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await postJson('/api/erp/employees', {
        name_bn: empName,
        role: empRole,
        email: empEmail,
        phone: empPhone,
        salary_bdt: Number(empSalary),
      });
      setEmpName('');
      setEmpEmail('');
      setEmpPhone('');
      showToast(t(locale, 'নতুন এমপ্লয়ি ও login.json হ্যাশ তৈরি হয়েছে', 'Employee created with hashed login'));
      await loadOverview();
    } catch { /* shown inline */ }
  };

  const handleToggleEmployee = async (id: string, status: 'active' | 'inactive') => {
    try {
      await postJson('/api/erp/employees', { employee_id: id, status: status === 'active' ? 'inactive' : 'active' }, 'PATCH');
      showToast(t(locale, 'এমপ্লয়ি স্ট্যাটাস হালনাগাদ হয়েছে', 'Employee status updated'));
      await loadOverview();
    } catch { /* shown inline */ }
  };

  const handleStageUpdate = async (jobId: string, stage: string) => {
    try {
      await postJson('/api/erp/production', { job_id: jobId, stage }, 'PATCH');
      showToast(t(locale, 'প্রোডাকশন ধাপ হালনাগাদ হয়েছে', 'Production stage updated'));
      await loadOverview();
    } catch { /* shown inline */ }
  };

  const customerMap = useMemo(() => new Map((data?.customers ?? []).map((c) => [c.id, c])), [data]);
  const supplierMap = useMemo(() => new Map((data?.suppliers ?? []).map((s) => [s.id, s])), [data]);
  const fabricMap = useMemo(() => new Map((data?.fabrics ?? []).map((f) => [f.id, f])), [data]);
  const accountMap = useMemo(() => new Map((data?.bankAccounts ?? []).map((a) => [a.id, a])), [data]);

  const tabs: ReadonlyArray<{ id: ErpTab; bn: string; en: string; icon: typeof TrendingUp }> = [
    { id: 'overview', bn: 'ওভারভিউ', en: 'Overview', icon: TrendingUp },
    { id: 'orders', bn: 'অর্ডার', en: 'Orders', icon: ShoppingBag },
    { id: 'production', bn: 'প্রোডাকশন', en: 'Production', icon: ClipboardList },
    { id: 'catalog', bn: 'পোশাক (৫৪)', en: 'Garments', icon: Shirt },
    { id: 'inventory', bn: 'কাপড় ও স্টক', en: 'Inventory', icon: Layers },
    { id: 'purchases', bn: 'ক্রয় (চালান)', en: 'Purchases', icon: Package },
    { id: 'customers', bn: 'কাস্টমার', en: 'Customers', icon: Users },
    { id: 'employees', bn: 'এমপ্লয়ি', en: 'Employees', icon: UserCheck },
    { id: 'suppliers', bn: 'সাপ্লায়ার', en: 'Suppliers', icon: Building2 },
    { id: 'invoices', bn: 'ইনভয়েস ও বকেয়া', en: 'Invoices & Dues', icon: FileText },
    { id: 'payments', bn: 'পেমেন্ট', en: 'Payments', icon: CreditCard },
    { id: 'bank', bn: 'ব্যাংক/ক্যাশ', en: 'Bank/Cash', icon: Landmark },
    { id: 'expenses', bn: 'খরচ', en: 'Expenses', icon: Receipt },
    { id: 'reports', bn: 'রিপোর্ট', en: 'Reports', icon: TrendingUp },
  ];

  if (loading && !data) {
    return (
      <div className="border border-line bg-ivory-surface rounded-[14px] p-8 text-center text-sm text-ink-muted">
        {t(locale, 'সার্ভার JSON ডেটাবেজ লোড হচ্ছে...', 'Loading server-backed JSON database...')}
      </div>
    );
  }

  if (authError || !data) {
    return (
      <div className="border border-gold-border bg-ivory-surface rounded-[14px] p-6 space-y-3 text-center">
        <ShieldAlert className="w-8 h-8 text-forest mx-auto" aria-hidden="true" />
        <p className="text-sm text-ink">{authError}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[42px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            {t(locale, 'লগইন করুন', 'Sign In')}
          </button>
          <button
            type="button"
            onClick={() => void loadOverview()}
            className="border border-line-strong px-4 min-h-[42px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            {t(locale, 'পুনরায় চেষ্টা', 'Retry')}
          </button>
        </div>
      </div>
    );
  }

  const s = data.summary;

  return (
    <section className="border border-line bg-ivory-surface rounded-[14px] overflow-hidden">
      <div className="px-5 py-4 border-b border-line flex flex-wrap items-center justify-between gap-3 bg-ivory/60">
        <div>
          <h2 className="font-display text-xl font-bold text-ink">
            {t(locale, 'সার্ভার-সংযুক্ত ERP ও হিসাব ব্যবস্থাপনা', 'Server-Backed ERP & Accounting Suite')}
          </h2>
          <p className="text-xs text-ink-muted tabular-nums">
            {formatIntLocale(data.counts.garments, locale)} {t(locale, 'পোশাক', 'garments')} · {formatIntLocale(data.counts.fabrics, locale)} {t(locale, 'কাপড়', 'fabrics')} ({formatIntLocale(data.counts.fabric_colors, locale)} {t(locale, 'কালার', 'colors')}) · {formatIntLocale(data.counts.customers, locale)} {t(locale, 'কাস্টমার', 'customers')} · {formatIntLocale(data.counts.suppliers, locale)} {t(locale, 'সাপ্লায়ার', 'suppliers')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadOverview()}
          className="inline-flex items-center gap-1.5 border border-line hover:border-forest px-3 min-h-[38px] rounded-[8px] text-xs font-medium cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t(locale, 'সিঙ্ক / রিফ্রেশ', 'Sync')}</span>
        </button>
      </div>

      <div role="tablist" className="flex flex-wrap gap-1.5 px-4 py-3 border-b border-line bg-ivory-surface">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTab(item.id);
                setActionError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-[8px] text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                active ? 'bg-forest text-white' : 'text-ink-muted hover:text-ink hover:bg-forest-soft/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t(locale, item.bn, item.en)}</span>
            </button>
          );
        })}
      </div>

      {actionError && (
        <div role="alert" className="mx-5 mt-4 p-3 rounded-[10px] border border-danger/40 bg-danger-soft text-danger text-xs font-medium">
          {actionError}
        </div>
      )}

      <div className="p-4 sm:p-6 space-y-6">
        {tab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              [t(locale, 'মোট রাজস্ব', 'Revenue'), formatMoneyLocale(s.revenue_bdt, locale), `${t(locale, 'ছাড়', 'Discount')}: ${formatMoneyLocale(s.discounts_bdt, locale)}`],
              [t(locale, 'মোট লাভ (Gross Profit)', 'Gross Profit'), formatMoneyLocale(s.gross_profit_bdt, locale), `COGS: ${formatMoneyLocale(s.cogs_bdt, locale)}`],
              [t(locale, 'নিট লাভ (খরচ বাদে)', 'Net Profit'), formatMoneyLocale(s.net_profit_bdt, locale), `${t(locale, 'খরচ', 'Expenses')}: ${formatMoneyLocale(s.operating_expenses_bdt, locale)}`],
              [t(locale, 'গ্রাহক বকেয়া', 'Customer Due'), formatMoneyLocale(s.customer_outstanding_bdt, locale), `${t(locale, 'আদায়', 'Collected')}: ${formatMoneyLocale(s.total_collected_bdt, locale)}`],
              [t(locale, 'সাপ্লায়ার বকেয়া', 'Supplier Payable'), formatMoneyLocale(s.supplier_payable_bdt, locale), `${t(locale, 'মোট ক্রয়', 'Purchases')}: ${formatMoneyLocale(s.total_purchases_bdt, locale)}`],
              [t(locale, 'কাপড়ের স্টক মূল্য', 'Stock Value'), formatMoneyLocale(s.inventory_value_bdt, locale), `${s.total_stock_yards} ${t(locale, 'গজ', 'yds')}`],
              [t(locale, 'মাসিক বেতন বিল', 'Monthly Payroll'), formatMoneyLocale(s.monthly_payroll_bdt, locale), `${s.active_employee_count} ${t(locale, 'সক্রিয় কর্মী', 'active')}`],
              [t(locale, 'ব্যাংক ও ক্যাশ ব্যালেন্স', 'Bank & Cash'), formatMoneyLocale(s.bank_and_cash_balance_bdt, locale), `${s.unreconciled_tx_count} ${t(locale, 'অমীমাংসিত', 'unreconciled')}`],
            ].map(([label, val, sub]) => (
              <div key={label} className="border border-line rounded-[12px] p-4 bg-ivory/40 space-y-1">
                <p className="text-xs text-ink-muted">{label}</p>
                <p className="text-xl font-bold text-ink tabular-nums">{val}</p>
                <p className="text-xs text-ink-muted tabular-nums">{sub}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-5">
            <form onSubmit={(e) => void handleOrderSubmit(e)} className="border border-line rounded-[12px] p-4 bg-ivory/40 space-y-3">
              <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-forest" aria-hidden="true" />
                <span>{t(locale, 'নতুন অর্ডার (সার্ভার হিসাব + স্বয়ংক্রিয় স্টক ও ইনভয়েস)', 'Create Order (Server Math + Auto Stock & Invoice)')}</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <CustomSelect label={t(locale, 'কাস্টমার', 'Customer')} value={ordCust} onChange={setOrdCust} options={data.customers.map((c) => ({ value: c.id, labelBn: `${c.id} · ${t(locale, c.name_bn, c.name_en)}` }))} />
                <CustomSelect label={t(locale, 'পোশাক', 'Garment')} value={ordGarment} onChange={setOrdGarment} options={data.garments.map((g) => ({ value: g.id, labelBn: `${t(locale, g.name_bn, g.name_en)} (৳${g.price})` }))} />
                <CustomSelect label={t(locale, 'কাপড়', 'Fabric')} value={ordFabric} onChange={setOrdFabric} options={data.fabrics.map((f) => ({ value: f.id, labelBn: `${t(locale, f.name_bn, f.name_en)} (${f.stock_yards} yd)` }))} />
                <CustomInput label={t(locale, 'পরিমাণ', 'Qty')} value={ordQty} onValueChange={setOrdQty} />
                <CustomInput label={t(locale, 'ছাড় (৳)', 'Discount (BDT)')} value={ordDiscount} onValueChange={setOrdDiscount} />
                <CustomInput label={t(locale, 'অগ্রিম (সিমুলেশন ৳)', 'Advance (Sim BDT)')} value={ordAdvance} onValueChange={setOrdAdvance} />
              </div>
              <button type="submit" className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[42px] rounded-[10px] text-sm font-medium cursor-pointer">
                {t(locale, 'অর্ডার সংরক্ষণ করুন', 'Submit Order')}
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[760px]">
                <thead><tr className="border-b border-line text-xs text-ink-muted"><th className="py-2 pr-3">Order</th><th className="py-2 pr-3">Customer</th><th className="py-2 pr-3 text-right">Qty</th><th className="py-2 pr-3 text-right">Total</th><th className="py-2 pr-3 text-right">Advance</th><th className="py-2 pr-3 text-right">Due</th><th className="py-2">Stage</th></tr></thead>
                <tbody>
                  {data.orders.map((o) => (
                    <tr key={o.id} className="border-b border-line/70">
                      <td className="py-2 pr-3 font-mono font-semibold">{o.order_no}</td>
                      <td className="py-2 pr-3">{customerMap.get(o.customer_id)?.name_bn ?? o.customer_id}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{o.qty}</td>
                      <td className="py-2 pr-3 text-right tabular-nums font-medium">{formatMoneyLocale(o.total_bdt, locale)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums text-forest">{formatMoneyLocale(o.advance_bdt, locale)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums text-danger">{formatMoneyLocale(o.due_bdt, locale)}</td>
                      <td className="py-2 text-xs">{o.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'production' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[760px]">
              <thead><tr className="border-b border-line text-xs text-ink-muted"><th className="py-2 pr-3">Job</th><th className="py-2 pr-3">Order</th><th className="py-2 pr-3">Garment</th><th className="py-2 pr-3">Current</th><th className="py-2">Update Stage</th></tr></thead>
              <tbody>
                {data.productionJobs.map((j) => (
                  <tr key={j.id} className="border-b border-line/70">
                    <td className="py-2 pr-3 font-mono">{j.id}</td>
                    <td className="py-2 pr-3 font-mono">{j.order_no}</td>
                    <td className="py-2 pr-3">{j.garment_name_bn}</td>
                    <td className="py-2 pr-3 font-semibold text-forest">{j.stage}</td>
                    <td className="py-2 w-56">
                      <CustomSelect
                        label=""
                        value={j.stage}
                        onChange={(val) => void handleStageUpdate(j.id, val)}
                        options={[
                          { value: 'pending_measure', labelBn: 'মাপ অপেক্ষমাণ' },
                          { value: 'cutting', labelBn: 'কাটিং' },
                          { value: 'stitching', labelBn: 'সেলাই' },
                          { value: 'qc', labelBn: 'মান পরীক্ষা' },
                          { value: 'ready', labelBn: 'প্রস্তুত' },
                          { value: 'delivered', labelBn: 'ডেলিভার্ড' },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'catalog' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-3 justify-between md:items-end">
              <div className="w-full md:w-72">
                <CustomInput label={t(locale, 'পোশাক খুঁজুন', 'Search')} value={search} onValueChange={setSearch} clearable />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setCatFilter('all')} className={`px-3 min-h-[34px] rounded-[8px] text-xs cursor-pointer ${catFilter === 'all' ? 'bg-forest text-white' : 'border border-line'}`}>{t(locale, 'সব', 'All')}</button>
                {Object.entries(GARMENT_CATEGORY_LABELS).map(([k, l]) => (
                  <button key={k} type="button" onClick={() => setCatFilter(k)} className={`px-3 min-h-[34px] rounded-[8px] text-xs cursor-pointer ${catFilter === k ? 'bg-forest text-white' : 'border border-line'}`}>{t(locale, l.bn, l.en)}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {data.garments
                .filter((g) => (catFilter === 'all' || g.category === catFilter) && (!search.trim() || `${g.name_bn} ${g.name_en} ${g.sku}`.toLowerCase().includes(search.toLowerCase())))
                .map((g) => (
                  <article key={g.id} className="border border-line rounded-[12px] overflow-hidden bg-ivory-surface">
                    <img src={g.image_url} alt={g.name_bn} referrerPolicy="no-referrer" className="w-full aspect-[4/3] object-cover border-b border-line bg-ivory" />
                    <div className="p-3 space-y-1">
                      <p className="text-[11px] font-mono text-ink-muted">{g.sku}</p>
                      <h3 className="text-sm font-semibold">{t(locale, g.name_bn, g.name_en)}</h3>
                      <p className="text-sm font-bold text-forest tabular-nums">{formatMoneyLocale(g.price, locale)}</p>
                    </div>
                  </article>
                ))}
            </div>
          </div>
        )}

        {tab === 'inventory' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.fabrics.map((f) => (
                <button key={f.id} type="button" onClick={() => setSelectedFabricId(f.id)} className={`text-left border rounded-[12px] overflow-hidden cursor-pointer ${selectedFabricId === f.id ? 'border-forest bg-forest-soft/30' : 'border-line'}`}>
                  <img src={f.image_url} alt={f.name_bn} referrerPolicy="no-referrer" className="w-full aspect-[16/9] object-cover border-b border-line bg-ivory" />
                  <div className="p-3.5 space-y-1">
                    <p className="text-[11px] text-ink-muted">{f.category_bn} · {f.sku}</p>
                    <p className="text-sm font-bold">{t(locale, f.name_bn, f.name_en)}</p>
                    <p className="text-xs tabular-nums text-forest font-semibold">{f.stock_yards} yds · {f.colors.length} colors · ৳{f.cost_per_yard_bdt}/yd</p>
                  </div>
                </button>
              ))}
            </div>
            {(() => {
              const sel = data.fabrics.find((f) => f.id === selectedFabricId) ?? data.fabrics[0];
              if (!sel) return null;
              return (
                <div className="space-y-2 border-t border-line pt-4">
                  <h3 className="text-sm font-bold">{sel.name_bn} — {sel.colors.length} {t(locale, 'কালার ভ্যারিয়েন্ট', 'Color Variants')}</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {sel.colors.map((c) => (
                      <div key={c.id} className="border border-line rounded-[10px] overflow-hidden">
                        <img src={c.image_url} alt={c.name_bn} referrerPolicy="no-referrer" className="w-full aspect-square object-cover border-b border-line" />
                        <div className="p-2 flex items-center gap-2 text-xs">
                          <span className="w-3.5 h-3.5 rounded-sm border border-line shrink-0" style={{ backgroundColor: c.hex }} />
                          <span className="truncate">{t(locale, c.name_bn, c.name_en)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {tab === 'purchases' && (
          <div className="space-y-5">
            <form onSubmit={(e) => void handlePurchaseSubmit(e)} className="border border-line rounded-[12px] p-4 bg-ivory/40 space-y-3">
              <h3 className="text-sm font-bold">{t(locale, 'নতুন কাপড় ক্রয় (চালান এন্ট্রি → স্বয়ংক্রিয় স্টক + সাপ্লায়ার দেনা)', 'Record Fabric Purchase (Auto Stock + Payable)')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <CustomSelect label={t(locale, 'সাপ্লায়ার', 'Supplier')} value={purSup} onChange={setPurSup} options={data.suppliers.map((sup) => ({ value: sup.id, labelBn: sup.name_bn }))} />
                <CustomSelect label={t(locale, 'কাপড়', 'Fabric')} value={purFab} onChange={setPurFab} options={data.fabrics.map((f) => ({ value: f.id, labelBn: f.name_bn }))} />
                <CustomInput label={t(locale, 'চালান নম্বর', 'Challan No')} value={purChallan} onValueChange={setPurChallan} placeholder="CH-1020" required />
                <CustomInput label={t(locale, 'গজ', 'Yards')} value={purYards} onValueChange={setPurYards} />
                <CustomInput label={t(locale, 'প্রতি গজ ক্রয়মূল্য (৳)', 'Unit Cost (BDT)')} value={purUnitCost} onValueChange={setPurUnitCost} />
                <CustomInput label={t(locale, 'পরিশোধিত (৳)', 'Paid Now (BDT)')} value={purPaid} onValueChange={setPurPaid} />
              </div>
              <button type="submit" className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[42px] rounded-[10px] text-sm font-medium cursor-pointer">{t(locale, 'ক্রয় সংরক্ষণ করুন', 'Save Purchase')}</button>
            </form>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[700px]">
                <thead><tr className="border-b border-line text-xs text-ink-muted"><th className="py-2 pr-3">Challan</th><th className="py-2 pr-3">Supplier</th><th className="py-2 pr-3">Fabric</th><th className="py-2 pr-3 text-right">Yds</th><th className="py-2 pr-3 text-right">Total</th><th className="py-2 text-right">Due</th></tr></thead>
                <tbody>
                  {data.purchases.map((p) => (
                    <tr key={p.id} className="border-b border-line/70">
                      <td className="py-2 pr-3 font-mono">{p.challan_no}</td>
                      <td className="py-2 pr-3">{supplierMap.get(p.supplier_id)?.name_bn ?? p.supplier_id}</td>
                      <td className="py-2 pr-3">{fabricMap.get(p.fabric_id)?.name_bn ?? p.fabric_id}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{p.yards}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{formatMoneyLocale(p.total_bdt, locale)}</td>
                      <td className="py-2 text-right tabular-nums text-danger">{formatMoneyLocale(p.due_bdt, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'customers' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[660px]">
              <thead><tr className="border-b border-line text-xs text-ink-muted"><th className="py-2 pr-3">ID</th><th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Phone</th><th className="py-2 pr-3">Email</th><th className="py-2">Address</th></tr></thead>
              <tbody>
                {data.customers.map((c) => (
                  <tr key={c.id} className="border-b border-line/70">
                    <td className="py-2 pr-3 font-mono">{c.id}</td>
                    <td className="py-2 pr-3 font-medium">{t(locale, c.name_bn, c.name_en)}</td>
                    <td className="py-2 pr-3 tabular-nums">{c.phone}</td>
                    <td className="py-2 pr-3 text-ink-muted">{c.email}</td>
                    <td className="py-2">{c.address_bn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'employees' && (
          <div className="space-y-5">
            {!isAdmin ? (
              <div className="border border-gold-border bg-ivory rounded-[12px] p-4 flex items-center gap-2 text-xs text-ink-muted">
                <Lock className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                <span>{t(locale, 'শুধু Admin নতুন এমপ্লয়ি তৈরি বা রোল/স্ট্যাটাস পরিবর্তন করতে পারবেন (সার্ভারে ৪০৩ গার্ড)।', 'Only Admins can create employees or modify roles/status (enforced by server 403).')}</span>
              </div>
            ) : (
              <form onSubmit={(e) => void handleCreateEmployee(e)} className="border border-line rounded-[12px] p-4 bg-ivory/40 space-y-3">
                <h3 className="text-sm font-bold">{t(locale, 'নতুন এমপ্লয়ি তৈরি (Admin Only)', 'Create Employee (Admin Only)')}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <CustomInput label={t(locale, 'নাম', 'Name')} value={empName} onValueChange={setEmpName} required />
                  <CustomSelect label={t(locale, 'রোল', 'Role')} value={empRole} onChange={setEmpRole} options={[{ value: 'master', labelBn: 'master' }, { value: 'cutting', labelBn: 'cutting' }, { value: 'tailor', labelBn: 'tailor' }, { value: 'cashier', labelBn: 'cashier' }, { value: 'delivery', labelBn: 'delivery' }]} />
                  <CustomInput label={t(locale, 'ইমেইল', 'Email')} type="email" value={empEmail} onValueChange={setEmpEmail} required />
                  <CustomInput label={t(locale, 'ফোন', 'Phone')} value={empPhone} onValueChange={setEmpPhone} required />
                  <CustomInput label={t(locale, 'বেতন (৳)', 'Salary (BDT)')} value={empSalary} onValueChange={setEmpSalary} />
                </div>
                <button type="submit" className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[42px] rounded-[10px] text-sm font-medium cursor-pointer">{t(locale, 'সংরক্ষণ করুন', 'Save Employee')}</button>
              </form>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[700px]">
                <thead><tr className="border-b border-line text-xs text-ink-muted"><th className="py-2 pr-3">ID</th><th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Role</th><th className="py-2 pr-3 text-right">Salary</th><th className="py-2 pr-3">Status</th>{isAdmin && <th className="py-2 text-right">Action</th>}</tr></thead>
                <tbody>
                  {data.employees.map((emp) => (
                    <tr key={emp.id} className="border-b border-line/70">
                      <td className="py-2 pr-3 font-mono">{emp.id}</td>
                      <td className="py-2 pr-3 font-medium">{emp.name_bn}</td>
                      <td className="py-2 pr-3 font-mono">{emp.role}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{formatMoneyLocale(emp.salary_bdt, locale)}</td>
                      <td className={`py-2 pr-3 font-medium ${emp.status === 'active' ? 'text-forest' : 'text-danger'}`}>{emp.status}</td>
                      {isAdmin && (
                        <td className="py-2 text-right">
                          <button type="button" onClick={() => void handleToggleEmployee(emp.id, emp.status)} className="border border-line hover:border-forest px-3 min-h-[30px] rounded-[8px] text-xs cursor-pointer">
                            {emp.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'suppliers' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.suppliers.map((sup) => (
              <div key={sup.id} className="border border-line rounded-[12px] p-4 space-y-1.5 bg-ivory/30">
                <h3 className="text-sm font-bold">{t(locale, sup.name_bn, sup.name_en)}</h3>
                <p className="text-xs text-ink-muted">{sup.contact_person} · {sup.phone} · {sup.location_bn}</p>
                <p className="text-xs tabular-nums pt-1">
                  {t(locale, 'মোট বিল:', 'Billed:')} {formatMoneyLocale(sup.total_billed_bdt, locale)} · {t(locale, 'পরিশোধিত:', 'Paid:')} {formatMoneyLocale(sup.total_paid_bdt, locale)} · <span className="text-danger font-semibold">{t(locale, 'বকেয়া:', 'Due:')} {formatMoneyLocale(sup.due_bdt, locale)}</span>
                </p>
              </div>
            ))}
          </div>
        )}

        {tab === 'invoices' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[680px]">
              <thead><tr className="border-b border-line text-xs text-ink-muted"><th className="py-2 pr-3">Invoice</th><th className="py-2 pr-3">Order</th><th className="py-2 pr-3">Customer</th><th className="py-2 pr-3 text-right">Total</th><th className="py-2 pr-3 text-right">Paid</th><th className="py-2 pr-3 text-right">Due</th><th className="py-2">Status</th></tr></thead>
              <tbody>
                {data.invoices.map((inv) => (
                  <tr key={inv.id} className="border-b border-line/70">
                    <td className="py-2 pr-3 font-mono font-semibold">{inv.id}</td>
                    <td className="py-2 pr-3 font-mono">{inv.order_no}</td>
                    <td className="py-2 pr-3">{customerMap.get(inv.customer_id)?.name_bn ?? inv.customer_id}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{formatMoneyLocale(inv.total_bdt, locale)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums text-forest">{formatMoneyLocale(inv.paid_bdt, locale)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums text-danger">{formatMoneyLocale(inv.due_bdt, locale)}</td>
                    <td className="py-2">{inv.payment_status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'payments' && (
          <div className="space-y-5">
            <form onSubmit={(e) => void handlePaymentSubmit(e)} className="border border-line rounded-[12px] p-4 bg-ivory/40 space-y-3">
              <h3 className="text-sm font-bold">{t(locale, 'পেমেন্ট এন্ট্রি (সিমুলেশন — বাস্তব গেটওয়ে নয়)', 'Record Payment (Simulation — No Real Gateway)')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <CustomSelect label={t(locale, 'ধরন', 'Party')} value={payParty} onChange={(v) => setPayParty(v as 'customer' | 'supplier')} options={[{ value: 'customer', labelBn: 'গ্রাহক পেমেন্ট আদায়' }, { value: 'supplier', labelBn: 'সাপ্লায়ার বকেয়া পরিশোধ' }]} />
                {payParty === 'customer' ? (
                  <CustomSelect label={t(locale, 'বকেয়া ইনভয়েস', 'Due Invoice')} value={payInvoice} onChange={setPayInvoice} options={data.invoices.filter((i) => i.due_bdt > 0).map((i) => ({ value: i.id, labelBn: `${i.id} (বকেয়া ৳${i.due_bdt})` }))} />
                ) : (
                  <CustomSelect label={t(locale, 'সাপ্লায়ার', 'Supplier')} value={paySupplier} onChange={setPaySupplier} options={data.suppliers.filter((sp) => sp.due_bdt > 0).map((sp) => ({ value: sp.id, labelBn: `${sp.name_bn} (বকেয়া ৳${sp.due_bdt})` }))} />
                )}
                <CustomSelect label={t(locale, 'অ্যাকাউন্ট', 'Account')} value={payAccount} onChange={setPayAccount} options={data.bankAccounts.map((a) => ({ value: a.id, labelBn: `${a.name_bn} (৳${a.balance_bdt})` }))} />
                <CustomSelect label={t(locale, 'পদ্ধতি', 'Method')} value={payMethod} onChange={setPayMethod} options={[{ value: 'cash', labelBn: 'Cash' }, { value: 'bank', labelBn: 'Bank' }, { value: 'bkash_sim', labelBn: 'bKash (Sim)' }, { value: 'nagad_sim', labelBn: 'Nagad (Sim)' }]} />
                <CustomInput label={t(locale, 'টাকার পরিমাণ (৳)', 'Amount (BDT)')} value={payAmount} onValueChange={setPayAmount} required />
              </div>
              <button type="submit" className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[42px] rounded-[10px] text-sm font-medium cursor-pointer">{t(locale, 'পেমেন্ট সংরক্ষণ (সিমুলেশন)', 'Record Simulated Payment')}</button>
            </form>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[660px]">
                <thead><tr className="border-b border-line text-ink-muted"><th className="py-2 pr-3">Ref</th><th className="py-2 pr-3">Party</th><th className="py-2 pr-3">Method</th><th className="py-2 pr-3">Date</th><th className="py-2 pr-3 text-right">Amount</th><th className="py-2">Flag</th></tr></thead>
                <tbody>
                  {data.payments.map((p) => (
                    <tr key={p.id} className="border-b border-line/70">
                      <td className="py-2 pr-3 font-mono">{p.ref}</td>
                      <td className="py-2 pr-3">{p.party_type} · {p.party_id}</td>
                      <td className="py-2 pr-3">{p.method}</td>
                      <td className="py-2 pr-3 tabular-nums">{p.date}</td>
                      <td className={`py-2 pr-3 text-right tabular-nums font-semibold ${p.direction === 'in' ? 'text-forest' : 'text-danger'}`}>{p.direction === 'in' ? '+' : '−'}{formatMoneyLocale(p.amount_bdt, locale)}</td>
                      <td className="py-2 text-ink-muted">{p.is_simulation ? 'SIMULATION' : 'LIVE'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'bank' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {data.bankAccounts.map((a) => (
                <div key={a.id} className="border border-line rounded-[12px] p-4 bg-ivory/40">
                  <p className="text-xs text-ink-muted">{a.bank_name}</p>
                  <p className="text-sm font-semibold">{a.name_bn}</p>
                  <p className="text-lg font-bold text-forest tabular-nums">{formatMoneyLocale(a.balance_bdt, locale)}</p>
                </div>
              ))}
            </div>
            <form onSubmit={(e) => void handleTransferSubmit(e)} className="border border-line rounded-[12px] p-4 bg-ivory/40 flex flex-wrap gap-3 items-end">
              <div className="w-48"><CustomSelect label={t(locale, 'উৎস', 'From')} value={trfFrom} onChange={setTrfFrom} options={data.bankAccounts.map((a) => ({ value: a.id, labelBn: a.name_bn }))} /></div>
              <div className="w-48"><CustomSelect label={t(locale, 'গন্তব্য', 'To')} value={trfTo} onChange={setTrfTo} options={data.bankAccounts.map((a) => ({ value: a.id, labelBn: a.name_bn }))} /></div>
              <div className="w-40"><CustomInput label={t(locale, 'পরিমাণ (৳)', 'Amount')} value={trfAmount} onValueChange={setTrfAmount} required /></div>
              <button type="submit" className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"><ArrowLeftRight className="w-4 h-4" /><span>{t(locale, 'ট্রান্সফার', 'Transfer')}</span></button>
            </form>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[680px]">
                <thead><tr className="border-b border-line text-ink-muted"><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Account</th><th className="py-2 pr-3">Description</th><th className="py-2 pr-3 text-right">Amount</th><th className="py-2 text-right">Match</th></tr></thead>
                <tbody>
                  {data.bankTransactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-line/70">
                      <td className="py-2 pr-3 tabular-nums">{tx.date}</td>
                      <td className="py-2 pr-3">{accountMap.get(tx.account_id)?.name_bn ?? tx.account_id}</td>
                      <td className="py-2 pr-3">{tx.description_bn}</td>
                      <td className={`py-2 pr-3 text-right tabular-nums font-medium ${tx.type === 'credit' ? 'text-forest' : 'text-danger'}`}>{tx.type === 'credit' ? '+' : '−'}{formatMoneyLocale(tx.amount_bdt, locale)}</td>
                      <td className="py-2 text-right">
                        <button type="button" onClick={() => void postJson('/api/erp/bank', { action: 'reconcile', tx_id: tx.id }).then(() => loadOverview())} className={`inline-flex items-center gap-1 px-2.5 min-h-[28px] rounded-[6px] border text-[11px] cursor-pointer ${tx.reconciled ? 'border-forest text-forest' : 'border-line text-ink-muted'}`}>
                          <CheckCircle2 className="w-3 h-3" /><span>{tx.reconciled ? 'Matched' : 'Verify'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'expenses' && (
          <div className="space-y-5">
            <form onSubmit={(e) => void handleExpenseSubmit(e)} className="border border-line rounded-[12px] p-4 bg-ivory/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <CustomSelect label={t(locale, 'খাত', 'Category')} value={expCat} onChange={setExpCat} options={[{ value: 'rent', labelBn: 'দোকান ভাড়া' }, { value: 'utilities', labelBn: 'বিদ্যুৎ/ইন্টারনেট' }, { value: 'trims', labelBn: 'বোতাম/সুতা/ট্রিমস' }, { value: 'salary', labelBn: 'বেতন' }, { value: 'misc', labelBn: 'বিবিধ' }]} />
              <CustomInput label={t(locale, 'বিবরণ', 'Description')} value={expDesc} onValueChange={setExpDesc} required />
              <CustomSelect label={t(locale, 'অ্যাকাউন্ট', 'Account')} value={expAccount} onChange={setExpAccount} options={data.bankAccounts.map((a) => ({ value: a.id, labelBn: a.name_bn }))} />
              <div className="flex gap-2 items-end">
                <div className="flex-1"><CustomInput label={t(locale, 'টাকা (৳)', 'Amount')} value={expAmount} onValueChange={setExpAmount} required /></div>
                <button type="submit" className="bg-forest text-white px-4 min-h-[44px] rounded-[10px] text-sm cursor-pointer">{t(locale, 'যোগ', 'Add')}</button>
              </div>
            </form>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[600px]">
                <thead><tr className="border-b border-line text-xs text-ink-muted"><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Category</th><th className="py-2 pr-3">Description</th><th className="py-2 text-right">Amount</th></tr></thead>
                <tbody>
                  {data.expenses.map((ex) => (
                    <tr key={ex.id} className="border-b border-line/70">
                      <td className="py-2 pr-3 tabular-nums">{ex.date}</td>
                      <td className="py-2 pr-3">{ex.category}</td>
                      <td className="py-2 pr-3">{ex.description_bn}</td>
                      <td className="py-2 text-right tabular-nums text-danger font-medium">{formatMoneyLocale(ex.amount_bdt, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'reports' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="border border-line rounded-[12px] p-4 space-y-2 bg-ivory/30">
              <h3 className="font-bold text-ink">{t(locale, 'লাভ-ক্ষতি সারাংশ (P&L)', 'Profit & Loss Summary')}</h3>
              <p className="flex justify-between"><span>{t(locale, 'মোট বিক্রয়', 'Revenue')}</span><span className="tabular-nums font-medium">{formatMoneyLocale(s.revenue_bdt, locale)}</span></p>
              <p className="flex justify-between"><span>{t(locale, 'COGS (কাপড় + মজুরি)', 'COGS')}</span><span className="tabular-nums">{formatMoneyLocale(s.cogs_bdt, locale)}</span></p>
              <p className="flex justify-between border-t border-line pt-1.5 font-semibold"><span>{t(locale, 'মোট লাভ', 'Gross Profit')}</span><span className="tabular-nums text-forest">{formatMoneyLocale(s.gross_profit_bdt, locale)}</span></p>
              <p className="flex justify-between"><span>{t(locale, 'পরিচালন খরচ', 'Operating Expenses')}</span><span className="tabular-nums text-danger">{formatMoneyLocale(s.operating_expenses_bdt, locale)}</span></p>
              <p className="flex justify-between border-t border-line pt-1.5 font-bold"><span>{t(locale, 'নিট লাভ', 'Net Profit')}</span><span className="tabular-nums text-forest">{formatMoneyLocale(s.net_profit_bdt, locale)}</span></p>
            </div>
            <div className="border border-line rounded-[12px] p-4 space-y-2 bg-ivory/30">
              <h3 className="font-bold text-ink">{t(locale, 'ব্যালেন্স ও বকেয়া রিপোর্ট', 'Position & Dues Snapshot')}</h3>
              <p className="flex justify-between"><span>{t(locale, 'ব্যাংক ও ক্যাশ', 'Bank & Cash')}</span><span className="tabular-nums font-medium">{formatMoneyLocale(s.bank_and_cash_balance_bdt, locale)}</span></p>
              <p className="flex justify-between"><span>{t(locale, 'গ্রাহক বকেয়া (AR)', 'Receivables (AR)')}</span><span className="tabular-nums">{formatMoneyLocale(s.customer_outstanding_bdt, locale)}</span></p>
              <p className="flex justify-between"><span>{t(locale, 'সাপ্লায়ার দেনা (AP)', 'Payables (AP)')}</span><span className="tabular-nums text-danger">{formatMoneyLocale(s.supplier_payable_bdt, locale)}</span></p>
              <p className="flex justify-between border-t border-line pt-1.5 font-semibold"><span>{t(locale, 'কাপড় মজুত মূল্য', 'Inventory Valuation')}</span><span className="tabular-nums">{formatMoneyLocale(s.inventory_value_bdt, locale)}</span></p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
