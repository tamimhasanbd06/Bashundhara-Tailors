'use client';

import { useState } from 'react';
import { Bell, CheckCircle2, Scissors } from 'lucide-react';
import {
  DemoOrder,
  DemoOrderStatus,
  getNextAllowedStatuses,
  updateDemoProductionStage,
} from '../../lib/demo-db';
import { t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { useDemoDb } from './DemoDbProvider';

const STAGE_LABELS: Record<DemoOrderStatus, { bn: string; en: string }> = {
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

export function EmployeeDemoQueuePanel() {
  const { locale, session, showToast } = useApp();
  const { snapshot, refreshSnapshot } = useDemoDb();
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!snapshot) return null;
  const activeOrders = snapshot.orders.filter(
    (o) => o.assigned_employee_id && o.status !== 'cancelled',
  );
  const empNotifs = snapshot.notifications.filter((n) => n.audience === 'employee').slice(0, 5);

  const handleStageUpdate = async (order: DemoOrder, nextStatus: DemoOrderStatus) => {
    setBusyId(order.id);
    try {
      await updateDemoProductionStage({
        orderId: order.id,
        nextStatus,
        actorRole: 'employee',
        actorName: session.displayName || 'Employee',
      });
      await refreshSnapshot();
      showToast(t(locale, 'কাজের ধাপ হালনাগাদ হয়েছে।', 'Production stage updated.'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="border border-gold-border/70 rounded-[16px] bg-ivory-surface p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <p className="text-xs font-semibold text-forest">
            {t(locale, 'লাইভ এমপ্লয়ি কিউ (ডেমো ডাটাবেজ)', 'Live Employee Work Queue (Demo DB)')}
          </p>
          <h2 className="font-display text-xl font-bold text-ink inline-flex items-center gap-2">
            <Scissors className="w-5 h-5 text-forest" aria-hidden="true" />
            <span>{t(locale, 'নির্ধারিত অর্ডার ও উৎপাদন ধাপ', 'Assigned Orders & Production Stages')}</span>
          </h2>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-[8px] bg-forest-soft text-forest tabular-nums">
          {t(locale, `মোট কাজ: ${activeOrders.length}`, `Assigned: ${activeOrders.length}`)}
        </span>
      </div>

      {activeOrders.length === 0 ? (
        <p className="text-xs text-ink-muted bg-ivory border border-line rounded-[12px] p-4">
          {t(
            locale,
            'অ্যাডমিন প্যানেল থেকে কোনো ডেমো অর্ডার কর্মীকে নির্ধারণ করলে সেটি সাথে সাথে এখানে দেখা যাবে।',
            'When an admin assigns a demo order to an employee, it appears here instantly across tabs.',
          )}
        </p>
      ) : (
        <div className="space-y-3">
          {activeOrders.map((ord) => {
            const allowedNext = getNextAllowedStatuses(ord.order_type, ord.status).filter(
              (s) => s !== 'cancelled',
            );
            return (
              <div
                key={ord.id}
                className="border border-line rounded-[12px] bg-ivory p-4 space-y-2.5 text-xs sm:text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="font-mono text-forest">{ord.order_no}</strong>
                    <span className="ml-2 text-ink-muted">· {ord.assigned_employee_name}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded bg-forest-soft text-forest text-xs font-semibold">
                    {locale === 'en' ? STAGE_LABELS[ord.status].en : STAGE_LABELS[ord.status].bn}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {allowedNext.slice(0, 2).map((nextSt) => (
                    <button
                      key={nextSt}
                      type="button"
                      disabled={busyId === ord.id}
                      onClick={() => void handleStageUpdate(ord, nextSt)}
                      className="inline-flex items-center gap-1 bg-forest hover:bg-forest-deep text-ivory text-xs font-semibold px-3 min-h-[38px] rounded-[8px] cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {t(locale, 'ধাপ:', 'Move to')} {locale === 'en' ? STAGE_LABELS[nextSt].en : STAGE_LABELS[nextSt].bn}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {empNotifs.length > 0 && (
        <div className="border-t border-line pt-3 space-y-1.5 text-xs">
          <p className="font-semibold text-ink inline-flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-gold-dark" aria-hidden="true" />
            {t(locale, 'সাম্প্রতিক নোটিফিকেশন', 'Recent Notifications')}
          </p>
          {empNotifs.map((n) => (
            <div key={n.id} className="text-ink-muted">
              • {locale === 'en' ? n.body_en : n.body_bn}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
