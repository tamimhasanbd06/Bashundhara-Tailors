'use client';

import { useCallback, useEffect, useState } from 'react';
import { Ruler, Trash2 } from 'lucide-react';
import type {
  CommerceOrder,
  CommerceOrderItem,
  CommerceOrderStatusEntry,
  CtMeasurementProfile,
} from '../../domain/commerce';
import { t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { CommerceOrderTimelineCard } from './CommerceOrderTimelineCard';

type EnrichedOrder = CommerceOrder & {
  items: CommerceOrderItem[];
  history: CommerceOrderStatusEntry[];
};

export function CustomerCommercePanel() {
  const { locale, navigate, session, showToast } = useApp();
  const [profiles, setProfiles] = useState<CtMeasurementProfile[]>([]);
  const [orders, setOrders] = useState<EnrichedOrder[]>([]);
  const [loading, setLoading] = useState(true);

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
                        <p className="text-[11px] text-ink-muted uppercase">{p.garment_type_id.replace('CTG-', '')}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProfile(p.id)}
                        aria-label={t(locale, 'প্রোফাইল মুছুন', 'Delete profile')}
                        className="w-8 h-8 rounded-[6px] text-red-700 hover:bg-red-50 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[11px] tabular-nums">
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
            {orders.length === 0 ? (
              <div className="rounded-[14px] border border-line bg-ivory-surface p-6 text-xs text-ink-muted">
                {t(locale, 'এখনো কোনো রেডিমেড বা কাস্টম অর্ডার নেই।', 'No Readymade or Custom Tailoring orders yet.')}
              </div>
            ) : (
              orders.map((order) => (
                <CommerceOrderTimelineCard
                  key={order.id}
                  order={order}
                  items={order.items}
                  history={order.history}
                  locale={locale}
                />
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
