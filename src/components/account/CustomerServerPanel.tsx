'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, Package, RotateCw } from 'lucide-react';
import { formatMoneyLocale, t } from '../../services/i18n';
import { buildAuthHeaders } from '../../services/serverSession';
import { useApp } from '../../state/AppContext';

interface CustomerPortalPayload {
  customer_id: string;
  orders: Array<{
    id: string;
    order_no: string;
    garment_name_bn: string;
    qty: number;
    total_bdt: number;
    advance_bdt: number;
    due_bdt: number;
    status: string;
    delivery_date: string;
  }>;
  jobs: Array<{ id: string; order_no: string; stage: string; updated_at: string; note_bn: string }>;
  invoices: Array<{ id: string; order_no: string; total_bdt: number; paid_bdt: number; due_bdt: number; payment_status: string }>;
  payments: Array<{ id: string; invoice_id?: string; method: string; amount_bdt: number; date: string; ref: string; is_simulation: boolean }>;
  due_total_bdt: number;
  payment_simulation_note: string;
}

export function CustomerServerPanel() {
  const { locale, session } = useApp();
  const [data, setData] = useState<CustomerPortalPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const localeRef = useRef(locale);
  localeRef.current = locale;

  const loadPortal = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/customer/portal', {
        headers: buildAuthHeaders(),
        credentials: 'include',
      });
      if (res.status === 401) {
        setData(null);
        return;
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error || t(localeRef.current, 'সার্ভার থেকে তথ্য লোড হয়নি।', 'Could not load server portal data.'));
        return;
      }
      setData((await res.json()) as CustomerPortalPayload);
    } catch {
      setError(t(localeRef.current, 'নেটওয়ার্ক ত্রুটি। আবার চেষ্টা করুন।', 'Network error. Please retry.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session.role === 'customer') {
      void loadPortal();
    }
  }, [session.role, loadPortal]);

  if (session.role !== 'customer' || !data) {
    return error ? (
      <div className="border border-danger/40 bg-danger-soft text-danger rounded-[12px] p-4 text-sm">
        {error}
      </div>
    ) : null;
  }

  return (
    <section className="border border-line bg-ivory-surface rounded-[14px] p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <h2 className="font-display text-lg font-bold text-ink">
            {t(locale, 'সার্ভার-সংরক্ষিত অর্ডার, অগ্রগতি, রসিদ ও বকেয়া', 'Server-Synced Orders, Progress, Receipts & Dues')}
          </h2>
          <p className="text-xs text-ink-muted">{data.payment_simulation_note}</p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadPortal()}
          className="inline-flex items-center gap-1.5 border border-line hover:border-forest px-3 min-h-[38px] rounded-[8px] text-xs font-medium cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t(locale, 'রিফ্রেশ', 'Refresh')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="border border-line rounded-[10px] p-3.5 bg-ivory/40">
          <p className="text-xs text-ink-muted">{t(locale, 'আমার অর্ডার', 'My Orders')}</p>
          <p className="text-xl font-bold text-ink tabular-nums">{data.orders.length}</p>
        </div>
        <div className="border border-line rounded-[10px] p-3.5 bg-ivory/40">
          <p className="text-xs text-ink-muted">{t(locale, 'মোট রসিদ/ইনভয়েস', 'Invoices')}</p>
          <p className="text-xl font-bold text-ink tabular-nums">{data.invoices.length}</p>
        </div>
        <div className="border border-line rounded-[10px] p-3.5 bg-ivory/40">
          <p className="text-xs text-ink-muted">{t(locale, 'মোট বকেয়া', 'Outstanding Due')}</p>
          <p className="text-xl font-bold text-danger tabular-nums">{formatMoneyLocale(data.due_total_bdt, locale)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ink flex items-center gap-1.5">
            <Package className="w-4 h-4 text-forest" aria-hidden="true" />
            <span>{t(locale, 'অর্ডার ও প্রোডাকশন অগ্রগতি', 'Orders & Production')}</span>
          </h3>
          {data.orders.map((o) => {
            const job = data.jobs.find((j) => j.order_no === o.order_no);
            return (
              <div key={o.id} className="border border-line rounded-[10px] p-3 text-xs space-y-1">
                <div className="flex justify-between gap-2">
                  <span className="font-mono font-semibold">{o.order_no} · {o.garment_name_bn}</span>
                  <span className="font-medium text-forest">{job?.stage ?? o.status}</span>
                </div>
                <p className="text-ink-muted tabular-nums">
                  {t(locale, 'মোট:', 'Total:')} {formatMoneyLocale(o.total_bdt, locale)} · {t(locale, 'পরিশোধিত:', 'Paid:')} {formatMoneyLocale(o.advance_bdt, locale)} · {t(locale, 'বকেয়া:', 'Due:')} {formatMoneyLocale(o.due_bdt, locale)}
                </p>
              </div>
            );
          })}
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ink flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-forest" aria-hidden="true" />
            <span>{t(locale, 'পেমেন্ট রসিদ (সিমুলেশন)', 'Payment Receipts (Simulation)')}</span>
          </h3>
          {data.payments.map((p) => (
            <div key={p.id} className="border border-line rounded-[10px] p-3 text-xs flex justify-between gap-2">
              <div>
                <p className="font-mono font-semibold">{p.ref} · {p.method}</p>
                <p className="text-ink-muted">{p.date}</p>
              </div>
              <span className="font-semibold text-forest tabular-nums">{formatMoneyLocale(p.amount_bdt, locale)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
