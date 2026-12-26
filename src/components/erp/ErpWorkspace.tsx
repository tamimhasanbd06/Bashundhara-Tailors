'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  CheckCircle2,
  FileText,
  Landmark,
  Layers,
  Lock,
  Plus,
  Ruler,
  Shirt,
  ShoppingBag,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { computeErpAccountingSummary, computeOrderMath } from '../../services/accounting';
import {
  createErpEmployee,
  ErpState,
  getSeedErpState,
  loadErpState,
  recordBankTransfer,
  toggleBankTxReconciled,
  updateErpEmployee,
} from '../../services/erpStore';
import {
  formatIntLocale,
  formatMoneyLocale,
  GARMENT_CATEGORY_LABELS,
  t,
} from '../../services/i18n';
import { isAdminRole } from '../../services/roleData';
import { useApp } from '../../state/AppContext';
import { CustomInput, CustomSelect } from '../forms';

type ErpSectionTab =
  | 'overview'
  | 'orders'
  | 'catalog'
  | 'fabrics'
  | 'customers'
  | 'employees'
  | 'suppliers'
  | 'bank'
  | 'measurements'
  | 'invoices';

export function ErpWorkspace() {
  const { session, locale, showToast } = useApp();
  const [tab, setTab] = useState<ErpSectionTab>('overview');
  const [erp, setErp] = useState<ErpState>(() => getSeedErpState());
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFabricId, setSelectedFabricId] = useState<string>('FC-COTTON');

  // Admin-only employee form state
  const [empNameBn, setEmpNameBn] = useState('');
  const [empDesigBn, setEmpDesigBn] = useState('');
  const [empRole, setEmpRole] = useState<string>('tailor');
  const [empEmail, setEmpEmail] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [empSalary, setEmpSalary] = useState('');
  const [empBranch, setEmpBranch] = useState('মাদানী নগর (মূল শাখা)');
  const [empError, setEmpError] = useState<string | null>(null);

  // Bank transfer form state
  const [trfFrom, setTrfFrom] = useState<string>('BA-01');
  const [trfTo, setTrfTo] = useState<string>('BA-02');
  const [trfAmount, setTrfAmount] = useState<string>('');
  const [trfNote, setTrfNote] = useState<string>('');
  const [trfError, setTrfError] = useState<string | null>(null);

  const isAdmin = isAdminRole(session.role);

  useEffect(() => {
    setErp(loadErpState());
  }, []);

  const summary = useMemo(
    () =>
      computeErpAccountingSummary({
        orders: erp.orders,
        employees: erp.employees,
        suppliers: erp.suppliers,
        bankAccounts: erp.bankAccounts,
        bankTransactions: erp.bankTransactions,
      }),
    [erp],
  );

  const filteredGarments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return erp.garments.filter((g) => {
      const catOk = categoryFilter === 'all' || g.category === categoryFilter;
      if (!catOk) return false;
      if (!q) return true;
      return (
        g.name_bn.toLowerCase().includes(q) ||
        g.name_en.toLowerCase().includes(q) ||
        g.sku.toLowerCase().includes(q)
      );
    });
  }, [erp.garments, categoryFilter, searchQuery]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return erp.customers;
    return erp.customers.filter(
      (c) =>
        c.name_bn.toLowerCase().includes(q) ||
        c.name_en.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.email.toLowerCase().includes(q),
    );
  }, [erp.customers, searchQuery]);

  const handleCreateEmployee = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEmpError(null);
    if (!isAdmin) {
      setEmpError(
        t(
          locale,
          'শুধুমাত্র অ্যাডমিন নতুন এমপ্লয়ি তৈরি করতে পারবেন।',
          'Only admins can create employees.',
        ),
      );
      return;
    }
    if (!empNameBn.trim() || !empEmail.trim() || !empPhone.trim()) {
      setEmpError(
        t(locale, 'নাম, ইমেইল এবং ফোন নম্বর আবশ্যক।', 'Name, email, and phone are required.'),
      );
      return;
    }
    try {
      const next = createErpEmployee(erp, session.role, {
        name_bn: empNameBn,
        name_en: empNameBn,
        role: empRole,
        designation_bn: empDesigBn || empRole,
        designation_en: empDesigBn || empRole,
        branch_bn: empBranch,
        email: empEmail,
        phone: empPhone,
        salary_bdt: Number(empSalary) || 0,
      });
      setErp(next);
      setEmpNameBn('');
      setEmpDesigBn('');
      setEmpEmail('');
      setEmpPhone('');
      setEmpSalary('');
      showToast(t(locale, 'নতুন এমপ্লয়ি যুক্ত হয়েছে', 'New employee added'));
    } catch (err) {
      setEmpError(err instanceof Error ? err.message : 'Unable to create employee');
    }
  };

  const handleToggleEmployeeStatus = (empId: string, currentStatus: 'active' | 'inactive') => {
    if (!isAdmin) {
      showToast(
        t(
          locale,
          'শুধুমাত্র অ্যাডমিন এমপ্লয়ির অবস্থা পরিবর্তন করতে পারবেন।',
          'Only admins can modify employee status.',
        ),
      );
      return;
    }
    try {
      const next = updateErpEmployee(erp, session.role, empId, {
        status: currentStatus === 'active' ? 'inactive' : 'active',
      });
      setErp(next);
      showToast(t(locale, 'এমপ্লয়ির স্ট্যাটাস হালনাগাদ হয়েছে', 'Employee status updated'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error updating status');
    }
  };

  const handleBankTransfer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTrfError(null);
    try {
      const next = recordBankTransfer(erp, trfFrom, trfTo, Number(trfAmount), trfNote);
      setErp(next);
      setTrfAmount('');
      setTrfNote('');
      showToast(t(locale, 'ব্যাংক ট্রান্সফার সম্পন্ন হয়েছে', 'Bank transfer recorded'));
    } catch (err) {
      setTrfError(err instanceof Error ? err.message : 'Transfer failed');
    }
  };

  const tabs: ReadonlyArray<{ id: ErpSectionTab; bn: string; en: string; icon: typeof TrendingUp }> = [
    { id: 'overview', bn: 'ওভারভিউ ও হিসাব', en: 'Overview & KPI', icon: TrendingUp },
    { id: 'orders', bn: 'অর্ডার', en: 'Orders', icon: ShoppingBag },
    { id: 'catalog', bn: 'পোশাক ক্যাটালগ', en: 'Garments', icon: Shirt },
    { id: 'fabrics', bn: 'কাপড় ও কালার', en: 'Fabrics & Colors', icon: Layers },
    { id: 'customers', bn: 'কাস্টমার', en: 'Customers', icon: Users },
    { id: 'employees', bn: 'এমপ্লয়ি', en: 'Employees', icon: UserCheck },
    { id: 'suppliers', bn: 'সাপ্লায়ার', en: 'Suppliers', icon: Building2 },
    { id: 'bank', bn: 'ব্যাংক অ্যাকাউন্টিং', en: 'Bank Accounting', icon: Landmark },
    { id: 'measurements', bn: 'মাপের খাতা', en: 'Measurements', icon: Ruler },
    { id: 'invoices', bn: 'রসিদ ও চালান', en: 'Invoices', icon: FileText },
  ];

  const customerMap = useMemo(
    () => new Map(erp.customers.map((c) => [c.id, c])),
    [erp.customers],
  );
  const garmentMap = useMemo(
    () => new Map(erp.garments.map((g) => [g.id, g])),
    [erp.garments],
  );
  const accountMap = useMemo(
    () => new Map(erp.bankAccounts.map((a) => [a.id, a])),
    [erp.bankAccounts],
  );

  const selectedFabricColors = useMemo(
    () => erp.fabricColors.filter((c) => c.fabric_id === selectedFabricId),
    [erp.fabricColors, selectedFabricId],
  );

  return (
    <section className="border border-line bg-ivory-surface rounded-[14px] overflow-hidden">
      <div className="px-5 py-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-ivory/60">
        <div>
          <h2 className="font-display text-xl font-bold text-ink">
            {t(
              locale,
              'সম্পূর্ণ ERP ও হিসাব ব্যবস্থাপনা প্যানেল',
              'Unified ERP & Accounting Suite',
            )}
          </h2>
          <p className="text-xs text-ink-muted">
            {t(
              locale,
              `${formatIntLocale(erp.garments.length, locale)} পোশাক · ${formatIntLocale(erp.fabricCategories.length, locale)} কাপড় ক্যাটাগরি · ${formatIntLocale(erp.fabricColors.length, locale)} কালার · ${formatIntLocale(erp.customers.length, locale)} কাস্টমার · ${formatIntLocale(erp.employees.length, locale)} এমপ্লয়ি`,
              `${erp.garments.length} garments · ${erp.fabricCategories.length} fabric categories · ${erp.fabricColors.length} colors · ${erp.customers.length} customers · ${erp.employees.length} employees`,
            )}
          </p>
        </div>
        <span className="text-xs font-medium text-forest">
          {isAdmin
            ? t(locale, 'পূর্ণ অ্যাডমিন অনুমতি', 'Full Admin Access')
            : t(locale, 'এমপ্লয়ি ভিউ (কর্মী তৈরি বন্ধ)', 'Employee View (Staff Edit Blocked)')}
        </span>
      </div>

      {/* ট্যাব বার */}
      <div
        role="tablist"
        aria-label="ERP মডিউলসমূহ"
        className="flex flex-wrap gap-1.5 px-4 py-3 border-b border-line bg-ivory-surface"
      >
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
                setSearchQuery('');
              }}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-[8px] text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap transition-colors ${
                active
                  ? 'bg-forest text-white'
                  : 'text-ink-muted hover:text-ink hover:bg-forest-soft/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t(locale, item.bn, item.en)}</span>
            </button>
          );
        })}
      </div>

      <div className="p-4 sm:p-6 space-y-6">
        {/* 1. OVERVIEW / KPI */}
        {tab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: t(locale, 'মোট বিক্রয় / রাজস্ব', 'Total Revenue'),
                  value: formatMoneyLocale(summary.revenue_total_bdt, locale),
                  sub: `${t(locale, 'ছাড়', 'Discount')}: ${formatMoneyLocale(summary.discount_total_bdt, locale)}`,
                },
                {
                  label: t(locale, 'মোট আদায় (অগ্রিম)', 'Advance Collected'),
                  value: formatMoneyLocale(summary.advance_collected_bdt, locale),
                  sub: `${t(locale, 'গ্রাহক বকেয়া', 'Customer Due')}: ${formatMoneyLocale(summary.customer_due_total_bdt, locale)}`,
                },
                {
                  label: t(locale, 'COGS (কাপড় + মজুরি ব্যয়)', 'COGS (Fabric + Labor)'),
                  value: formatMoneyLocale(summary.cogs_total_bdt, locale),
                  sub: `${t(locale, 'কাপড় ব্যয়', 'Fabric Cost')}: ${formatMoneyLocale(summary.fabric_cost_total_bdt, locale)}`,
                },
                {
                  label: t(locale, 'মোট লাভ (Gross Profit)', 'Gross Profit'),
                  value: formatMoneyLocale(summary.gross_profit_bdt, locale),
                  sub: `${t(locale, 'মার্জিন', 'Margin')}: ${summary.gross_margin_percent}%`,
                },
                {
                  label: t(locale, 'মাসিক বেতন বিল (Payroll)', 'Monthly Payroll'),
                  value: formatMoneyLocale(summary.payroll_monthly_bdt, locale),
                  sub: `${formatIntLocale(summary.active_employee_count, locale)} ${t(locale, 'সক্রিয় কর্মী', 'active staff')}`,
                },
                {
                  label: t(locale, 'সাপ্লায়ার বকেয়া', 'Supplier Payable'),
                  value: formatMoneyLocale(summary.supplier_payable_bdt, locale),
                  sub: `${t(locale, 'মোট ক্রয়', 'Billed')}: ${formatMoneyLocale(summary.supplier_billed_total_bdt, locale)}`,
                },
                {
                  label: t(locale, 'মোট ব্যাংক ও ক্যাশ ব্যালেন্স', 'Bank & Cash Balance'),
                  value: formatMoneyLocale(summary.bank_total_balance_bdt, locale),
                  sub: `${formatIntLocale(summary.unreconciled_tx_count, locale)} ${t(locale, 'অমীমাংসিত লেনদেন', 'unreconciled tx')}`,
                },
                {
                  label: t(locale, 'নিট নগদ অবস্থান', 'Net Cash Position'),
                  value: formatMoneyLocale(summary.net_cash_position_bdt, locale),
                  sub: t(locale, 'ব্যাংক + গ্রাহক বকেয়া − সাপ্লায়ার দেনা', 'Bank + AR − AP'),
                },
              ].map((kpi) => (
                <div key={kpi.label} className="border border-line rounded-[12px] p-4 space-y-1 bg-ivory/40">
                  <p className="text-xs text-ink-muted">{kpi.label}</p>
                  <p className="text-xl font-bold text-ink tabular-nums">{kpi.value}</p>
                  <p className="text-xs text-ink-muted tabular-nums">{kpi.sub}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. ORDERS */}
        {tab === 'orders' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-line text-xs text-ink-muted">
                  <th className="py-2.5 pr-3 font-medium">{t(locale, 'অর্ডার নং', 'Order No')}</th>
                  <th className="py-2.5 pr-3 font-medium">{t(locale, 'কাস্টমার', 'Customer')}</th>
                  <th className="py-2.5 pr-3 font-medium">{t(locale, 'পোশাক', 'Garment')}</th>
                  <th className="py-2.5 pr-3 font-medium text-right">{t(locale, 'সাবটোটাল', 'Subtotal')}</th>
                  <th className="py-2.5 pr-3 font-medium text-right">{t(locale, 'ছাড়', 'Discount')}</th>
                  <th className="py-2.5 pr-3 font-medium text-right">{t(locale, 'মোট', 'Total')}</th>
                  <th className="py-2.5 pr-3 font-medium text-right">{t(locale, 'অগ্রিম', 'Advance')}</th>
                  <th className="py-2.5 pr-3 font-medium text-right">{t(locale, 'বকেয়া', 'Due')}</th>
                  <th className="py-2.5 font-medium">{t(locale, 'অবস্থা', 'Status')}</th>
                </tr>
              </thead>
              <tbody>
                {erp.orders.map((ord) => {
                  const cust = customerMap.get(ord.customer_id);
                  const grm = garmentMap.get(ord.garment_id);
                  const calc = computeOrderMath(ord);
                  return (
                    <tr key={ord.id} className="border-b border-line/70 hover:bg-ivory/60">
                      <td className="py-2.5 pr-3 font-mono text-xs font-semibold tabular-nums">{ord.order_no}</td>
                      <td className="py-2.5 pr-3">{cust ? t(locale, cust.name_bn, cust.name_en) : ord.customer_id}</td>
                      <td className="py-2.5 pr-3">{grm ? t(locale, grm.name_bn, grm.name_en) : ord.garment_id}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{formatMoneyLocale(calc.subtotal_bdt, locale)}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{formatMoneyLocale(calc.discount_bdt, locale)}</td>
                      <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">{formatMoneyLocale(calc.total_bdt, locale)}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums text-forest">{formatMoneyLocale(calc.advance_bdt, locale)}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums text-danger">{formatMoneyLocale(calc.due_bdt, locale)}</td>
                      <td className="py-2.5 text-xs text-ink-muted">{ord.status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 3. GARMENTS CATALOG (54 ITEMS + 9 CATEGORIES) */}
        {tab === 'catalog' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-3 md:items-end justify-between">
              <div className="w-full md:w-80">
                <CustomInput
                  label={t(locale, 'পোশাক খুঁজুন (নাম বা SKU)', 'Search Garments (Name or SKU)')}
                  value={searchQuery}
                  onValueChange={setSearchQuery}
                  placeholder={t(locale, 'যেমন: পাঞ্জাবি বা BT-BLZ', 'e.g. Blazer or BT-PNJ')}
                  clearable
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`px-3 min-h-[36px] rounded-[8px] text-xs font-medium cursor-pointer whitespace-nowrap ${
                    categoryFilter === 'all' ? 'bg-forest text-white' : 'border border-line text-ink-muted hover:text-ink'
                  }`}
                >
                  {t(locale, 'সবগুলো', 'All')} ({formatIntLocale(erp.garments.length, locale)})
                </button>
                {Object.entries(GARMENT_CATEGORY_LABELS).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategoryFilter(key)}
                    className={`px-3 min-h-[36px] rounded-[8px] text-xs font-medium cursor-pointer whitespace-nowrap ${
                      categoryFilter === key ? 'bg-forest text-white' : 'border border-line text-ink-muted hover:text-ink'
                    }`}
                  >
                    {t(locale, label.bn, label.en)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredGarments.map((item) => (
                <article key={item.id} className="border border-line rounded-[12px] overflow-hidden bg-ivory-surface flex flex-col">
                  <div className="aspect-[4/3] bg-ivory border-b border-line overflow-hidden">
                    <img
                      src={item.image_url}
                      alt={t(locale, item.name_bn, item.name_en)}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3.5 space-y-1 flex-1 flex flex-col">
                    <p className="text-[11px] font-mono text-ink-muted">
                      {item.sku} · {t(locale, GARMENT_CATEGORY_LABELS[item.category]?.bn ?? item.category, GARMENT_CATEGORY_LABELS[item.category]?.en ?? item.category)}
                    </p>
                    <h3 className="text-sm font-semibold text-ink">{t(locale, item.name_bn, item.name_en)}</h3>
                    <p className="text-sm font-bold text-forest tabular-nums mt-auto pt-2">
                      {formatMoneyLocale(item.price, locale)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* 4. FABRICS & COLORS (6 CATEGORIES, 36 COLORS) */}
        {tab === 'fabrics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {erp.fabricCategories.map((fab) => {
                const active = selectedFabricId === fab.id;
                const colorsCount = erp.fabricColors.filter((c) => c.fabric_id === fab.id).length;
                return (
                  <button
                    key={fab.id}
                    type="button"
                    onClick={() => setSelectedFabricId(fab.id)}
                    className={`text-left border rounded-[12px] overflow-hidden cursor-pointer transition-colors ${
                      active ? 'border-forest bg-forest-soft/40' : 'border-line hover:border-forest/60 bg-ivory-surface'
                    }`}
                  >
                    <div className="aspect-[16/9] bg-ivory border-b border-line overflow-hidden">
                      <img
                        src={fab.image_url}
                        alt={t(locale, fab.name_bn, fab.name_en)}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 space-y-1">
                      <h3 className="text-sm font-bold text-ink">{t(locale, fab.name_bn, fab.name_en)}</h3>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {formatMoneyLocale(fab.price_per_yard_bdt, locale)}/{t(locale, 'গজ', 'yd')} · {formatIntLocale(fab.stock_yards, locale)} {t(locale, 'গজ মজুত', 'yds')} · {formatIntLocale(colorsCount, locale)} {t(locale, 'কালার', 'colors')}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 border-t border-line pt-5">
              <h3 className="text-base font-semibold text-ink">
                {t(locale, 'নির্বাচিত কাপড়ের কালারসমূহ', 'Colors for Selected Fabric')}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {selectedFabricColors.map((col) => (
                  <div key={col.id} className="border border-line rounded-[10px] overflow-hidden bg-ivory-surface">
                    <div className="aspect-square relative overflow-hidden bg-ivory border-b border-line">
                      <img
                        src={col.image_url}
                        alt={t(locale, col.name_bn, col.name_en)}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-2.5 flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded-sm border border-line shrink-0"
                        style={{ backgroundColor: col.hex }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-ink truncate">{t(locale, col.name_bn, col.name_en)}</p>
                        <p className="text-[11px] text-ink-muted tabular-nums">
                          {formatIntLocale(col.stock_yards, locale)} {t(locale, 'গজ', 'yd')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 5. CUSTOMERS (10+) */}
        {tab === 'customers' && (
          <div className="space-y-4">
            <div className="max-w-sm">
              <CustomInput
                label={t(locale, 'কাস্টমার খুঁজুন', 'Search Customers')}
                value={searchQuery}
                onValueChange={setSearchQuery}
                placeholder={t(locale, 'নাম, ফোন বা ইমেইল', 'Name, phone, or email')}
                clearable
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-line text-xs text-ink-muted">
                    <th className="py-2.5 pr-3 font-medium">ID</th>
                    <th className="py-2.5 pr-3 font-medium">{t(locale, 'নাম', 'Name')}</th>
                    <th className="py-2.5 pr-3 font-medium">{t(locale, 'ফোন', 'Phone')}</th>
                    <th className="py-2.5 pr-3 font-medium">{t(locale, 'ইমেইল', 'Email')}</th>
                    <th className="py-2.5 pr-3 font-medium text-right">{t(locale, 'অর্ডার', 'Orders')}</th>
                    <th className="py-2.5 pr-3 font-medium text-right">{t(locale, 'মোট খরচ', 'Spent')}</th>
                    <th className="py-2.5 font-medium text-right">{t(locale, 'বকেয়া', 'Due')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((c) => (
                    <tr key={c.id} className="border-b border-line/70 hover:bg-ivory/60">
                      <td className="py-2.5 pr-3 font-mono text-xs">{c.id}</td>
                      <td className="py-2.5 pr-3 font-medium">{t(locale, c.name_bn, c.name_en)}</td>
                      <td className="py-2.5 pr-3 tabular-nums text-xs">{c.phone}</td>
                      <td className="py-2.5 pr-3 text-xs text-ink-muted">{c.email}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{formatIntLocale(c.total_orders, locale)}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{formatMoneyLocale(c.total_spent_bdt, locale)}</td>
                      <td className="py-2.5 text-right tabular-nums text-danger">{formatMoneyLocale(c.total_due_bdt, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. EMPLOYEES (ADMIN-ONLY CREATE/EDIT/DEACTIVATE) */}
        {tab === 'employees' && (
          <div className="space-y-6">
            {!isAdmin ? (
              <div className="border border-gold-border bg-ivory rounded-[12px] p-4 flex items-center gap-3 text-sm text-ink-muted">
                <Lock className="w-5 h-5 text-forest shrink-0" aria-hidden="true" />
                <span>
                  {t(
                    locale,
                    'নতুন এমপ্লয়ি তৈরি, সম্পাদনা বা নিষ্ক্রিয় করার ক্ষমতা শুধুমাত্র অ্যাডমিনের জন্য সংরক্ষিত। আপনি কেবল তালিকা দেখতে পারবেন।',
                    'Creating, editing, or deactivating employees is restricted to Admins only. You have read-only access.',
                  )}
                </span>
              </div>
            ) : (
              <form onSubmit={handleCreateEmployee} className="border border-line rounded-[12px] p-4 sm:p-5 bg-ivory/40 space-y-4">
                <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                  <Plus className="w-4 h-4 text-forest" aria-hidden="true" />
                  <span>{t(locale, 'নতুন এমপ্লয়ি যুক্ত করুন (শুধু অ্যাডমিন)', 'Add New Employee (Admin Only)')}</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <CustomInput label={t(locale, 'নাম', 'Name')} value={empNameBn} onValueChange={setEmpNameBn} required />
                  <CustomInput label={t(locale, 'পদবি', 'Designation')} value={empDesigBn} onValueChange={setEmpDesigBn} placeholder="দর্জি / কাটিং মাস্টার" />
                  <CustomSelect
                    label={t(locale, 'রোল', 'Role')}
                    value={empRole}
                    onChange={setEmpRole}
                    options={[
                      { value: 'master', labelBn: 'মাস্টার টেইলার' },
                      { value: 'cutting', labelBn: 'কাটিং মাস্টার' },
                      { value: 'tailor', labelBn: 'দর্জি' },
                      { value: 'cashier', labelBn: 'ক্যাশিয়ার' },
                      { value: 'delivery', labelBn: 'ডেলিভারি' },
                    ]}
                  />
                  <CustomInput label={t(locale, 'ইমেইল', 'Email')} type="email" value={empEmail} onValueChange={setEmpEmail} required />
                  <CustomInput label={t(locale, 'ফোন', 'Phone')} value={empPhone} onValueChange={setEmpPhone} required />
                  <CustomInput label={t(locale, 'মাসিক বেতন (৳)', 'Salary (BDT)')} value={empSalary} onValueChange={setEmpSalary} placeholder="22000" />
                </div>
                {empError && <p className="text-xs text-danger font-medium">{empError}</p>}
                <button
                  type="submit"
                  className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[42px] rounded-[10px] text-sm font-medium cursor-pointer"
                >
                  {t(locale, 'এমপ্লয়ি সংরক্ষণ করুন', 'Save Employee')}
                </button>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse min-w-[740px]">
                <thead>
                  <tr className="border-b border-line text-xs text-ink-muted">
                    <th className="py-2.5 pr-3 font-medium">ID</th>
                    <th className="py-2.5 pr-3 font-medium">{t(locale, 'নাম ও পদবি', 'Name & Role')}</th>
                    <th className="py-2.5 pr-3 font-medium">{t(locale, 'শাখা', 'Branch')}</th>
                    <th className="py-2.5 pr-3 font-medium">{t(locale, 'যোগাযোগ', 'Contact')}</th>
                    <th className="py-2.5 pr-3 font-medium text-right">{t(locale, 'বেতন', 'Salary')}</th>
                    <th className="py-2.5 pr-3 font-medium">{t(locale, 'অবস্থা', 'Status')}</th>
                    {isAdmin && <th className="py-2.5 font-medium text-right">{t(locale, 'অ্যাকশন', 'Action')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {erp.employees.map((emp) => (
                    <tr key={emp.id} className="border-b border-line/70 hover:bg-ivory/60">
                      <td className="py-2.5 pr-3 font-mono text-xs">{emp.id}</td>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-ink">{t(locale, emp.name_bn, emp.name_en)}</p>
                        <p className="text-xs text-ink-muted">{t(locale, emp.designation_bn, emp.designation_en)}</p>
                      </td>
                      <td className="py-2.5 pr-3 text-xs">{emp.branch_bn}</td>
                      <td className="py-2.5 pr-3 text-xs text-ink-muted">{emp.phone} · {emp.email}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{formatMoneyLocale(emp.salary_bdt, locale)}</td>
                      <td className="py-2.5 pr-3 text-xs font-medium">
                        <span className={emp.status === 'active' ? 'text-forest' : 'text-danger'}>
                          {emp.status === 'active' ? t(locale, 'সক্রিয়', 'Active') : t(locale, 'নিষ্ক্রিয়', 'Inactive')}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleEmployeeStatus(emp.id, emp.status)}
                            className="border border-line hover:border-forest text-xs font-medium px-3 min-h-[32px] rounded-[8px] cursor-pointer whitespace-nowrap"
                          >
                            {emp.status === 'active'
                              ? t(locale, 'নিষ্ক্রিয় করুন', 'Deactivate')
                              : t(locale, 'সক্রিয় করুন', 'Activate')}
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

        {/* 7. SUPPLIERS (BOTH ADMIN & EMPLOYEE CAN VIEW) */}
        {tab === 'suppliers' && (
          <div className="space-y-4">
            {erp.suppliers.map((sup) => (
              <div key={sup.id} className="border border-line rounded-[12px] p-4 sm:p-5 space-y-4 bg-ivory/30">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-line pb-3">
                  <div>
                    <h3 className="text-base font-bold text-ink">{t(locale, sup.name_bn, sup.name_en)}</h3>
                    <p className="text-xs text-ink-muted">
                      {sup.contact_person} · {sup.phone} · {sup.location_bn}
                    </p>
                  </div>
                  <div className="text-sm tabular-nums sm:text-right">
                    <p className="font-semibold text-ink">
                      {t(locale, 'মোট বিল:', 'Billed:')} {formatMoneyLocale(sup.total_billed_bdt, locale)}
                    </p>
                    <p className="text-xs text-danger font-medium">
                      {t(locale, 'বকেয়া:', 'Due:')} {formatMoneyLocale(sup.due_bdt, locale)}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold text-ink-muted mb-2">{t(locale, 'চালান তালিকা', 'Purchase Challans')}</p>
                    <div className="space-y-2">
                      {sup.challans.map((ch) => (
                        <div key={ch.id} className="flex justify-between text-xs border-b border-line/60 pb-1.5 gap-2">
                          <span>
                            <span className="font-mono font-semibold">{ch.id}</span> · {ch.fabric_bn} ({ch.date})
                          </span>
                          <span className="tabular-nums font-medium shrink-0">
                            {formatMoneyLocale(ch.amount_bdt, locale)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-ink-muted mb-2">{t(locale, 'পেমেন্ট হিস্ট্রি', 'Payment History')}</p>
                    <div className="space-y-2">
                      {sup.payments.map((pm) => (
                        <div key={pm.id} className="flex justify-between text-xs border-b border-line/60 pb-1.5 gap-2">
                          <span>
                            <span className="font-mono">{pm.ref}</span> · {pm.method} ({pm.date})
                          </span>
                          <span className="tabular-nums font-medium text-forest shrink-0">
                            {formatMoneyLocale(pm.amount_bdt, locale)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 8. BANK ACCOUNTING */}
        {tab === 'bank' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {erp.bankAccounts.map((acc) => (
                <div key={acc.id} className="border border-line rounded-[12px] p-4 bg-ivory/40 space-y-1">
                  <p className="text-xs text-ink-muted">{acc.bank_name} · {acc.account_no}</p>
                  <p className="text-sm font-semibold text-ink">{t(locale, acc.name_bn, acc.name_en)}</p>
                  <p className="text-xl font-bold text-forest tabular-nums">{formatMoneyLocale(acc.balance_bdt, locale)}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleBankTransfer} className="border border-line rounded-[12px] p-4 sm:p-5 bg-ivory/40 space-y-4">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-forest" aria-hidden="true" />
                <span>{t(locale, 'অ্যাকাউন্ট ট্রান্সফার', 'Inter-Account Transfer')}</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <CustomSelect
                  label={t(locale, 'উৎস অ্যাকাউন্ট', 'From Account')}
                  value={trfFrom}
                  onChange={setTrfFrom}
                  options={erp.bankAccounts.map((a) => ({ value: a.id, labelBn: t(locale, a.name_bn, a.name_en) }))}
                />
                <CustomSelect
                  label={t(locale, 'গন্তব্য অ্যাকাউন্ট', 'To Account')}
                  value={trfTo}
                  onChange={setTrfTo}
                  options={erp.bankAccounts.map((a) => ({ value: a.id, labelBn: t(locale, a.name_bn, a.name_en) }))}
                />
                <CustomInput
                  label={t(locale, 'টাকার পরিমাণ (৳)', 'Amount (BDT)')}
                  value={trfAmount}
                  onValueChange={setTrfAmount}
                  placeholder="5000"
                  required
                />
                <CustomInput
                  label={t(locale, 'নোট (ঐচ্ছিক)', 'Reference Note')}
                  value={trfNote}
                  onValueChange={setTrfNote}
                  placeholder={t(locale, 'ক্যাশ জমা', 'Cash deposit')}
                />
              </div>
              {trfError && <p className="text-xs text-danger font-medium">{trfError}</p>}
              <button
                type="submit"
                className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[42px] rounded-[10px] text-sm font-medium cursor-pointer"
              >
                {t(locale, 'ট্রান্সফার নিশ্চিত করুন', 'Record Transfer')}
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-line text-xs text-ink-muted">
                    <th className="py-2.5 pr-3 font-medium">{t(locale, 'তারিখ', 'Date')}</th>
                    <th className="py-2.5 pr-3 font-medium">{t(locale, 'অ্যাকাউন্ট', 'Account')}</th>
                    <th className="py-2.5 pr-3 font-medium">{t(locale, 'বিবরণ', 'Description')}</th>
                    <th className="py-2.5 pr-3 font-medium">{t(locale, 'ধরন', 'Type')}</th>
                    <th className="py-2.5 pr-3 font-medium text-right">{t(locale, 'পরিমাণ', 'Amount')}</th>
                    <th className="py-2.5 font-medium text-right">{t(locale, 'রিকনসিলিয়েশন', 'Reconciled')}</th>
                  </tr>
                </thead>
                <tbody>
                  {erp.bankTransactions.map((tx) => {
                    const acc = accountMap.get(tx.account_id);
                    return (
                      <tr key={tx.id} className="border-b border-line/70 hover:bg-ivory/60">
                        <td className="py-2.5 pr-3 text-xs tabular-nums">{tx.date}</td>
                        <td className="py-2.5 pr-3 text-xs">{acc ? t(locale, acc.name_bn, acc.name_en) : tx.account_id}</td>
                        <td className="py-2.5 pr-3 text-xs">{tx.description_bn}</td>
                        <td className={`py-2.5 pr-3 text-xs font-medium ${tx.type === 'credit' ? 'text-forest' : 'text-danger'}`}>
                          {tx.type === 'credit' ? t(locale, 'ক্রেডিট (+)', 'Credit (+)') : t(locale, 'ডেবিট (−)', 'Debit (−)')}
                        </td>
                        <td className="py-2.5 pr-3 text-right tabular-nums font-medium">{formatMoneyLocale(tx.amount_bdt, locale)}</td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setErp(toggleBankTxReconciled(erp, tx.id));
                              showToast(t(locale, 'রিকনসিলিয়েশন স্ট্যাটাস আপডেট হয়েছে', 'Reconciliation updated'));
                            }}
                            className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 min-h-[30px] rounded-[8px] border cursor-pointer ${
                              tx.reconciled ? 'border-forest text-forest bg-forest-soft/60' : 'border-line text-ink-muted hover:border-forest'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{tx.reconciled ? t(locale, 'মিলানো', 'Matched') : t(locale, 'মিলান', 'Verify')}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 9. MEASUREMENTS */}
        {tab === 'measurements' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-line text-xs text-ink-muted">
                  <th className="py-2.5 pr-3 font-medium">ID</th>
                  <th className="py-2.5 pr-3 font-medium">{t(locale, 'কাস্টমার', 'Customer')}</th>
                  <th className="py-2.5 pr-3 font-medium">{t(locale, 'পোশাক', 'Category')}</th>
                  <th className="py-2.5 pr-3 font-medium">{t(locale, 'পদ্ধতি', 'Method')}</th>
                  <th className="py-2.5 pr-3 font-medium">{t(locale, 'মাপসমূহ (ইঞ্চি)', 'Measurements (in)')}</th>
                  <th className="py-2.5 font-medium">{t(locale, 'হালনাগাদ', 'Updated')}</th>
                </tr>
              </thead>
              <tbody>
                {erp.measurements.map((m) => {
                  const cust = customerMap.get(m.customer_id);
                  const cat = GARMENT_CATEGORY_LABELS[m.garment_category];
                  return (
                    <tr key={m.id} className="border-b border-line/70 hover:bg-ivory/60">
                      <td className="py-2.5 pr-3 font-mono text-xs">{m.id}</td>
                      <td className="py-2.5 pr-3">{cust ? t(locale, cust.name_bn, cust.name_en) : m.customer_id}</td>
                      <td className="py-2.5 pr-3 text-xs">{cat ? t(locale, cat.bn, cat.en) : m.garment_category}</td>
                      <td className="py-2.5 pr-3 text-xs text-ink-muted">
                        {m.method === 'shop_visit' ? t(locale, 'দোকানে এসে', 'Shop Visit') : t(locale, 'অনলাইনে নিজে', 'Online Self')}
                      </td>
                      <td className="py-2.5 pr-3 text-xs font-mono tabular-nums">
                        {Object.entries(m.values)
                          .map(([k, v]) => `${k}: ${v}"`)
                          .join(', ')}
                      </td>
                      <td className="py-2.5 text-xs tabular-nums text-ink-muted">{m.updated_at}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 10. INVOICES */}
        {tab === 'invoices' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse min-w-[740px]">
              <thead>
                <tr className="border-b border-line text-xs text-ink-muted">
                  <th className="py-2.5 pr-3 font-medium">{t(locale, 'ইনভয়েস', 'Invoice')}</th>
                  <th className="py-2.5 pr-3 font-medium">{t(locale, 'অর্ডার', 'Order')}</th>
                  <th className="py-2.5 pr-3 font-medium">{t(locale, 'কাস্টমার', 'Customer')}</th>
                  <th className="py-2.5 pr-3 font-medium">{t(locale, 'তারিখ', 'Issued')}</th>
                  <th className="py-2.5 pr-3 font-medium text-right">{t(locale, 'মোট', 'Total')}</th>
                  <th className="py-2.5 pr-3 font-medium text-right">{t(locale, 'পরিশোধিত', 'Paid')}</th>
                  <th className="py-2.5 pr-3 font-medium text-right">{t(locale, 'বকেয়া', 'Due')}</th>
                  <th className="py-2.5 font-medium">{t(locale, 'অবস্থা', 'Status')}</th>
                </tr>
              </thead>
              <tbody>
                {erp.invoices.map((inv) => {
                  const cust = customerMap.get(inv.customer_id);
                  return (
                    <tr key={inv.id} className="border-b border-line/70 hover:bg-ivory/60">
                      <td className="py-2.5 pr-3 font-mono text-xs font-semibold">{inv.id}</td>
                      <td className="py-2.5 pr-3 font-mono text-xs">{inv.order_no}</td>
                      <td className="py-2.5 pr-3">{cust ? t(locale, cust.name_bn, cust.name_en) : inv.customer_id}</td>
                      <td className="py-2.5 pr-3 text-xs tabular-nums">{inv.issued_date}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums font-medium">{formatMoneyLocale(inv.total_bdt, locale)}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums text-forest">{formatMoneyLocale(inv.paid_bdt, locale)}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums text-danger">{formatMoneyLocale(inv.due_bdt, locale)}</td>
                      <td className="py-2.5 text-xs font-medium">{inv.payment_status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
