'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  CommerceOrder,
  CommerceOrderItem,
  CommerceOrderStatusEntry,
  CtConsumptionRule,
  CtFabric,
  CtFabricCountry,
  CtFabricGarmentCompat,
  CtGarmentType,
  CtTailoringCharge,
  ORDER_STAGE_LABELS,
  ORDER_STAGE_ORDER,
  OrderProductionStage,
  RmProduct,
  RmVariant,
} from '../../domain/commerce';
import { CustomSelect } from '../forms';
import { formatMoneyLocale, t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';

interface AdminCommerceData {
  readymade: {
    products: RmProduct[];
    variants: RmVariant[];
  };
  custom_tailoring: {
    countries: CtFabricCountry[];
    fabrics: CtFabric[];
    garments: CtGarmentType[];
    compat: CtFabricGarmentCompat[];
    rules: CtConsumptionRule[];
    charges: CtTailoringCharge[];
  };
  orders: Array<
    CommerceOrder & {
      items: CommerceOrderItem[];
      history: CommerceOrderStatusEntry[];
    }
  >;
}

type SubTab = 'orders' | 'readymade' | 'fabrics' | 'rules';

export function AdminCommerceTab() {
  const { locale, showToast } = useApp();
  const [subTab, setSubTab] = useState<SubTab>('orders');
  const [data, setData] = useState<AdminCommerceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/commerce/admin', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as AdminCommerceData;
      setData(json);
    } catch {
      setError(
        t(
          locale,
          'কমার্স ডাটা লোড হয়নি। অনুগ্রহ করে অ্যাডমিন সেশন দিয়ে প্রবেশ করুন।',
          'Unable to load commerce data. Ensure you are signed in as Admin.',
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    void load();
  }, [load]);

  const patchEntity = async (entity: string, id: string, payload: Record<string, unknown>) => {
    setBusyId(id);
    try {
      const res = await fetch('/api/commerce/admin', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
        },
        body: JSON.stringify({ entity, id, payload }),
      });
      if (!res.ok) throw new Error('patch failed');
      await load();
      showToast(t(locale, 'আপডেট সংরক্ষিত হয়েছে।', 'Updated successfully.'));
    } catch {
      showToast(t(locale, 'আপডেট ব্যর্থ হয়েছে।', 'Update failed.'));
    } finally {
      setBusyId(null);
    }
  };

  const toggleCompat = async (fabricId: string, garmentTypeId: string) => {
    setBusyId(`${fabricId}-${garmentTypeId}`);
    try {
      const res = await fetch('/api/commerce/admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
        },
        body: JSON.stringify({ action: 'toggle_compat', fabric_id: fabricId, garment_type_id: garmentTypeId }),
      });
      if (!res.ok) throw new Error('toggle failed');
      await load();
      showToast(t(locale, 'সামঞ্জস্যতা আপডেট হয়েছে।', 'Compatibility updated.'));
    } catch {
      showToast(t(locale, 'আপডেট ব্যর্থ হয়েছে।', 'Toggle failed.'));
    } finally {
      setBusyId(null);
    }
  };

  const updateOrderStage = async (orderId: string, stage: OrderProductionStage) => {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/commerce/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
        },
        body: JSON.stringify({ stage }),
      });
      if (!res.ok) throw new Error('stage update failed');
      await load();
      showToast(t(locale, 'অর্ডার পর্যায় আপডেট হয়েছে।', 'Order stage updated.'));
    } catch {
      showToast(t(locale, 'পর্যায় আপডেট ব্যর্থ হয়েছে।', 'Stage update failed.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['orders', t(locale, 'কমার্স অর্ডার', 'Commerce Orders')],
              ['readymade', t(locale, 'রেডিমেড ভ্যারিয়েন্ট ও স্টক', 'Readymade Variants')],
              ['fabrics', t(locale, 'কাপড় ও সামঞ্জস্যতা', 'Fabrics & Compatibility')],
              ['rules', t(locale, 'খরচ ও মজুরির নিয়ম', 'Rules & Charges')],
            ] as Array<[SubTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`min-h-[42px] px-4 rounded-[10px] text-xs font-semibold border cursor-pointer ${
                subTab === id
                  ? 'bg-forest text-ivory border-forest'
                  : 'bg-ivory-surface text-ink border-line hover:border-forest'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void load()}
          className="min-h-[42px] px-3.5 rounded-[10px] border border-line bg-ivory-surface text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          {t(locale, 'রিফ্রেশ', 'Refresh')}
        </button>
      </div>

      {loading ? (
        <div className="p-8 rounded-[14px] border border-line bg-ivory-surface text-sm text-ink-muted">
          {t(locale, 'লোড হচ্ছে…', 'Loading…')}
        </div>
      ) : error || !data ? (
        <div className="p-6 rounded-[14px] border border-red-200 bg-red-50 text-sm text-red-900">
          {error}
        </div>
      ) : subTab === 'orders' ? (
        <div className="space-y-4">
          {data.orders.length === 0 ? (
            <div className="p-8 rounded-[14px] border border-line bg-ivory-surface text-sm text-ink-muted text-center">
              {t(locale, 'এখনো কোনো রেডিমেড বা কাস্টম টেইলারিং অর্ডার নেই।', 'No commerce orders placed yet.')}
            </div>
          ) : (
            data.orders.map((order) => (
              <div
                key={order.id}
                className="rounded-[14px] border border-line bg-ivory-surface p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 text-sm">
                  <p className="font-mono font-bold text-forest">
                    {order.order_no}{' '}
                    <span className="font-sans font-normal text-ink-muted">
                      — {order.customer_name} ({order.customer_phone})
                    </span>
                  </p>
                  <p className="text-xs text-ink-muted">
                    {order.items.map((i) => `${i.item_type} ×${i.qty}`).join(' · ')} ·{' '}
                    <strong className="text-ink tabular-nums">
                      {formatMoneyLocale(order.total_bdt, locale)}
                    </strong>
                  </p>
                </div>
                <div className="w-full md:w-56">
                  <CustomSelect
                    label={t(locale, 'অর্ডার পর্যায়', 'Stage')}
                    value={order.stage}
                    disabled={busyId === order.id}
                    onChange={(val) => void updateOrderStage(order.id, val as OrderProductionStage)}
                    options={ORDER_STAGE_ORDER.map((s) => ({
                      value: s,
                      labelBn: locale === 'en' ? ORDER_STAGE_LABELS[s].en : ORDER_STAGE_LABELS[s].bn,
                    }))}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      ) : subTab === 'readymade' ? (
        <div className="overflow-x-auto rounded-[14px] border border-line bg-ivory-surface">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-ivory text-ink-muted">
                <th className="p-3">SKU</th>
                <th className="p-3">{t(locale, 'পোশাক', 'Product')}</th>
                <th className="p-3">{t(locale, 'মূল্য (৳)', 'Price (BDT)')}</th>
                <th className="p-3">{t(locale, 'স্টক', 'Stock')}</th>
                <th className="p-3">{t(locale, 'অ্যাকশন', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {data.readymade.variants.slice(0, 30).map((v) => {
                const prod = data.readymade.products.find((p) => p.id === v.product_id);
                return (
                  <tr key={v.id}>
                    <td className="p-3 font-mono">{v.sku}</td>
                    <td className="p-3 font-medium text-ink">
                      {prod ? (locale === 'en' ? prod.name_en : prod.name_bn) : v.product_id}
                    </td>
                    <td className="p-3 tabular-nums">{formatMoneyLocale(v.price_bdt, locale)}</td>
                    <td className="p-3 tabular-nums font-semibold">{v.stock_qty}</td>
                    <td className="p-3 flex gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === v.id}
                        onClick={() => void patchEntity('rm_variant', v.id, { stock_qty: v.stock_qty + 5 })}
                        className="min-h-[34px] px-2.5 rounded-[6px] bg-forest-soft text-forest font-semibold cursor-pointer"
                      >
                        +5
                      </button>
                      <button
                        type="button"
                        disabled={busyId === v.id || v.stock_qty <= 0}
                        onClick={() =>
                          void patchEntity('rm_variant', v.id, { stock_qty: Math.max(0, v.stock_qty - 1) })
                        }
                        className="min-h-[34px] px-2.5 rounded-[6px] border border-line text-ink font-semibold cursor-pointer"
                      >
                        -1
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : subTab === 'fabrics' ? (
        <div className="space-y-4">
          {data.custom_tailoring.fabrics.map((fab) => {
            const country = data.custom_tailoring.countries.find((c) => c.id === fab.country_id);
            return (
              <div
                key={fab.id}
                className="rounded-[14px] border border-line bg-ivory-surface p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono text-ink-muted">
                      {fab.code} · {country ? (locale === 'en' ? country.name_en : country.name_bn) : ''}
                    </p>
                    <p className="text-sm font-semibold text-ink">
                      {locale === 'en' ? fab.name_en : fab.name_bn}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs tabular-nums">
                    <span>{formatMoneyLocale(fab.price_per_unit_bdt, locale)}/yd</span>
                    <button
                      type="button"
                      disabled={busyId === fab.id}
                      onClick={() =>
                        void patchEntity('ct_fabric', fab.id, { stock_yards: fab.stock_yards + 10 })
                      }
                      className="min-h-[34px] px-3 rounded-[6px] bg-forest-soft text-forest font-semibold cursor-pointer"
                    >
                      +10 yd ({fab.stock_yards})
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {data.custom_tailoring.garments.map((g) => {
                    const linked = data.custom_tailoring.compat.some(
                      (cm) => cm.fabric_id === fab.id && cm.garment_type_id === g.id,
                    );
                    return (
                      <button
                        key={g.id}
                        type="button"
                        disabled={busyId === `${fab.id}-${g.id}`}
                        onClick={() => void toggleCompat(fab.id, g.id)}
                        className={`min-h-[34px] px-3 rounded-[8px] border text-xs font-medium cursor-pointer ${
                          linked
                            ? 'bg-forest text-ivory border-forest'
                            : 'bg-ivory text-ink-muted border-line'
                        }`}
                      >
                        {locale === 'en' ? g.name_en : g.name_bn}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.custom_tailoring.rules.map((r) => {
            const g = data.custom_tailoring.garments.find((x) => x.id === r.garment_type_id);
            const chg = data.custom_tailoring.charges.find((c) => c.garment_type_id === r.garment_type_id);
            return (
              <div key={r.id} className="rounded-[14px] border border-line bg-ivory-surface p-4 space-y-2 text-xs">
                <p className="text-sm font-semibold text-ink">
                  {g ? (locale === 'en' ? g.name_en : g.name_bn) : r.garment_type_id}
                </p>
                <p className="text-ink-muted tabular-nums">
                  Base yards: <strong>{r.base_yards} yd</strong> (ref width {r.reference_width_in}") ·
                  Range: {r.min_yards}–{r.max_yards} yd
                </p>
                <p className="text-ink-muted tabular-nums">
                  Tailoring charge:{' '}
                  <strong>{chg ? formatMoneyLocale(chg.base_charge_bdt, locale) : '—'}</strong>
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() =>
                      void patchEntity('ct_consumption_rule', r.id, {
                        base_yards: Number((r.base_yards + 0.25).toFixed(2)),
                      })
                    }
                    className="min-h-[34px] px-3 rounded-[6px] border border-line bg-ivory cursor-pointer font-medium"
                  >
                    +0.25 yd
                  </button>
                  {chg && (
                    <button
                      type="button"
                      disabled={busyId === chg.id}
                      onClick={() =>
                        void patchEntity('ct_tailoring_charge', chg.id, {
                          base_charge_bdt: chg.base_charge_bdt + 100,
                        })
                      }
                      className="min-h-[34px] px-3 rounded-[6px] bg-forest-soft text-forest cursor-pointer font-semibold"
                    >
                      +৳100 {t(locale, 'মজুরি', 'charge')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
