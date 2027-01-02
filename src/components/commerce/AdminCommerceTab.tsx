'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Lock, Plus, RefreshCw, Ruler, Settings2, Sliders } from 'lucide-react';
import {
  CommerceOrder,
  CommerceOrderItem,
  CommerceOrderStatusEntry,
  CtConsumptionRule,
  CtDesignCompatRule,
  CtDesignOption,
  CtDesignValue,
  CtFabric,
  CtFabricCountry,
  CtFabricGarmentCompat,
  CtGarmentType,
  CtMeasurementField,
  CtMeasurementTemplate,
  CtSettings,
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
    options: CtDesignOption[];
    values: CtDesignValue[];
    compat_rules: CtDesignCompatRule[];
    settings: CtSettings;
    templates: CtMeasurementTemplate[];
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

type SubTab = 'orders' | 'readymade' | 'fabrics' | 'rules' | 'design' | 'measurements';

export function AdminCommerceTab() {
  const { locale, showToast } = useApp();
  const [subTab, setSubTab] = useState<SubTab>('orders');
  const [data, setData] = useState<AdminCommerceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Orders filter & inline measurement approval form
  const [orderFilter, setOrderFilter] = useState<'all' | 'measurement_pending'>('all');
  const [openApproveKey, setOpenApproveKey] = useState<string | null>(null);
  const [approveValues, setApproveValues] = useState<Record<string, string>>({});

  // Design Options & Rules sub-tab state
  const [selectedGarmentId, setSelectedGarmentId] = useState<string>('');
  const [valueDrafts, setValueDrafts] = useState<
    Record<string, { extra_price_bdt: string; illustration_key: string; label_en: string; label_bn: string }>
  >({});
  const [newRuleSource, setNewRuleSource] = useState<string>('');
  const [newRuleTarget, setNewRuleTarget] = useState<string>('');
  const [newRuleReasonBn, setNewRuleReasonBn] = useState<string>('');
  const [newRuleReasonEn, setNewRuleReasonEn] = useState<string>('');

  // Measurements & Settings sub-tab state
  const [noteBnDraft, setNoteBnDraft] = useState('');
  const [noteEnDraft, setNoteEnDraft] = useState('');
  const [tplGarmentId, setTplGarmentId] = useState('');
  const [fieldDrafts, setFieldDrafts] = useState<
    Record<string, { min_in: string; max_in: string; default_in: string; required: boolean }>
  >({});

  const localeRef = useRef(locale);
  localeRef.current = locale;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/commerce/admin', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as AdminCommerceData;
      setData(json);
      setNoteBnDraft(json.custom_tailoring.settings?.showroom_note_bn ?? '');
      setNoteEnDraft(json.custom_tailoring.settings?.showroom_note_en ?? '');
      if (json.custom_tailoring.garments.length > 0) {
        const firstId = json.custom_tailoring.garments[0].id;
        setSelectedGarmentId((prev) => prev || firstId);
        setTplGarmentId((prev) => prev || firstId);
      }
    } catch {
      setError(
        t(
          localeRef.current,
          'কমার্স ডাটা লোড হয়নি। অনুগ্রহ করে অ্যাডমিন সেশন দিয়ে প্রবেশ করুন।',
          'Unable to load commerce data. Ensure you are signed in as Admin.',
        ),
      );
    } finally {
      setLoading(false);
    }
  }, []);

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
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'patch failed');
      await load();
      showToast(t(locale, 'আপডেট সংরক্ষিত হয়েছে।', 'Updated successfully.'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : t(locale, 'আপডেট ব্যর্থ হয়েছে।', 'Update failed.'));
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
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'stage update failed');
      await load();
      showToast(t(locale, 'অর্ডার পর্যায় আপডেট হয়েছে।', 'Order stage updated.'));
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : t(locale, 'পর্যায় আপডেট ব্যর্থ হয়েছে।', 'Stage update failed.'),
      );
    } finally {
      setBusyId(null);
    }
  };

  const openMeasurementApproval = (orderId: string, item: CommerceOrderItem) => {
    const key = `${orderId}:${item.id}`;
    if (openApproveKey === key) {
      setOpenApproveKey(null);
      return;
    }
    const tpl = data?.custom_tailoring.templates.find(
      (tplRow) => tplRow.garment_type_id === item.custom_snapshot?.garment_type_id,
    );
    const initial: Record<string, string> = {};
    if (tpl) {
      for (const f of tpl.fields) {
        const existingVal = item.custom_snapshot?.measurements_in?.[f.key];
        initial[f.key] = String(existingVal !== undefined ? existingVal : f.default_in);
      }
    }
    setApproveValues(initial);
    setOpenApproveKey(key);
  };

  const submitApproveMeasurements = async (orderId: string, itemId: string) => {
    setBusyId(`approve-${itemId}`);
    try {
      const numeric: Record<string, number> = {};
      for (const [k, raw] of Object.entries(approveValues)) {
        const n = Number(raw);
        if (Number.isFinite(n) && n > 0) numeric[k] = n;
      }
      const res = await fetch(`/api/commerce/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
        },
        body: JSON.stringify({
          action: 'approve_measurements',
          item_id: itemId,
          measurements_in: numeric,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Approval failed');
      setOpenApproveKey(null);
      await load();
      showToast(
        t(
          locale,
          'মাপ অনুমোদিত ও চূড়ান্ত মূল্য নিশ্চিত করা হয়েছে।',
          'Measurements approved and final price confirmed.',
        ),
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : t(locale, 'অনুমোদন ব্যর্থ হয়েছে।', 'Approval failed.'));
    } finally {
      setBusyId(null);
    }
  };

  const createCompatRule = async () => {
    if (!selectedGarmentId || !newRuleSource || !newRuleTarget || newRuleSource === newRuleTarget) {
      showToast(
        t(locale, 'দুটি ভিন্ন ডিজাইন অপশন নির্বাচন করুন।', 'Select two distinct design option values.'),
      );
      return;
    }
    setBusyId('create-compat-rule');
    try {
      const res = await fetch('/api/commerce/admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
        },
        body: JSON.stringify({
          action: 'create_compat_rule',
          garment_type_id: selectedGarmentId,
          source_value_id: newRuleSource,
          incompatible_value_id: newRuleTarget,
          reason_bn: newRuleReasonBn.trim() || undefined,
          reason_en: newRuleReasonEn.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to create rule');
      setNewRuleSource('');
      setNewRuleTarget('');
      setNewRuleReasonBn('');
      setNewRuleReasonEn('');
      await load();
      showToast(t(locale, 'নতুন সামঞ্জস্যতা নিয়ম যুক্ত হয়েছে।', 'Compatibility rule added.'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : t(locale, 'ব্যর্থ হয়েছে।', 'Failed to add rule.'));
    } finally {
      setBusyId(null);
    }
  };

  const pendingMeasurementCount = useMemo(() => {
    if (!data) return 0;
    return data.orders.filter(
      (o) =>
        o.stage === 'measurement_pending' ||
        o.measurement_pending ||
        o.items.some((i) => i.custom_snapshot?.measurement_status === 'pending_showroom'),
    ).length;
  }, [data]);

  const filteredOrders = useMemo(() => {
    if (!data) return [];
    if (orderFilter === 'all') return data.orders;
    return data.orders.filter(
      (o) =>
        o.stage === 'measurement_pending' ||
        o.measurement_pending ||
        o.items.some((i) => i.custom_snapshot?.measurement_status === 'pending_showroom'),
    );
  }, [data, orderFilter]);

  const selectedGarmentOptions = useMemo(() => {
    if (!data) return [];
    return data.custom_tailoring.options
      .filter((o) => o.garment_type_id === selectedGarmentId)
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [data, selectedGarmentId]);

  const selectedGarmentValues = useMemo(() => {
    if (!data) return [];
    const optIds = new Set(selectedGarmentOptions.map((o) => o.id));
    return data.custom_tailoring.values
      .filter((v) => optIds.has(v.option_id))
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [data, selectedGarmentOptions]);

  const selectedTemplate = useMemo(() => {
    if (!data) return null;
    return data.custom_tailoring.templates.find((tpl) => tpl.garment_type_id === tplGarmentId) ?? null;
  }, [data, tplGarmentId]);

  const valueById = useMemo(() => {
    const map = new Map<string, CtDesignValue>();
    for (const v of data?.custom_tailoring.values ?? []) map.set(v.id, v);
    return map;
  }, [data]);

  const garmentOptions = useMemo(
    () =>
      (data?.custom_tailoring.garments ?? []).map((g) => ({
        value: g.id,
        labelBn: locale === 'en' ? g.name_en : g.name_bn,
      })),
    [data, locale],
  );

  const designValueSelectOptions = useMemo(() => {
    if (!data) return [];
    return selectedGarmentValues.map((v) => {
      const opt = selectedGarmentOptions.find((o) => o.id === v.option_id);
      const optName = opt ? (locale === 'en' ? opt.label_en : opt.label_bn) : '';
      const valName = locale === 'en' ? v.label_en : v.label_bn;
      return { value: v.id, labelBn: `${optName}: ${valName}` };
    });
  }, [data, selectedGarmentValues, selectedGarmentOptions, locale]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['orders', t(locale, 'কমার্স অর্ডার', 'Commerce Orders')],
              ['readymade', t(locale, 'রেডিমেড স্টক', 'Readymade Variants')],
              ['fabrics', t(locale, 'কাপড় ও সামঞ্জস্যতা', 'Fabrics & Compat')],
              ['rules', t(locale, 'খরচ ও মজুরি', 'Consumption & Charges')],
              ['design', t(locale, 'ডিজাইন অপশন ও নিয়ম', 'Design Options & Rules')],
              ['measurements', t(locale, 'মাপ ও শোরুম সেটিংস', 'Measurements & Settings')],
            ] as Array<[SubTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`min-h-[42px] px-3.5 rounded-[10px] text-xs font-semibold border cursor-pointer inline-flex items-center gap-1.5 ${
                subTab === id
                  ? 'bg-forest text-ivory border-forest'
                  : 'bg-ivory-surface text-ink border-line hover:border-forest'
              }`}
            >
              {id === 'design' && <Sliders className="w-3.5 h-3.5" aria-hidden="true" />}
              {id === 'measurements' && <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />}
              {label}
              {id === 'orders' && pendingMeasurementCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-600 text-ivory text-[10px] tabular-nums">
                  {pendingMeasurementCount}
                </span>
              )}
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
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setOrderFilter('all')}
              className={`min-h-[36px] px-3.5 rounded-[8px] border text-xs font-semibold cursor-pointer ${
                orderFilter === 'all'
                  ? 'bg-midnight text-ivory border-midnight'
                  : 'bg-ivory-surface text-ink border-line'
              }`}
            >
              {t(locale, 'সকল অর্ডার', 'All Orders')} ({data.orders.length})
            </button>
            <button
              type="button"
              onClick={() => setOrderFilter('measurement_pending')}
              className={`min-h-[36px] px-3.5 rounded-[8px] border text-xs font-semibold cursor-pointer ${
                orderFilter === 'measurement_pending'
                  ? 'bg-amber-700 text-ivory border-amber-700'
                  : 'bg-ivory-surface text-amber-900 border-amber-300'
              }`}
            >
              {t(locale, 'মাপ অপেক্ষমাণ', 'Measurement Pending')} ({pendingMeasurementCount})
            </button>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="p-8 rounded-[14px] border border-line bg-ivory-surface text-sm text-ink-muted text-center">
              {orderFilter === 'measurement_pending'
                ? t(locale, 'মাপ অপেক্ষমাণ কোনো অর্ডার নেই।', 'No orders awaiting showroom measurements.')
                : t(locale, 'এখনো কোনো রেডিমেড বা কাস্টম টেইলারিং অর্ডার নেই।', 'No commerce orders placed yet.')}
            </div>
          ) : (
            filteredOrders.map((order) => {
              const pendingItems = order.items.filter(
                (i) => i.item_type === 'CUSTOM' && i.custom_snapshot?.measurement_status === 'pending_showroom',
              );
              const isPendingMeas = Boolean(order.measurement_pending) || pendingItems.length > 0;
              return (
                <div
                  key={order.id}
                  className={`rounded-[14px] border bg-ivory-surface p-4 space-y-4 ${
                    isPendingMeas ? 'border-amber-300' : 'border-line'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1 text-sm">
                      <p className="font-mono font-bold text-forest flex flex-wrap items-center gap-2">
                        <span>{order.order_no}</span>
                        {isPendingMeas && (
                          <span className="inline-flex items-center gap-1 font-sans text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-950 border border-amber-300">
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            {t(locale, 'মাপ অপেক্ষমাণ — প্রোডাকশন স্থগিত', 'Measurement Pending — Locked')}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {order.customer_name} ({order.customer_phone}) ·{' '}
                        {order.items.map((i) => `${i.item_type} ×${i.qty}`).join(' · ')} ·{' '}
                        <strong className="text-ink tabular-nums">
                          {formatMoneyLocale(order.total_bdt, locale)}
                        </strong>
                        {order.price_confirmed === false
                          ? ` (${t(locale, 'আনুমানিক', 'Estimate')})`
                          : ''}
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

                  {pendingItems.length > 0 && (
                    <div className="space-y-2 border-t border-amber-200 pt-3">
                      {pendingItems.map((item) => {
                        const key = `${order.id}:${item.id}`;
                        const snap = item.custom_snapshot!;
                        const tpl = data.custom_tailoring.templates.find(
                          (tplRow) => tplRow.garment_type_id === snap.garment_type_id,
                        );
                        const isOpen = openApproveKey === key;
                        return (
                          <div key={item.id} className="rounded-[10px] bg-amber-50/70 border border-amber-200 p-3 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-amber-950">
                                {locale === 'en' ? snap.garment_name_en : snap.garment_name_bn} —{' '}
                                {locale === 'en' ? snap.fabric_name_en : snap.fabric_name_bn}
                              </span>
                              <button
                                type="button"
                                onClick={() => openMeasurementApproval(order.id, item)}
                                className="min-h-[34px] px-3 rounded-[8px] bg-forest text-ivory font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                                {isOpen
                                  ? t(locale, 'ফর্ম বন্ধ করুন', 'Hide Form')
                                  : t(locale, 'মাপ লিপিবদ্ধ ও অনুমোদন করুন', 'Record & Approve Measurements')}
                              </button>
                            </div>

                            {isOpen && tpl && (
                              <div className="space-y-3 border-t border-amber-200 pt-3">
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                  {tpl.fields.map((f: CtMeasurementField) => (
                                    <label key={f.key} className="block text-[11px] font-medium text-ink">
                                      <span>
                                        {locale === 'en' ? f.label_en : f.label_bn} ({f.min_in}–{f.max_in}&quot;)
                                        {f.required ? ' *' : ''}
                                      </span>
                                      <input
                                        type="number"
                                        step="0.25"
                                        min={f.min_in}
                                        max={f.max_in}
                                        value={approveValues[f.key] ?? ''}
                                        onChange={(e) =>
                                          setApproveValues((prev) => ({
                                            ...prev,
                                            [f.key]: e.target.value,
                                          }))
                                        }
                                        className="mt-1 w-full min-h-[38px] px-2.5 rounded-[8px] border border-line bg-ivory text-xs tabular-nums"
                                      />
                                    </label>
                                  ))}
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-[11px] text-amber-900">
                                    {t(
                                      locale,
                                      'অনুমোদনের সাথে সাথে সার্ভার কাপড়ের গজ ও চূড়ান্ত মূল্য পুনরায় হিসাব করবে এবং অর্ডার কাটিংয়ের জন্য আনলক করবে।',
                                      'Approval recalculates authoritative fabric yardage and final total, unlocking the order for production.',
                                    )}
                                  </p>
                                  <button
                                    type="button"
                                    disabled={busyId === `approve-${item.id}`}
                                    onClick={() => void submitApproveMeasurements(order.id, item.id)}
                                    className="min-h-[38px] px-4 rounded-[8px] bg-midnight text-ivory text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
                                    {busyId === `approve-${item.id}`
                                      ? t(locale, 'সংরক্ষণ হচ্ছে…', 'Approving…')
                                      : t(locale, 'অনুমোদন ও আনলক', 'Approve & Unlock')}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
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
      ) : subTab === 'rules' ? (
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
                  Base yards: <strong>{r.base_yards} yd</strong> (ref width {r.reference_width_in}&quot;) ·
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
      ) : subTab === 'design' ? (
        <div className="space-y-6">
          <div className="max-w-xs">
            <CustomSelect
              label={t(locale, 'পোশাক নির্বাচন করুন', 'Filter by Garment')}
              value={selectedGarmentId}
              onChange={(val) => {
                setSelectedGarmentId(val);
                setNewRuleSource('');
                setNewRuleTarget('');
              }}
              options={garmentOptions}
            />
          </div>

          <div className="space-y-4">
            {selectedGarmentOptions.map((opt) => {
              const vals = selectedGarmentValues.filter((v) => v.option_id === opt.id);
              return (
                <div key={opt.id} className="rounded-[14px] border border-line bg-ivory-surface p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-serif text-base font-semibold text-ink">
                      {locale === 'en' ? opt.label_en : opt.label_bn}{' '}
                      <span className="font-mono text-[11px] font-normal text-ink-muted">
                        ({opt.group_key})
                      </span>
                    </h3>
                  </div>
                  <div className="divide-y divide-line/60">
                    {vals.map((v) => {
                      const draft = valueDrafts[v.id] ?? {
                        extra_price_bdt: String(v.extra_price_bdt),
                        illustration_key: v.illustration_key ?? '',
                        label_en: v.label_en,
                        label_bn: v.label_bn,
                      };
                      const updateDraft = (patch: Partial<typeof draft>) =>
                        setValueDrafts((prev) => ({
                          ...prev,
                          [v.id]: { ...draft, ...patch },
                        }));
                      return (
                        <div key={v.id} className="py-3 grid grid-cols-1 md:grid-cols-12 gap-2 items-end text-xs">
                          <label className="md:col-span-3 block">
                            <span className="text-[11px] text-ink-muted">{t(locale, 'নাম (বাংলা)', 'Label (BN)')}</span>
                            <input
                              value={draft.label_bn}
                              onChange={(e) => updateDraft({ label_bn: e.target.value })}
                              className="mt-0.5 w-full min-h-[36px] px-2.5 rounded-[8px] border border-line bg-ivory"
                            />
                          </label>
                          <label className="md:col-span-3 block">
                            <span className="text-[11px] text-ink-muted">{t(locale, 'নাম (ইংরেজি)', 'Label (EN)')}</span>
                            <input
                              value={draft.label_en}
                              onChange={(e) => updateDraft({ label_en: e.target.value })}
                              className="mt-0.5 w-full min-h-[36px] px-2.5 rounded-[8px] border border-line bg-ivory"
                            />
                          </label>
                          <label className="md:col-span-2 block">
                            <span className="text-[11px] text-ink-muted">{t(locale, 'অতিরিক্ত (৳)', 'Extra BDT')}</span>
                            <input
                              type="number"
                              min={0}
                              value={draft.extra_price_bdt}
                              onChange={(e) => updateDraft({ extra_price_bdt: e.target.value })}
                              className="mt-0.5 w-full min-h-[36px] px-2.5 rounded-[8px] border border-line bg-ivory tabular-nums"
                            />
                          </label>
                          <label className="md:col-span-2 block">
                            <span className="text-[11px] text-ink-muted">{t(locale, 'ইলাস্ট্রেশন কি', 'Illustration Key')}</span>
                            <input
                              value={draft.illustration_key}
                              onChange={(e) => updateDraft({ illustration_key: e.target.value })}
                              className="mt-0.5 w-full min-h-[36px] px-2.5 rounded-[8px] border border-line bg-ivory font-mono text-[11px]"
                            />
                          </label>
                          <div className="md:col-span-2 flex gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === v.id}
                              onClick={() =>
                                void patchEntity('ct_design_value', v.id, {
                                  label_bn: draft.label_bn,
                                  label_en: draft.label_en,
                                  extra_price_bdt: Number(draft.extra_price_bdt) || 0,
                                  illustration_key: draft.illustration_key,
                                })
                              }
                              className="flex-1 min-h-[36px] px-2.5 rounded-[8px] bg-forest text-ivory font-semibold cursor-pointer"
                            >
                              {t(locale, 'সংরক্ষণ', 'Save')}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === v.id}
                              onClick={() =>
                                void patchEntity('ct_design_value', v.id, { is_active: !v.is_active })
                              }
                              className={`min-h-[36px] px-2.5 rounded-[8px] border font-semibold cursor-pointer ${
                                v.is_active
                                  ? 'border-forest text-forest bg-forest-soft'
                                  : 'border-line text-ink-muted bg-ivory'
                              }`}
                            >
                              {v.is_active ? t(locale, 'সক্রিয়', 'On') : t(locale, 'বন্ধ', 'Off')}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Compatibility Rules */}
          <div className="rounded-[14px] border border-gold-border/70 bg-ivory-surface p-5 space-y-4">
            <h3 className="font-serif text-lg font-semibold text-ink">
              {t(locale, 'ডিজাইন সামঞ্জস্যতা নিয়ম', 'Design Compatibility Rules')}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-4 border-b border-line">
              <CustomSelect
                label={t(locale, 'প্রথম অপশন', 'Source Option')}
                value={newRuleSource}
                onChange={setNewRuleSource}
                options={designValueSelectOptions}
              />
              <CustomSelect
                label={t(locale, 'অসামঞ্জস্যপূর্ণ অপশন', 'Incompatible Option')}
                value={newRuleTarget}
                onChange={setNewRuleTarget}
                options={designValueSelectOptions}
              />
              <input
                placeholder={t(locale, 'কারণ (বাংলা)', 'Reason in Bengali')}
                value={newRuleReasonBn}
                onChange={(e) => setNewRuleReasonBn(e.target.value)}
                className="min-h-[40px] px-3 rounded-[10px] border border-line bg-ivory text-xs"
              />
              <input
                placeholder={t(locale, 'কারণ (ইংরেজি)', 'Reason in English')}
                value={newRuleReasonEn}
                onChange={(e) => setNewRuleReasonEn(e.target.value)}
                className="min-h-[40px] px-3 rounded-[10px] border border-line bg-ivory text-xs"
              />
              <div className="md:col-span-2">
                <button
                  type="button"
                  disabled={busyId === 'create-compat-rule'}
                  onClick={() => void createCompatRule()}
                  className="min-h-[40px] px-4 rounded-[10px] bg-midnight text-ivory text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
                  {t(locale, 'নিয়ম যুক্ত করুন', 'Add Compatibility Rule')}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {data.custom_tailoring.compat_rules.map((rule) => {
                const src = valueById.get(rule.source_value_id);
                const tgt = valueById.get(rule.incompatible_value_id);
                return (
                  <div
                    key={rule.id}
                    className="rounded-[10px] border border-line bg-ivory p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold text-ink">
                        {src ? (locale === 'en' ? src.label_en : src.label_bn) : rule.source_value_id}{' '}
                        <span className="text-red-700 font-normal">✕</span>{' '}
                        {tgt ? (locale === 'en' ? tgt.label_en : tgt.label_bn) : rule.incompatible_value_id}
                      </p>
                      <p className="text-ink-muted">
                        {locale === 'en' ? rule.reason_en : rule.reason_bn}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === rule.id}
                      onClick={() =>
                        void patchEntity('ct_design_compat_rule', rule.id, { is_active: !rule.is_active })
                      }
                      className={`min-h-[34px] px-3 rounded-[8px] border font-semibold cursor-pointer ${
                        rule.is_active
                          ? 'bg-forest-soft text-forest border-forest'
                          : 'bg-ivory-surface text-ink-muted border-line'
                      }`}
                    >
                      {rule.is_active ? t(locale, 'সক্রিয়', 'Active') : t(locale, 'নিষ্ক্রিয়', 'Disabled')}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Showroom Measurement Settings */}
          <div className="rounded-[14px] border border-gold-border/70 bg-ivory-surface p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-semibold text-ink">
                  {t(locale, 'শোরুম মাপ গ্রহণ ব্যবস্থা', 'Showroom Measurement Availability')}
                </h3>
                <p className="text-xs text-ink-muted">
                  {t(
                    locale,
                    'চালু থাকলে গ্রাহকরা শোরুমে এসে মাপ দেওয়ার অপশন বেছে নিতে পারবেন এবং অর্ডার "মাপ অপেক্ষমাণ" থাকবে।',
                    'When enabled, customers may request showroom measurement at Madani Nagar; orders stay paused until approved.',
                  )}
                </p>
              </div>
              <button
                type="button"
                disabled={busyId === 'CT-SETTINGS'}
                onClick={() =>
                  void patchEntity('ct_settings', 'CT-SETTINGS', {
                    showroom_measurement_enabled: !data.custom_tailoring.settings.showroom_measurement_enabled,
                  })
                }
                className={`min-h-[40px] px-4 rounded-[10px] text-xs font-semibold border cursor-pointer ${
                  data.custom_tailoring.settings.showroom_measurement_enabled
                    ? 'bg-forest text-ivory border-forest'
                    : 'bg-ivory text-ink-muted border-line'
                }`}
              >
                {data.custom_tailoring.settings.showroom_measurement_enabled
                  ? t(locale, 'চালু আছে', 'Enabled')
                  : t(locale, 'বন্ধ আছে', 'Disabled')}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <label className="block">
                <span className="text-ink-muted font-medium">
                  {t(locale, 'শোরুম নির্দেশনা (বাংলা)', 'Showroom Note (BN)')}
                </span>
                <textarea
                  rows={2}
                  value={noteBnDraft}
                  onChange={(e) => setNoteBnDraft(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-[10px] border border-line bg-ivory"
                />
              </label>
              <label className="block">
                <span className="text-ink-muted font-medium">
                  {t(locale, 'শোরুম নির্দেশনা (ইংরেজি)', 'Showroom Note (EN)')}
                </span>
                <textarea
                  rows={2}
                  value={noteEnDraft}
                  onChange={(e) => setNoteEnDraft(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-[10px] border border-line bg-ivory"
                />
              </label>
            </div>
            <button
              type="button"
              disabled={busyId === 'CT-SETTINGS'}
              onClick={() =>
                void patchEntity('ct_settings', 'CT-SETTINGS', {
                  showroom_note_bn: noteBnDraft,
                  showroom_note_en: noteEnDraft,
                })
              }
              className="min-h-[38px] px-4 rounded-[10px] bg-midnight text-ivory text-xs font-semibold cursor-pointer"
            >
              {t(locale, 'নির্দেশনা সংরক্ষণ করুন', 'Save Showroom Notes')}
            </button>
          </div>

          {/* Measurement Templates Editor */}
          <div className="rounded-[14px] border border-line bg-ivory-surface p-5 space-y-4">
            <div className="max-w-xs">
              <CustomSelect
                label={t(locale, 'মাপের টেমপ্লেট', 'Measurement Template')}
                value={tplGarmentId}
                onChange={setTplGarmentId}
                options={garmentOptions}
              />
            </div>

            {selectedTemplate && (
              <div className="divide-y divide-line/60">
                {selectedTemplate.fields.map((f) => {
                  const key = `${selectedTemplate.id}:${f.key}`;
                  const draft = fieldDrafts[key] ?? {
                    min_in: String(f.min_in),
                    max_in: String(f.max_in),
                    default_in: String(f.default_in),
                    required: f.required,
                  };
                  const updateDraft = (patch: Partial<typeof draft>) =>
                    setFieldDrafts((prev) => ({
                      ...prev,
                      [key]: { ...draft, ...patch },
                    }));
                  return (
                    <div key={f.key} className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end text-xs">
                      <div className="sm:col-span-3">
                        <p className="font-semibold text-ink">
                          {locale === 'en' ? f.label_en : f.label_bn}
                        </p>
                        <p className="font-mono text-[11px] text-ink-muted">{f.key}</p>
                      </div>
                      <label className="sm:col-span-2 block">
                        <span className="text-[11px] text-ink-muted">Min (in)</span>
                        <input
                          type="number"
                          step="0.5"
                          value={draft.min_in}
                          onChange={(e) => updateDraft({ min_in: e.target.value })}
                          className="mt-0.5 w-full min-h-[36px] px-2 rounded-[8px] border border-line bg-ivory tabular-nums"
                        />
                      </label>
                      <label className="sm:col-span-2 block">
                        <span className="text-[11px] text-ink-muted">Max (in)</span>
                        <input
                          type="number"
                          step="0.5"
                          value={draft.max_in}
                          onChange={(e) => updateDraft({ max_in: e.target.value })}
                          className="mt-0.5 w-full min-h-[36px] px-2 rounded-[8px] border border-line bg-ivory tabular-nums"
                        />
                      </label>
                      <label className="sm:col-span-2 block">
                        <span className="text-[11px] text-ink-muted">Default (in)</span>
                        <input
                          type="number"
                          step="0.5"
                          value={draft.default_in}
                          onChange={(e) => updateDraft({ default_in: e.target.value })}
                          className="mt-0.5 w-full min-h-[36px] px-2 rounded-[8px] border border-line bg-ivory tabular-nums"
                        />
                      </label>
                      <div className="sm:col-span-3 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateDraft({ required: !draft.required })}
                          className={`min-h-[36px] px-2.5 rounded-[8px] border font-semibold cursor-pointer ${
                            draft.required
                              ? 'bg-forest-soft text-forest border-forest'
                              : 'bg-ivory text-ink-muted border-line'
                          }`}
                        >
                          {draft.required ? t(locale, 'আবশ্যিক', 'Req') : t(locale, 'ঐচ্ছিক', 'Opt')}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === selectedTemplate.id}
                          onClick={() =>
                            void patchEntity('ct_measurement_template', selectedTemplate.id, {
                              field_key: f.key,
                              min_in: Number(draft.min_in),
                              max_in: Number(draft.max_in),
                              default_in: Number(draft.default_in),
                              required: draft.required,
                            })
                          }
                          className="flex-1 min-h-[36px] px-3 rounded-[8px] bg-forest text-ivory font-semibold cursor-pointer"
                        >
                          {t(locale, 'সংরক্ষণ', 'Save')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
