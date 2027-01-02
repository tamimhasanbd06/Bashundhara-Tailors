'use client';

import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Plus,
  Printer,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  addDemoCustomProduct,
  approveDemoMeasurementQuotation,
  assignDemoEmployee,
  cancelDemoOrder,
  DemoInvoice,
  DemoOrder,
  DemoOrderStatus,
  getNextAllowedStatuses,
  updateDemoProductionStage,
} from '../../lib/demo-db';
import { formatMoneyLocale, t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { CustomSelect } from '../forms';
import dynamic from 'next/dynamic';
import { useDemoDb } from './DemoDbProvider';

const DashboardAnalyticsCharts = dynamic(
  () => import('./DashboardAnalyticsCharts').then((m) => m.DashboardAnalyticsCharts),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[380px] rounded-[16px] border border-line bg-ivory-surface/70 animate-pulse" />
    ),
  },
);

const STATUS_LABELS: Record<DemoOrderStatus, { bn: string; en: string }> = {
  measurement_pending: { bn: 'মাপ অপেক্ষমাণ', en: 'Measurement Pending' },
  pending_payment: { bn: 'পেমেন্ট অপেক্ষমাণ', en: 'Pending Payment' },
  confirmed: { bn: 'নিশ্চিত', en: 'Confirmed' },
  cutting: { bn: 'কাটিং', en: 'Cutting' },
  stitching: { bn: 'সেলাই', en: 'Stitching' },
  quality_check: { bn: 'মান যাচাই', en: 'Quality Check' },
  ready: { bn: 'প্রস্তুত', en: 'Ready' },
  shipped: { bn: 'পাঠানো হয়েছে', en: 'Shipped' },
  delivered: { bn: 'ডেলিভার্ড', en: 'Delivered' },
  cancelled: { bn: 'বাতিল', en: 'Cancelled' },
};

export function DemoLiveOverviewPanel() {
  const { locale, session, showToast } = useApp();
  const { snapshot, refreshSnapshot } = useDemoDb();
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [selectedInvoice, setSelectedInvoice] = useState<DemoInvoice | null>(null);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProdNameBn, setNewProdNameBn] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('3200');
  const [newProdStock, setNewProdStock] = useState('12');
  const [newProdCat, setNewProdCat] = useState('panjabi');
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!snapshot) return null;
  const s = snapshot.summary;
  const actorName = session.displayName || 'Admin';

  const handleAssign = async (orderId: string, employeeId: string) => {
    if (!employeeId) return;
    setBusyId(orderId);
    try {
      await assignDemoEmployee({ orderId, employeeId, assignedBy: actorName });
      await refreshSnapshot();
      showToast(t(locale, 'কর্মী সফলভাবে নির্ধারিত হয়েছেন।', 'Employee assigned to order.'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Assignment failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvance = async (order: DemoOrder, nextStatus: DemoOrderStatus) => {
    setBusyId(order.id);
    try {
      await updateDemoProductionStage({
        orderId: order.id,
        nextStatus,
        actorRole: 'admin',
        actorName,
      });
      await refreshSnapshot();
      showToast(t(locale, 'অর্ডারের ধাপ হালনাগাদ হয়েছে।', 'Order status updated.'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await cancelDemoOrder({ orderId, actorRole: 'admin', actorName });
      await refreshSnapshot();
      showToast(t(locale, 'অর্ডার বাতিল ও অব্যবহৃত স্টক ফেরত দেওয়া হয়েছে।', 'Order cancelled and eligible stock reversed.'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cancel failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveQuote = async (quotationId: string, price: number) => {
    setBusyId(quotationId);
    try {
      await approveDemoMeasurementQuotation({
        quotationId,
        approvedPriceBdt: price,
        reviewedBy: actorName,
      });
      await refreshSnapshot();
      showToast(t(locale, 'মাপ কোটেশন অনুমোদিত হয়েছে।', 'Measurement quotation approved.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!newProdNameBn.trim()) return;
    await addDemoCustomProduct({
      nameBn: newProdNameBn.trim(),
      nameEn: newProdNameBn.trim(),
      categorySlug: newProdCat,
      basePriceBdt: Number(newProdPrice) || 2500,
      stockQty: Number(newProdStock) || 10,
    });
    setNewProdNameBn('');
    setShowAddProduct(false);
    await refreshSnapshot();
    showToast(t(locale, 'নতুন অস্থায়ী ডেমো পণ্য যুক্ত হয়েছে।', 'Temporary demo product added.'));
  };

  const maxStatusCount = Math.max(1, ...Object.values(s.status_distribution));
  const pendingQuotes = snapshot.quotations.filter((q) => q.status === 'pending');

  return (
    <section className="space-y-6 border border-gold-border/70 rounded-[16px] bg-ivory-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="text-xs font-semibold text-forest">
            {t(locale, 'লাইভ লোকাল ডেমো ডাটাবেজ সংযুক্ত', 'Connected to Live Browser Demo DB')}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
            {t(locale, 'রিয়েল-টাইম অর্ডার, হিসাব ও স্টক সারাংশ', 'Real-Time Orders, Accounting & Stock')}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setShowAddProduct((v) => !v)}
          className="inline-flex items-center gap-1.5 bg-forest text-ivory text-xs font-semibold px-4 min-h-[42px] rounded-[10px] cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t(locale, 'অস্থায়ী পণ্য যোগ', 'Add Demo Product')}</span>
        </button>
      </div>

      {/* Add temporary demo product form */}
      {showAddProduct && (
        <form
          onSubmit={(e) => void handleCreateProduct(e)}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-ivory border border-gold-border rounded-[12px] p-4"
        >
          <input
            type="text"
            required
            placeholder={t(locale, 'পণ্যের নাম', 'Product name')}
            value={newProdNameBn}
            onChange={(e) => setNewProdNameBn(e.target.value)}
            className="border border-line rounded-[10px] bg-white px-3 min-h-[42px] text-sm"
          />
          <CustomSelect
            label={t(locale, 'ক্যাটাগরি', 'Category')}
            value={newProdCat}
            onChange={setNewProdCat}
            options={[
              { value: 'panjabi', labelBn: t(locale, 'পাঞ্জাবি', 'Panjabi') },
              { value: 'jubba', labelBn: t(locale, 'জুব্বা', 'Jubba') },
              { value: 'koti', labelBn: t(locale, 'কোটি', 'Koti') },
              { value: 'pajama', labelBn: t(locale, 'পায়জামা', 'Pajama') },
            ]}
          />
          <input
            type="number"
            min={100}
            value={newProdPrice}
            onChange={(e) => setNewProdPrice(e.target.value)}
            placeholder={t(locale, 'মূল্য (৳)', 'Price (BDT)')}
            className="border border-line rounded-[10px] bg-white px-3 min-h-[42px] text-sm tabular-nums"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              value={newProdStock}
              onChange={(e) => setNewProdStock(e.target.value)}
              placeholder={t(locale, 'স্টক', 'Stock')}
              className="w-20 border border-line rounded-[10px] bg-white px-3 min-h-[42px] text-sm tabular-nums"
            />
            <button
              type="submit"
              className="flex-1 bg-forest text-ivory text-xs font-semibold rounded-[10px] min-h-[42px] cursor-pointer"
            >
              {t(locale, 'সংরক্ষণ', 'Save')}
            </button>
          </div>
        </form>
      )}

      {/* Reconciled KPI cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          [t(locale, 'মোট অর্ডার', 'Total Orders'), s.total_orders],
          [t(locale, 'মোট বিক্রি (অবাতিল)', 'Gross Sales'), formatMoneyLocale(s.gross_sales_bdt, locale)],
          [t(locale, 'সিমুলেটেড আদায়', 'Simulated Paid'), formatMoneyLocale(s.simulated_collected_bdt, locale)],
          [t(locale, 'বাকি টাকা', 'Outstanding'), formatMoneyLocale(s.outstanding_balance_bdt, locale)],
          [t(locale, 'মাপ অপেক্ষমাণ', 'Pending Meas.'), s.pending_measurements],
          [t(locale, 'লো / শূন্য স্টক', 'Low / Out Stock'), `${s.low_stock_variants} / ${s.out_of_stock_variants}`],
        ].map(([label, val]) => (
          <div key={String(label)} className="border border-line rounded-[12px] bg-ivory p-3.5">
            <span className="text-[11px] text-ink-muted block">{label}</span>
            <strong className="text-lg font-bold text-ink tabular-nums block mt-1">{val}</strong>
          </div>
        ))}
      </div>

      {/* Phase 15 — Live SVG Analytics Charts */}
      <DashboardAnalyticsCharts snapshot={snapshot} locale={locale} />

      {/* Status distribution bar chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="border border-line rounded-[12px] bg-ivory p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-ink">
            {t(locale, 'অর্ডার অবস্থা বিতরণ', 'Order Status Distribution')}
          </h3>
          <div className="space-y-2.5">
            {(Object.keys(s.status_distribution) as DemoOrderStatus[]).map((st) => {
              const count = s.status_distribution[st];
              const pct = Math.round((count / maxStatusCount) * 100);
              return (
                <div key={st} className="flex items-center gap-3 text-xs">
                  <span className="w-32 shrink-0 text-ink-muted truncate">
                    {locale === 'en' ? STATUS_LABELS[st].en : STATUS_LABELS[st].bn}
                  </span>
                  <div className="flex-1 h-2.5 bg-sand/70 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${st === 'cancelled' ? 'bg-danger' : 'bg-forest'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 shrink-0 text-right font-semibold text-ink tabular-nums">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border border-line rounded-[12px] bg-ivory p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-ink">
            {t(locale, 'কর্মী কাজের চাপ ও কাপড় ব্যবহার', 'Employee Workload & Fabric Use')}
          </h3>
          <div className="space-y-2 text-xs">
            {s.employee_workload.map((w) => (
              <div
                key={w.employee_id}
                className="flex items-center justify-between border border-line bg-ivory-surface rounded-[8px] px-3 py-2"
              >
                <span className="font-medium text-ink">{w.employee_name}</span>
                <span className="text-ink-muted tabular-nums">
                  {t(
                    locale,
                    `নির্ধারিত ${w.assigned_count} · চলমান ${w.in_progress_count} · সম্পন্ন ${w.completed_count}`,
                    `Assigned ${w.assigned_count} · Active ${w.in_progress_count} · Done ${w.completed_count}`,
                  )}
                </span>
              </div>
            ))}
            <p className="text-xs text-ink-muted pt-1">
              {t(
                locale,
                `মোট ব্যবহৃত কাপড়: ${s.fabric_consumed_yards} গজ · মজুত: ${s.available_fabric_yards} গজ`,
                `Fabric consumed: ${s.fabric_consumed_yards} yd · Available: ${s.available_fabric_yards} yd`,
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Pending measurement quotations */}
      {pendingQuotes.length > 0 && (
        <div className="border border-gold-border rounded-[12px] bg-warn-soft/60 p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-ink">
            {t(locale, 'অপেক্ষমাণ মাপ কোটেশন', 'Pending Measurement Quotations')} ({pendingQuotes.length})
          </h3>
          {pendingQuotes.map((q) => (
            <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 bg-ivory rounded-[8px] p-3 text-xs border border-line">
              <div>
                <strong className="text-ink">{q.order_no}</strong> · {q.customer_name} · {q.garment_type_label}
              </div>
              <button
                type="button"
                disabled={busyId === q.id}
                onClick={() => void handleApproveQuote(q.id, q.estimated_price_bdt)}
                className="inline-flex items-center gap-1 bg-forest text-ivory px-3 min-h-[34px] rounded-[8px] font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {t(locale, 'অনুমোদন করুন', 'Approve')} ({formatMoneyLocale(q.estimated_price_bdt, locale)})
                </span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Live Demo Orders table */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-ink inline-flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-forest" aria-hidden="true" />
          <span>{t(locale, `ডেমো অর্ডার তালিকা (${snapshot.orders.length})`, `Demo Orders (${snapshot.orders.length})`)}</span>
        </h3>
        {snapshot.orders.length === 0 ? (
          <p className="text-xs text-ink-muted border border-line rounded-[12px] bg-ivory p-5">
            {t(
              locale,
              'এখনো কোনো লাইভ ডেমো অর্ডার নেই। চেকআউট থেকে একটি অর্ডার সম্পন্ন করলে সেটি সাথে সাথে এখানে ও এমপ্লয়ি প্যানেলে দেখা যাবে।',
              'No live demo orders yet. Complete an order in checkout to see it reflected here immediately across tabs.',
            )}
          </p>
        ) : (
          <div className="space-y-3">
            {snapshot.orders.slice(0, 12).map((ord) => {
              const allowedNext = getNextAllowedStatuses(ord.order_type, ord.status).filter(
                (st) => st !== 'cancelled',
              );
              const inv = snapshot.invoices.find((i) => i.order_id === ord.id) ?? null;
              return (
                <div
                  key={ord.id}
                  className="border border-line rounded-[12px] bg-ivory p-4 space-y-3 text-xs sm:text-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <strong className="font-mono text-forest">{ord.order_no}</strong>
                      <span className="ml-2 px-2 py-0.5 rounded bg-forest-soft text-forest text-[11px] font-semibold">
                        {ord.order_type === 'CUSTOM'
                          ? t(locale, 'কাস্টম', 'Custom')
                          : ord.order_type === 'READYMADE'
                            ? t(locale, 'রেডিমেড', 'Readymade')
                            : t(locale, 'মিশ্র', 'Mixed')}
                      </span>
                      <span className="ml-2 px-2 py-0.5 rounded bg-sand text-ink text-[11px] font-semibold">
                        {locale === 'en' ? STATUS_LABELS[ord.status].en : STATUS_LABELS[ord.status].bn}
                      </span>
                      <p className="text-xs text-ink-muted mt-1">
                        {ord.customer_name} · {ord.customer_phone} ·{' '}
                        {({
                          bkash: t(locale, 'বিকাশ', 'bKash'),
                          nagad: t(locale, 'নগদ', 'Nagad'),
                          rocket: t(locale, 'রকেট', 'Rocket'),
                          upay: t(locale, 'উপায়', 'Upay'),
                          cod: t(locale, 'ক্যাশ অন ডেলিভারি', 'Cash on Delivery'),
                          cash: t(locale, 'নগদ', 'Cash'),
                        } as Record<string, string>)[ord.payment_method.toLowerCase()] ?? ord.payment_method.toUpperCase()}{' '}
                        (
                        {({
                          SIMULATED_SUCCESS: t(locale, 'সিমুলেটেড পরিশোধিত', 'Simulated Paid'),
                          PAID: t(locale, 'পরিশোধিত', 'Paid'),
                          PENDING: t(locale, 'অপেক্ষমাণ', 'Pending'),
                          UNPAID: t(locale, 'অপরিশোধিত', 'Unpaid'),
                          FAILED: t(locale, 'ব্যর্থ', 'Failed'),
                          REFUNDED: t(locale, 'ফেরত', 'Refunded'),
                        } as Record<string, string>)[ord.payment_status.toUpperCase()] ?? ord.payment_status}
                        )
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <strong className="block text-ink">{formatMoneyLocale(ord.total_bdt, locale)}</strong>
                      <span className="text-[11px] text-ink-muted">
                        {t(
                          locale,
                          `পরিশোধিত ${formatMoneyLocale(ord.paid_bdt, locale)} · বাকি ${formatMoneyLocale(ord.due_bdt, locale)}`,
                          `Paid ${formatMoneyLocale(ord.paid_bdt, locale)} · Due ${formatMoneyLocale(ord.due_bdt, locale)}`,
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line">
                    <div className="min-w-[180px]">
                      <CustomSelect
                        label={t(locale, 'দায়িত্বশীল কর্মী', 'Assigned Employee')}
                        value={ord.assigned_employee_id ?? (selectedOrderId === ord.id ? '' : '')}
                        onChange={(empId) => {
                          setSelectedOrderId(ord.id);
                          void handleAssign(ord.id, empId);
                        }}
                        placeholderBn={t(locale, 'কর্মী নির্বাচন করুন', 'Assign employee')}
                        options={snapshot.employees.map((e) => ({
                          value: e.id,
                          labelBn: e.name_bn,
                        }))}
                      />
                    </div>
                    {allowedNext.slice(0, 2).map((nextSt) => (
                      <button
                        key={nextSt}
                        type="button"
                        disabled={busyId === ord.id}
                        onClick={() => void handleAdvance(ord, nextSt)}
                        className="inline-flex items-center gap-1 border border-forest text-forest hover:bg-forest hover:text-ivory text-xs font-semibold px-3 min-h-[38px] rounded-[8px] cursor-pointer transition-colors"
                      >
                        <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>→ {locale === 'en' ? STATUS_LABELS[nextSt].en : STATUS_LABELS[nextSt].bn}</span>
                      </button>
                    ))}
                    {inv && (
                      <button
                        type="button"
                        onClick={() => setSelectedInvoice(inv)}
                        className="inline-flex items-center gap-1 border border-line bg-ivory-surface text-ink text-xs font-semibold px-3 min-h-[38px] rounded-[8px] cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t(locale, 'চালান', 'Invoice')}</span>
                      </button>
                    )}
                    {ord.status !== 'cancelled' && ord.status !== 'delivered' && (
                      <button
                        type="button"
                        disabled={busyId === ord.id}
                        onClick={() => void handleCancel(ord.id)}
                        className="inline-flex items-center gap-1 border border-danger/40 text-danger hover:bg-danger hover:text-white text-xs font-semibold px-3 min-h-[38px] rounded-[8px] cursor-pointer ml-auto"
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t(locale, 'বাতিল', 'Cancel')}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Printable Demo Invoice Modal */}
      {selectedInvoice && (
        <div
          className="fixed inset-0 z-[70] bg-obsidian/60 p-4 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedInvoice(null)}
        >
          <div
            className="bg-ivory-surface border border-gold-border rounded-[16px] p-6 max-w-lg w-full space-y-4 invoice"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-warn-soft border border-gold-border rounded-[8px] p-2 text-center text-xs font-bold text-warn">
              {t(locale, selectedInvoice.notice_bn, selectedInvoice.notice_en)}
            </div>
            <div className="flex justify-between items-start gap-3">
              <div>
                <h3 className="font-serif text-xl font-bold text-ink">{selectedInvoice.invoice_no}</h3>
                <p className="text-xs text-ink-muted">{selectedInvoice.customer_name} · {selectedInvoice.customer_phone}</p>
              </div>
              <strong className="text-lg text-forest tabular-nums">{formatMoneyLocale(selectedInvoice.total_bdt, locale)}</strong>
            </div>
            <div className="border-t border-b border-line py-3 space-y-1.5 text-xs">
              {selectedInvoice.items_snapshot.map((it) => (
                <div key={it.id} className="flex justify-between gap-2">
                  <span>{locale === 'en' ? it.title_en : it.title_bn} × {it.qty}</span>
                  <span className="tabular-nums font-medium">{formatMoneyLocale(it.line_total_bdt, locale)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-xs tabular-nums">
              <span>{t(locale, 'সিমুলেটেড পরিশোধ:', 'Simulated Paid:')} <strong>{formatMoneyLocale(selectedInvoice.paid_bdt, locale)}</strong></span>
              <span>{t(locale, 'বাকি:', 'Due:')} <strong>{formatMoneyLocale(selectedInvoice.due_bdt, locale)}</strong></span>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="bg-forest text-ivory text-xs font-semibold px-4 min-h-[40px] rounded-[8px] cursor-pointer"
              >
                {t(locale, 'প্রিন্ট', 'Print')}
              </button>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="border border-line text-ink text-xs font-semibold px-4 min-h-[40px] rounded-[8px] cursor-pointer"
              >
                {t(locale, 'বন্ধ করুন', 'Close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
