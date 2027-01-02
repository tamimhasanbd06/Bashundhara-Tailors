'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  ClipboardList,
  FileText,
  Layers,
  LogOut,
  RotateCcw,
  RotateCw,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  formatNumberBn,
  orderStateLabelBn,
  pieceStatusLabelBn,
  toBnDigits,
} from '../../domain/format';
import {
  CustodyItem,
  DeskSummary,
  Fabric,
  MeasurementRecord,
  OrderRecord,
  PaymentEntry,
  RollRecord,
  SupplierRecord,
} from '../../domain/types';
import { tailorService } from '../../services';
import {
  getAdminDataset,
  getCustomerDirectory,
  getEmployeeDirectory,
  isAdminRole,
} from '../../services/roleData';
import { useApp } from '../../state/AppContext';
import { DemoNotice, MoneyText } from '../DesignPrimitives';
import { CustomInput } from '../forms';
import dynamic from 'next/dynamic';
import {
  computeAvailableRollYards,
  computeCustodyRemainingYards,
} from '../desk/deskHelpers';
import { DemoLiveOverviewPanel } from '../demo/DemoLiveOverviewPanel';

const TabSkeleton = () => (
  <div className="min-h-[300px] rounded-[14px] border border-line bg-ivory-surface/70 animate-pulse" />
);
const DeskPrintModal = dynamic(
  () => import('../desk/DeskPrintModal').then((m) => m.DeskPrintModal),
  { ssr: false },
);
const ErpWorkspace = dynamic(
  () => import('../erp/ErpWorkspace').then((m) => m.ErpWorkspace),
  { ssr: false, loading: TabSkeleton },
);
const AdminCommerceTab = dynamic(
  () => import('../commerce/AdminCommerceTab').then((m) => m.AdminCommerceTab),
  { ssr: false, loading: TabSkeleton },
);
const DemoDataManagementPanel = dynamic(
  () => import('../demo/DemoDataManagementPanel').then((m) => m.DemoDataManagementPanel),
  { ssr: false, loading: TabSkeleton },
);

type AdminTab = 'overview' | 'commerce' | 'customers' | 'employees' | 'orders' | 'inventory' | 'settings';

/**
 * বসুন্ধরা টেইলার্স — সম্পূর্ণ অ্যাডমিন ড্যাশবোর্ড (/admin)
 * উৎস: src/data/admin.json, src/data/employee.json, src/data/customer.json এবং tailorService।
 * RBAC: কেবল মালিক (owner) ও ম্যানেজার (manager) প্রবেশ করতে পারবেন।
 */
export function AdminDashboardSection() {
  const { session, navigate, logout, resetDemo, showToast } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [summary, setSummary] = useState<DeskSummary | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [measurements, setMeasurements] = useState<MeasurementRecord[]>([]);
  const [dimensionLabels, setDimensionLabels] = useState<Record<string, string>>({});
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [rolls, setRolls] = useState<RollRecord[]>([]);
  const [custody, setCustody] = useState<CustodyItem[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);

  const [printState, setPrintState] = useState<{
    mode: 'job-card' | 'receipt';
    order: OrderRecord;
    payment: PaymentEntry | null;
  } | null>(null);
  const printReturnRef = useRef<HTMLElement | null>(null);
  const loadSeq = useRef(0);

  const adminData = useMemo(() => getAdminDataset(), []);
  const employees = useMemo(() => getEmployeeDirectory(), []);
  const customers = useMemo(() => getCustomerDirectory(), []);

  const allowed = isAdminRole(session.role);

  const loadAll = useCallback(async () => {
    if (!allowed) return;
    const seq = (loadSeq.current += 1);
    setLoading(true);
    setError(null);
    try {
      const [sum, ord, ms, fab, rl, cu, sup, pTpl, jTpl, pjTpl] = await Promise.all([
        tailorService.getDeskSummary(),
        tailorService.listAllOrders(),
        tailorService.listMeasurements(),
        tailorService.listFabrics(),
        tailorService.listRolls(),
        tailorService.listCustody(),
        tailorService.listSuppliers(),
        tailorService.getMeasurementTemplate('panjabi'),
        tailorService.getMeasurementTemplate('jubba'),
        tailorService.getMeasurementTemplate('pajama'),
      ]);
      if (loadSeq.current !== seq) return;
      const dimMap: Record<string, string> = {};
      for (const tpl of [pTpl, jTpl, pjTpl]) {
        for (const dim of tpl.dimensions) dimMap[dim.code] = dim.labelBn;
      }
      setDimensionLabels(dimMap);
      setSummary(sum);
      setOrders(ord);
      setMeasurements(ms);
      setFabrics(fab);
      setRolls(rl);
      setCustody(cu);
      setSuppliers(sup);
    } catch {
      if (loadSeq.current !== seq) return;
      setError('অ্যাডমিন ড্যাশবোর্ডের তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      if (loadSeq.current === seq) setLoading(false);
    }
  }, [allowed]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.nameBn.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.mobile.includes(q) ||
        c.id.toLowerCase().includes(q),
    );
  }, [customers, searchQuery]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.nameBn.toLowerCase().includes(q) ||
        e.designationBn.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.branchBn.toLowerCase().includes(q),
    );
  }, [employees, searchQuery]);

  if (!allowed) {
    return (
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 lg:px-10 py-16 text-center space-y-5">
        <div className="border border-danger/40 bg-danger-soft rounded-[14px] p-8 space-y-4">
          <ShieldCheck className="w-10 h-10 text-danger mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-ink">অ্যাডমিন অনুমতি প্রয়োজন</h1>
          <p className="text-sm text-ink-muted">
            এই পাতাটি কেবল প্রধান অ্যাডমিন (<span className="font-mono text-ink">admin@gmail.com</span> / পিন <span className="font-mono text-ink">1234</span>) ও ম্যানেজারের জন্য সংরক্ষিত।
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/login?next=/admin')}
              className="bt-btn-lift bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
            >
              অ্যাডমিন হিসেবে প্রবেশ করুন
            </button>
            <button
              type="button"
              onClick={() => navigate(session.role === 'customer' ? '/account' : '/employee')}
              className="border border-line-strong bg-ivory-surface hover:border-forest text-ink px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
            >
              নিজের প্যানেলে ফিরুন
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; labelBn: string; icon: typeof Users }[] = [
    { id: 'overview', labelBn: 'সারাংশ', icon: Building2 },
    { id: 'commerce', labelBn: 'রেডিমেড ও কাস্টম কমার্স', icon: FileText },
    { id: 'customers', labelBn: `কাস্টমার (${toBnDigits(customers.length)})`, icon: Users },
    { id: 'employees', labelBn: `এমপ্লয়ি (${toBnDigits(employees.length)})`, icon: ShieldCheck },
    { id: 'orders', labelBn: `অর্ডার ও মাপ (${toBnDigits(orders.length)})`, icon: ClipboardList },
    { id: 'inventory', labelBn: 'রোল ও হেফাজত', icon: Layers },
    { id: 'settings', labelBn: 'রিপোর্ট ও সেটিংস', icon: Settings },
  ];

  const handleOpenPrint = (
    mode: 'job-card' | 'receipt',
    order: OrderRecord,
    payment: PaymentEntry | null,
    trigger: HTMLElement | null,
  ) => {
    printReturnRef.current = trigger;
    setPrintState({ mode, order, payment });
  };

  return (
    <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-8 md:py-10 space-y-6 bt-fade-in">
      {/* শিরোনাম */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-forest tracking-wide">
            অ্যাডমিন কন্ট্রোল সেন্টার • RBAC সুরক্ষিত
          </p>
          <h1 className="font-display text-3xl font-bold text-ink">
            {adminData.adminProfile.displayNameBn}
          </h1>
          <p className="text-sm text-ink-muted">
            {adminData.adminProfile.titleBn} · {adminData.adminProfile.email} · {adminData.adminProfile.branchBn}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('/desk')}
            className="border border-forest text-forest hover:bg-forest-soft px-4 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer transition-colors"
          >
            কাজের ডেস্ক খুলুন
          </button>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 border border-line-strong bg-ivory-surface hover:border-forest text-ink px-4 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer transition-colors"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
            <span>রিফ্রেশ</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              showToast('অ্যাডমিন প্যানেল থেকে বের হয়েছেন');
              navigate('/login');
            }}
            className="inline-flex items-center gap-1.5 border border-line-strong bg-ivory-surface hover:border-danger hover:text-danger text-ink px-4 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>বের হন</span>
          </button>
        </div>
      </div>

      {/* ট্যাব বার */}
      <nav aria-label="অ্যাডমিন বিভাগ" className="flex flex-wrap gap-2 border-b border-line pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                setTab(t.id);
                setSearchQuery('');
              }}
              className={`inline-flex items-center gap-2 px-4 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer transition-all ${
                active
                  ? 'bg-forest text-white shadow-sm'
                  : 'border border-line bg-ivory-surface text-ink-muted hover:text-ink hover:border-forest'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.labelBn}</span>
            </button>
          );
        })}
      </nav>

      {error && (
        <div role="alert" className="p-4 rounded-[12px] border border-danger/40 bg-danger-soft text-danger text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-[14px] bg-forest-soft/50 border border-line animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* সারাংশ ট্যাব */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                <div className="bt-card-hover border border-line rounded-[14px] bg-ivory-surface p-5 space-y-1">
                  <div className="text-xs text-ink-muted">মোট বিক্রি (নমুনা)</div>
                  <div className="text-2xl font-bold text-ink">
                    <MoneyText minor={summary?.totalSalesMinor ?? 0} />
                  </div>
                  <div className="text-xs text-forest">
                    মাসিক লক্ষ্যমাত্রা: <MoneyText minor={adminData.dashboardMetrics.monthlyTargetRevenueMinor} />
                  </div>
                </div>
                <div className="bt-card-hover border border-line rounded-[14px] bg-ivory-surface p-5 space-y-1">
                  <div className="text-xs text-ink-muted">মোট আদায় / বকেয়া</div>
                  <div className="text-2xl font-bold text-forest">
                    <MoneyText minor={summary?.totalCollectedMinor ?? 0} />
                  </div>
                  <div className="text-xs text-danger">
                    বকেয়া: <MoneyText minor={summary?.totalDueMinor ?? 0} />
                  </div>
                </div>
                <div className="bt-card-hover border border-line rounded-[14px] bg-ivory-surface p-5 space-y-1">
                  <div className="text-xs text-ink-muted">কাস্টমার ও এমপ্লয়ি</div>
                  <div className="text-2xl font-bold text-ink tabular-nums">
                    {toBnDigits(customers.length)} / {toBnDigits(employees.length)}
                  </div>
                  <div className="text-xs text-ink-muted">
                    সক্রিয় শাখা: {toBnDigits(adminData.shopSettings.branches.length)}টি
                  </div>
                </div>
                <div className="bt-card-hover border border-line rounded-[14px] bg-ivory-surface p-5 space-y-1">
                  <div className="text-xs text-ink-muted">কাপড় ও ক্যাটালগ</div>
                  <div className="text-2xl font-bold text-ink tabular-nums">
                    {toBnDigits(fabrics.length)} কাপড় · {toBnDigits(rolls.length)} রোল
                  </div>
                  <div className="text-xs text-ink-muted">
                    মাপ বাকি: {toBnDigits(summary?.pendingMeasurement ?? 0)}টি পোশাক
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6">
                <div className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-3">
                  <h2 className="font-display text-lg font-bold text-ink">শাখাভিত্তিক লক্ষ্যমাত্রা</h2>
                  <div className="space-y-3">
                    {adminData.shopSettings.branches.map((br) => (
                      <div key={br.id} className="flex items-center justify-between border border-line rounded-[10px] p-3 text-sm">
                        <div>
                          <div className="font-semibold text-ink">{br.nameBn}</div>
                          <div className="text-xs text-ink-muted">
                            কর্মী: {toBnDigits(br.activeStaffCount)} জন · {br.statusBn}
                          </div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="font-semibold text-forest">{toBnDigits(br.targetMonthlyOrders)}টি</div>
                          <div className="text-xs text-ink-muted">মাসিক লক্ষ্য</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-3">
                  <h2 className="font-display text-lg font-bold text-ink">সাম্প্রতিক কার্যক্রম (অডিট লগ)</h2>
                  <ul className="space-y-3">
                    {adminData.auditHighlights.map((item) => (
                      <li key={item.id} className="border-l-2 border-forest pl-3 space-y-0.5">
                        <p className="text-sm text-ink font-medium">{item.actionBn}</p>
                        <p className="text-xs text-ink-muted">
                          {item.actorBn} · {item.timestampBn}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <DemoLiveOverviewPanel />
            </div>
          )}

          {/* কাস্টমার ট্যাব */}
          {tab === 'customers' && (
            <div className="space-y-4">
              <div className="max-w-md">
                <CustomInput
                  label="কাস্টমার খুঁজুন"
                  placeholder="নাম, ইমেইল, আইডি বা মোবাইল নম্বর"
                  value={searchQuery}
                  onValueChange={setSearchQuery}
                  clearable
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredCustomers.map((c) => (
                  <article key={c.id} className="bt-card-hover border border-line rounded-[14px] bg-ivory-surface p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-forest font-semibold">{c.id} · {c.tierBn}</div>
                        <h3 className="font-display text-lg font-bold text-ink">{c.nameBn}</h3>
                        <p className="text-xs text-ink-muted">{c.email} · {c.mobileMasked}</p>
                      </div>
                      <span className="text-xs px-2.5 py-1 rounded-[8px] bg-forest-soft text-forest font-medium">
                        {c.preferredBranchBn}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-line text-xs tabular-nums">
                      <div>
                        <span className="text-ink-muted block">অর্ডার</span>
                        <span className="font-semibold text-ink">{toBnDigits(c.totalOrders)}টি</span>
                      </div>
                      <div>
                        <span className="text-ink-muted block">পরিশোধিত</span>
                        <span className="font-semibold text-forest"><MoneyText minor={c.totalPaidMinor} /></span>
                      </div>
                      <div>
                        <span className="text-ink-muted block">বকেয়া</span>
                        <span className="font-semibold text-danger"><MoneyText minor={c.totalDueMinor} /></span>
                      </div>
                    </div>
                    <p className="text-xs text-ink-muted">{c.lastMeasurementStatusBn}</p>
                    <p className="text-xs text-ink-subtle">{c.primaryAddressBn}</p>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* এমপ্লয়ি ট্যাব */}
          {tab === 'employees' && (
            <div className="space-y-4">
              <div className="max-w-md">
                <CustomInput
                  label="এমপ্লয়ি খুঁজুন"
                  placeholder="নাম, পদবি, ইমেইল বা শাখা"
                  value={searchQuery}
                  onValueChange={setSearchQuery}
                  clearable
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredEmployees.map((emp) => (
                  <article key={emp.id} className="bt-card-hover border border-line rounded-[14px] bg-ivory-surface p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-forest font-semibold">{emp.id} · {emp.statusBn}</div>
                        <h3 className="font-display text-lg font-bold text-ink">{emp.nameBn}</h3>
                        <p className="text-sm text-ink-muted">{emp.designationBn}</p>
                      </div>
                      <span className="text-xs px-2.5 py-1 rounded-[8px] bg-ivory border border-line text-ink">
                        {emp.branchBn}
                      </span>
                    </div>
                    <div className="text-xs text-ink-muted space-y-1">
                      <div>ইমেইল: {emp.email} · {emp.mobileMasked}</div>
                      <div>সময়সূচি: {emp.shiftBn}</div>
                      <div>বিশেষত্ব: {emp.specialtyBn}</div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-line text-xs tabular-nums">
                      <div>
                        <span className="text-ink-muted block">সাপ্তাহিক সক্ষমতা</span>
                        <span className="font-semibold text-ink">{toBnDigits(emp.weeklyCapacityPieces)} পিস</span>
                      </div>
                      <div>
                        <span className="text-ink-muted block">এই সপ্তাহে সম্পন্ন</span>
                        <span className="font-semibold text-forest">{toBnDigits(emp.completedThisWeek)} পিস</span>
                      </div>
                      <div>
                        <span className="text-ink-muted block">চলমান কাজ</span>
                        <span className="font-semibold text-ink">{toBnDigits(emp.pendingTasksCount)}টি</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* অর্ডার ও মাপ ট্যাব */}
          {tab === 'orders' && (
            <div className="space-y-4">
              {orders.map((ord) => (
                <article key={ord.id} className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-xl font-bold text-ink">
                        {ord.id} — {ord.customerNameBn}
                      </h3>
                      <p className="text-xs text-ink-muted">
                        অবস্থা: {orderStateLabelBn(ord.state)} · মোবাইল: {ord.customerMobileMasked} · মাপ: {toBnDigits(measurements.length)}টি রেকর্ড
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={(e) => handleOpenPrint('job-card', ord, null, e.currentTarget)}
                        className="inline-flex items-center gap-1.5 border border-forest text-forest hover:bg-forest-soft px-3 min-h-[40px] rounded-[8px] text-xs font-medium cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>কার্যপত্র প্রিন্ট</span>
                      </button>
                      {ord.payments[0] && (
                        <button
                          type="button"
                          onClick={(e) => handleOpenPrint('receipt', ord, ord.payments[ord.payments.length - 1], e.currentTarget)}
                          className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-hover text-white px-3 min-h-[40px] rounded-[8px] text-xs font-medium cursor-pointer"
                        >
                          <span>অর্থ রসিদ</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    {ord.pieces.map((pc) => (
                      <div key={pc.id} className="border border-line rounded-[10px] p-3 bg-ivory space-y-1">
                        <div className="font-semibold text-ink">{pc.pieceNo} · {pc.productNameBn}</div>
                        <div className="text-ink-muted">পরিধানকারী: {pc.wearerNameBn}</div>
                        <div className="text-forest font-medium">{pieceStatusLabelBn(pc.status)}</div>
                        <div className={pc.measurementVerified ? 'text-forest' : 'text-danger'}>
                          {pc.measurementVerified ? 'মাপ যাচাইকৃত' : 'মাপ যাচাই বাকি'}
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* রোল, হেফাজত ও সরবরাহকারী ট্যাব */}
          {tab === 'inventory' && (
            <div className="space-y-6">
              <div className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-3 overflow-x-auto">
                <h2 className="font-display text-lg font-bold text-ink">দোকানের কাপড়ের রোল ও ক্রয়দর</h2>
                <table className="w-full text-left text-sm min-w-[640px]">
                  <thead>
                    <tr className="border-b border-line text-ink-muted text-xs">
                      <th className="py-2 pr-3">রোল</th>
                      <th className="py-2 pr-3">কাপড়</th>
                      <th className="py-2 pr-3">মোট</th>
                      <th className="py-2 pr-3">সংরক্ষিত</th>
                      <th className="py-2 pr-3">প্রাপ্য</th>
                      <th className="py-2 pr-3 text-right">ক্রয়দর</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line tabular-nums">
                    {rolls.map((r) => {
                      const avail = computeAvailableRollYards(r);
                      return (
                        <tr key={r.id}>
                          <td className="py-2.5 pr-3 font-semibold">{r.code}</td>
                          <td className="py-2.5 pr-3">{r.fabricNameBn}</td>
                          <td className="py-2.5 pr-3">{formatNumberBn(Number(r.totalYards))}</td>
                          <td className="py-2.5 pr-3">{formatNumberBn(Number(r.reservedYards))}</td>
                          <td className={`py-2.5 pr-3 font-semibold ${avail <= 15 ? 'text-danger' : 'text-forest'}`}>
                            {formatNumberBn(avail)} {r.uom === 'yd' ? 'গজ' : 'মি.'}
                          </td>
                          <td className="py-2.5 pr-3 text-right"><MoneyText minor={r.purchaseRateMinor} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-3">
                  <h2 className="font-display text-lg font-bold text-ink">ক্রেতার হেফাজত কাপড় (custody)</h2>
                  {custody.map((cu) => (
                    <div key={cu.id} className="border border-line rounded-[10px] p-3 text-xs space-y-1">
                      <div className="font-semibold text-ink">{cu.tag} — {cu.customerNameBn}</div>
                      <div className="text-ink-muted">{cu.descriptionBn}</div>
                      <div className="tabular-nums text-forest">
                        জমা: {formatNumberBn(Number(cu.receivedYards))} · ব্যবহৃত: {formatNumberBn(Number(cu.usedYards))} · ফেরত: {formatNumberBn(Number(cu.returnedYards))} · অবশিষ্ট: {formatNumberBn(computeCustodyRemainingYards(cu))} গজ
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-3">
                  <h2 className="font-display text-lg font-bold text-ink">সরবরাহকারী হিসাব</h2>
                  {suppliers.map((sup) => (
                    <div key={sup.id} className="border border-line rounded-[10px] p-3 text-xs space-y-1">
                      <div className="font-semibold text-ink">{sup.nameBn}</div>
                      <div className="text-ink-muted">{sup.addressBn} · {sup.phone}</div>
                      <div className="tabular-nums">
                        মোট ক্রয়: <MoneyText minor={sup.totalPurchaseMinor} /> · পরিশোধিত: <MoneyText minor={sup.paidMinor} /> · বকেয়া: <span className="text-danger font-semibold"><MoneyText minor={sup.dueMinor} /></span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* রিপোর্ট ও সেটিংস ট্যাব */}
          {tab === 'settings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6">
              <div className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-ink">রিপোর্ট প্রিসেট (নমুনা)</h2>
                <div className="space-y-3">
                  {adminData.reportPresets.map((rpt) => (
                    <div key={rpt.id} className="border border-line rounded-[10px] p-3.5 space-y-1">
                      <div className="font-semibold text-sm text-ink">{rpt.titleBn}</div>
                      <p className="text-xs text-ink-muted">{rpt.descriptionBn}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-ink">দোকানের নীতি ও ডেমো সেটিংস</h2>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-3 border-b border-line pb-2">
                    <dt className="text-ink-muted">মাপের নীতি</dt>
                    <dd className="text-right text-ink text-xs max-w-[60%]">{adminData.shopSettings.measurementPolicyBn}</dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-line pb-2">
                    <dt className="text-ink-muted">কম মজুত সতর্কসীমা</dt>
                    <dd className="font-semibold tabular-nums">{toBnDigits(adminData.shopSettings.lowStockAlertThresholdYards)} গজ</dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-line pb-2">
                    <dt className="text-ink-muted">অনুমোদিত ডেমো অগ্রিম হার</dt>
                    <dd className="font-semibold tabular-nums">{toBnDigits(adminData.shopSettings.defaultAdvancePercent)}%</dd>
                  </div>
                </dl>
                <button
                  type="button"
                  onClick={async () => {
                    await resetDemo();
                    showToast('সব নমুনা তথ্য প্রাথমিক অবস্থায় ফিরে এসেছে');
                    void loadAll();
                  }}
                  className="inline-flex items-center gap-2 border border-line-strong bg-ivory hover:border-forest px-4 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>নমুনা তথ্য রিসেট করুন</span>
                </button>
              </div>

              <div className="lg:col-span-2">
                <DemoDataManagementPanel />
              </div>
            </div>
          )}
          {tab === 'commerce' && (
            <div className="rounded-[14px] border border-line bg-ivory p-4 sm:p-5">
              <AdminCommerceTab />
            </div>
          )}
        </>
      )}

      {printState && (
        <DeskPrintModal
          mode={printState.mode}
          order={printState.order}
          payment={printState.payment}
          dimensionLabels={dimensionLabels}
          returnFocusRef={printReturnRef}
          onClose={() => {
            setPrintState(null);
          }}
        />
      )}

      <ErpWorkspace />

      <DemoNotice />
    </div>
  );
}
