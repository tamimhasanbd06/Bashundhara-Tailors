'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Printer, Ruler, Trash2 } from 'lucide-react';
import type {
  CommerceOrder,
  CommerceOrderItem,
  CommerceOrderStatusEntry,
  CtMeasurementProfile,
} from '../../domain/commerce';
import type { DemoInvoice, DemoOrder } from '../../lib/demo-db';
import { formatMoneyLocale, t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { useDemoDb } from '../demo/DemoDbProvider';
import { CommerceOrderTimelineCard } from './CommerceOrderTimelineCard';

type EnrichedOrder = CommerceOrder & {
  items: CommerceOrderItem[];
  history: CommerceOrderStatusEntry[];
};

const DEMO_STATUS_LABELS: Record<DemoOrder['status'], { bn: string; en: string }> = {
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

export function CustomerCommercePanel() {
  const { locale, navigate, session, showToast } = useApp();
  const { snapshot } = useDemoDb();
  const [profiles, setProfiles] = useState<CtMeasurementProfile[]>([]);
  const [orders, setOrders] = useState<EnrichedOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [invoiceModal, setInvoiceModal] = useState<DemoInvoice | null>(null);

  const load = useCallback(async () => {
    if (session.role === 'guest') return;
    setLoading(true);
    try {
      const [pRes, oRes] = await Promise.all([
        fetch('/api/commerce/measurements', { cache: 'no-store' }),
        fetch('/api/commerce/orders', { cache: 'no-store' }),
      ]);
      if (pRes.ok) {
        const pd = (await pRes.json()) as { profiles: CtMeasurementProfile[] };
        setProfiles(pd.profiles ?? []);
      }
      if (oRes.ok) {
        const od = (await oRes.json()) as { orders: EnrichedOrder[] };
        setOrders(od.orders ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [session.role]);

  useEffect(() => {
    void load();
  }, [load]);

  const demoOnlyOrders = useMemo(() => {
    if (!snapshot) return [];
    const serverNos = new Set(orders.map((o) => o.order_no));
    return snapshot.orders.filter((d) => !serverNos.has(d.order_no));
  }, [snapshot, orders]);

  const handleDeleteProfile = async (id: string) => {
    const res = await fetch(`/api/commerce/measurements?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-Requested-With': 'bt-web' },
    });
    if (res.ok) {
      setProfiles((prev) => prev.filter((p) => p.id !== id));
      showToast(t(locale, 'মাপের প্রোফাইল মুছে ফেলা হয়েছে।', 'Measurement profile removed.'));
    }
  };

  if (session.role === 'guest') return null;

  return (
    <section className="space-y-6 pt-6 border-t border-line">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-ink">
            {t(
              locale,
              'রেডিমেড ও কাস্টম টেইলারিং অর্ডার',
              'Readymade & Custom Tailoring Activity',
            )}
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            {t(
              locale,
              'সংরক্ষিত মাপের প্রোফাইল ও ৭-ধাপ উৎপাদন অগ্রগতি এখানে দেখুন।',
              'Your private saved measurements and 7-stage order tracking.',
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('/readymade')}
            className="min-h-[42px] px-4 rounded-[10px] border border-forest text-forest text-xs font-semibold cursor-pointer"
          >
            {t(locale, 'রেডিমেড পোশাক', 'Shop Readymade')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/custom-tailoring')}
            className="min-h-[42px] px-4 rounded-[10px] bg-forest text-ivory text-xs font-semibold cursor-pointer"
          >
            {t(locale, 'নতুন কাস্টম অর্ডার', 'New Custom Order')}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-6 rounded-[14px] border border-line bg-ivory-surface text-sm text-ink-muted">
          {t(locale, 'লোড হচ্ছে…', 'Loading…')}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Saved Measurements */}
          <div className="rounded-[14px] border border-line bg-ivory-surface p-5 space-y-3">
            <h3 className="text-sm font-semibold text-ink inline-flex items-center gap-2">
              <Ruler className="w-4 h-4 text-forest" aria-hidden="true" />
              {t(locale, `সংরক্ষিত মাপের প্রোফাইল (${profiles.length})`, `Saved Measurement Profiles (${profiles.length})`)}
            </h3>
            {profiles.length === 0 ? (
              <p className="text-xs text-ink-muted">
                {t(
                  locale,
                  'কাস্টম টেইলারিং কনফিগারেটরে গিয়ে আপনার মাপ সংরক্ষণ করুন।',
                  'Save your measurements during step 5 of the Custom Tailoring configurator.',
                )}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {profiles.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-[12px] border border-line bg-ivory p-3.5 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink">{p.label}</p>
                        <p className="text-xs text-ink-muted uppercase">{p.garment_type_id.replace('CTG-', '')}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProfile(p.id)}
                        aria-label={t(locale, 'প্রোফাইল মুছুন', 'Delete profile')}
                        className="w-10 h-10 rounded-[8px] text-red-700 hover:bg-red-50 inline-flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-xs tabular-nums">
                      {Object.entries(p.values_in).map(([k, v]) => (
                        <span key={k} className="px-2 py-0.5 rounded bg-ivory-surface border border-line">
                          {k}: {v}"
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Commerce Orders */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-ink">
              {t(locale, `কমার্স অর্ডারসমূহ (${orders.length})`, `Commerce Orders (${orders.length})`)}
            </h3>
            {orders.length === 0 && demoOnlyOrders.length === 0 ? (
              <div className="rounded-[14px] border border-line bg-ivory-surface p-6 text-xs text-ink-muted">
                {t(locale, 'এখনো কোনো রেডিমেড বা কাস্টম অর্ডার নেই।', 'No Readymade or Custom Tailoring orders yet.')}
              </div>
            ) : (
              <>
                {orders.map((order) => {
                  const demoMatch = snapshot?.orders.find((d) => d.order_no === order.order_no);
                  const inv = demoMatch
                    ? snapshot?.invoices.find((i) => i.order_id === demoMatch.id) ?? null
                    : null;
                  return (
                    <div key={order.id} className="space-y-2">
                      <CommerceOrderTimelineCard
                        order={order}
                        items={order.items}
                        history={order.history}
                        locale={locale}
                      />
                      {inv && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setInvoiceModal(inv)}
                            className="inline-flex items-center gap-1.5 border border-gold-border bg-ivory-surface text-ink text-xs font-semibold px-3 min-h-[38px] rounded-[8px] cursor-pointer hover:border-forest"
                          >
                            <Printer className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                            <span>{t(locale, 'ডেমো চালান প্রিন্ট', 'Print Demo Invoice')}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {demoOnlyOrders.map((dOrd) => {
                  const inv = snapshot?.invoices.find((i) => i.order_id === dOrd.id) ?? null;
                  return (
                    <div
                      key={dOrd.id}
                      className="rounded-[14px] border border-gold-border/70 bg-ivory-surface p-4 sm:p-5 space-y-3 text-xs sm:text-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <strong className="font-mono text-forest">{dOrd.order_no}</strong>
                          <span className="ml-2 px-2 py-0.5 rounded bg-warn-soft text-warn text-[11px] font-semibold">
                            {t(locale, 'লোকাল ডেমো (২৪ ঘণ্টা)', 'Local Demo (24h)')}
                          </span>
                          <span className="ml-2 px-2 py-0.5 rounded bg-forest-soft text-forest text-[11px] font-semibold">
                            {locale === 'en'
                              ? DEMO_STATUS_LABELS[dOrd.status].en
                              : DEMO_STATUS_LABELS[dOrd.status].bn}
                          </span>
                          <p className="text-xs text-ink-muted mt-1">
                            {dOrd.order_type} · {dOrd.payment_method.toUpperCase()} ({dOrd.payment_status})
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          <strong className="block text-ink">
                            {formatMoneyLocale(dOrd.total_bdt, locale)}
                          </strong>
                          <span className="text-[11px] text-ink-muted">
                            {t(
                              locale,
                              `পরিশোধিত ${dOrd.paid_bdt} · বাকি ${dOrd.due_bdt}`,
                              `Paid ${dOrd.paid_bdt} · Due ${dOrd.due_bdt}`,
                            )}
                          </span>
                        </div>
                      </div>
                      {inv && (
                        <div className="flex justify-end pt-2 border-t border-line">
                          <button
                            type="button"
                            onClick={() => setInvoiceModal(inv)}
                            className="inline-flex items-center gap-1.5 border border-line bg-ivory text-ink text-xs font-semibold px-3 min-h-[38px] rounded-[8px] cursor-pointer hover:border-forest"
                          >
                            <Printer className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                            <span>{t(locale, 'চালান দেখুন', 'View Invoice')}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      )}

      {invoiceModal && (
        <div
          className="fixed inset-0 z-[70] bg-obsidian/60 p-4 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          onClick={() => setInvoiceModal(null)}
        >
          <div
            className="bg-ivory-surface border border-gold-border rounded-[16px] p-6 max-w-lg w-full space-y-4 invoice"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-warn-soft border border-gold-border rounded-[8px] p-2 text-center text-xs font-bold text-warn">
              {t(locale, invoiceModal.notice_bn, invoiceModal.notice_en)}
            </div>
            <div className="flex justify-between items-start gap-3">
              <div>
                <h3 className="font-serif text-xl font-bold text-ink">{invoiceModal.invoice_no}</h3>
                <p className="text-xs text-ink-muted">
                  {invoiceModal.customer_name} · {invoiceModal.customer_phone}
                </p>
              </div>
              <strong className="text-lg text-forest tabular-nums">
                {formatMoneyLocale(invoiceModal.total_bdt, locale)}
              </strong>
            </div>
            <div className="border-t border-b border-line py-3 space-y-1.5 text-xs">
              {invoiceModal.items_snapshot.map((it) => (
                <div key={it.id} className="flex justify-between gap-2">
                  <span>
                    {locale === 'en' ? it.title_en : it.title_bn} × {it.qty}
                  </span>
                  <span className="tabular-nums font-medium">
                    {formatMoneyLocale(it.line_total_bdt, locale)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-xs tabular-nums">
              <span>
                {t(locale, 'সিমুলেটেড পরিশোধ:', 'Simulated Paid:')}{' '}
                <strong>{formatMoneyLocale(invoiceModal.paid_bdt, locale)}</strong>
              </span>
              <span>
                {t(locale, 'বাকি:', 'Due:')}{' '}
                <strong>{formatMoneyLocale(invoiceModal.due_bdt, locale)}</strong>
              </span>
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
                onClick={() => setInvoiceModal(null)}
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
