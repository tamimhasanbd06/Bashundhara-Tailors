import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LogOut, Plus, Printer, RotateCw, Ruler } from 'lucide-react';
import {
  formatDateBn,
  formatDateTimeDhaka,
  formatNumberBn,
  fromMm,
  orderStateLabelBn,
  pieceStatusLabelBn,
  toBnDigits,
} from '../../domain/format';
import {
  GarmentCategory,
  MeasurementRecord,
  MeasurementTemplate,
  MeasurementUnit,
  OrderRecord,
  Wearer,
} from '../../domain/types';
import { tailorService } from '../../services';
import { useApp } from '../../state/AppContext';
import { DemoNotice, MoneyText } from '../DesignPrimitives';
import {
  ACCOUNT_MEASUREMENT_NOTE_BN,
  garmentCategoryLabelBn,
  summarizeCustomerOrders,
  validateNewWearerName,
} from './accountHelpers';

type AccountTab = 'summary' | 'orders' | 'wearers' | 'measurements' | 'profile';

/**
 * বসুন্ধরা টেইলার্স — ০৬-অ্যাকাউন্ট / গ্রাহক ড্যাশবোর্ড (/account)
 * বিভাগ: সারাংশ, আমার অর্ডার, সদস্য, মাপের খাতা ও প্রোফাইল।
 * গ্রাহক ১ ও গ্রাহক ২-এর তথ্য সম্পূর্ণ বিচ্ছিন্ন; UI থেকে সরাসরি fetch/localStorage নিষিদ্ধ।
 */
export function AccountPageSection() {
  const { session, navigate, logout, setDraft, showToast } = useApp();
  const [tab, setTab] = useState<AccountTab>('summary');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [wearers, setWearers] = useState<Wearer[]>([]);
  const [measurements, setMeasurements] = useState<MeasurementRecord[]>([]);
  const [templates, setTemplates] = useState<Partial<Record<GarmentCategory, MeasurementTemplate>>>({});
  const [measureUnit, setMeasureUnit] = useState<MeasurementUnit>('in');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [newWearerName, setNewWearerName] = useState('');
  const [newWearerRel, setNewWearerRel] = useState<'family' | 'other' | 'self'>('family');
  const [wearerError, setWearerError] = useState<string | null>(null);
  const [savingWearer, setSavingWearer] = useState(false);
  const loadSeq = useRef(0);

  const loadData = useCallback(async () => {
    if (session.role !== 'customer') return;
    const seq = (loadSeq.current += 1);
    setLoading(true);
    setLoadError(null);
    try {
      const [ord, wr, ms, panjabiTpl, jubbaTpl, pajamaTpl] = await Promise.all([
        tailorService.listMyOrders(),
        tailorService.listWearers(),
        tailorService.listMeasurements(),
        tailorService.getMeasurementTemplate('panjabi'),
        tailorService.getMeasurementTemplate('jubba'),
        tailorService.getMeasurementTemplate('pajama'),
      ]);
      if (loadSeq.current !== seq) return;
      setOrders(ord);
      setWearers(wr);
      setMeasurements(ms);
      setTemplates({ panjabi: panjabiTpl, jubba: jubbaTpl, pajama: pajamaTpl });
    } catch {
      if (loadSeq.current !== seq) return;
      setLoadError('অ্যাকাউন্টের তথ্য লোড করা যায়নি। সংযোগ যাচাই করে আবার চেষ্টা করুন।');
    } finally {
      if (loadSeq.current === seq) {
        setLoading(false);
      }
    }
  }, [session.role]);

  useEffect(() => {
    void loadData();
  }, [loadData, session.customerId]);

  const summary = useMemo(() => summarizeCustomerOrders(orders), [orders]);

  const getDimensionLabel = (garment: GarmentCategory, code: string): string => {
    return templates[garment]?.dimensions.find((d) => d.code === code)?.labelBn ?? code;
  };

  if (session.role !== 'customer') {
    return (
      <div className="max-w-[760px] mx-auto px-4 md:px-6 py-16 text-center space-y-5">
        <h1 className="font-display text-3xl font-bold text-ink">গ্রাহক অ্যাকাউন্ট</h1>
        <p className="text-sm text-ink-muted max-w-md mx-auto">
          আপনার অর্ডার, সদস্যদের তালিকা ও মাপের ইতিহাস দেখতে গ্রাহক হিসেবে প্রবেশ করুন।
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/login?next=/account')}
            className="bg-forest hover:bg-forest-hover text-white px-6 min-h-[48px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            প্রবেশ করুন (ডেমো)
          </button>
          {session.role !== 'guest' && (
            <button
              type="button"
              onClick={() => navigate('/desk')}
              className="border border-forest text-forest bg-ivory-surface hover:bg-forest-soft px-6 min-h-[48px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              দপ্তর প্যানেলে যান
            </button>
          )}
        </div>
        <DemoNotice />
      </div>
    );
  }

  const handleAddWearer = async (e: FormEvent) => {
    e.preventDefault();
    if (savingWearer) return;
    setWearerError(null);
    const check = validateNewWearerName(newWearerName);
    if (!check.valid) {
      setWearerError(check.error);
      return;
    }
    setSavingWearer(true);
    try {
      await tailorService.saveWearer({
        displayName: check.trimmed,
        relationship: newWearerRel,
      });
      setNewWearerName('');
      await loadData();
      showToast('নতুন সদস্য যোগ করা হয়েছে');
    } catch (err) {
      setWearerError(err instanceof Error ? err.message : 'সদস্য যোগ করা যায়নি');
    } finally {
      setSavingWearer(false);
    }
  };

  const handleOrderForWearer = (w: Wearer) => {
    setDraft((prev) => ({
      ...prev,
      wearerId: w.id,
      wearerNameBn: w.displayName,
      measurementValues: {},
    }));
    navigate('/custom-order');
  };

  const tabs: { id: AccountTab; labelBn: string }[] = [
    { id: 'summary', labelBn: 'সারাংশ' },
    { id: 'orders', labelBn: 'আমার অর্ডার' },
    { id: 'wearers', labelBn: 'সদস্য' },
    { id: 'measurements', labelBn: 'মাপের খাতা' },
    { id: 'profile', labelBn: 'প্রোফাইল' },
  ];

  return (
    <div className="max-w-[1160px] mx-auto px-4 md:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-xs text-forest font-medium mb-1">গ্রাহক ড্যাশবোর্ড · ডেমো তথ্য</p>
          <h1 className="font-display text-3xl font-bold text-ink">{session.displayName}</h1>
          {session.mobileMasked && (
            <p className="text-sm text-ink-muted mt-1">মোবাইল: {session.mobileMasked}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          <button
            type="button"
            onClick={() => navigate('/custom-order')}
            className="bg-forest hover:bg-forest-hover text-white px-4 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            নতুন অর্ডার দিন
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 border border-line-strong text-ink px-4 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap hover:bg-ivory-surface cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>বের হয়ে যান</span>
          </button>
        </div>
      </div>

      <div
        className="flex overflow-x-auto gap-1 border-b border-line no-print"
        role="tablist"
        aria-label="অ্যাকাউন্ট বিভাগ"
      >
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              id={`account-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`account-panel-${item.id}`}
              onClick={() => setTab(item.id)}
              className={`px-4 min-h-[44px] text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-forest text-forest'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {item.labelBn}
            </button>
          );
        })}
      </div>

      {loadError ? (
        <div
          role="alert"
          className="py-12 px-6 text-center border border-danger/40 rounded-[14px] bg-danger-soft space-y-3"
        >
          <p className="text-sm font-medium text-danger">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
            <span>আবার চেষ্টা করুন</span>
          </button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-24 bg-forest-soft/50 rounded-[14px] border border-line animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div id={`account-panel-${tab}`} role="tabpanel" aria-labelledby={`account-tab-${tab}`}>
          {tab === 'summary' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="border border-line rounded-[14px] bg-ivory-surface p-5">
                  <div className="text-xs text-ink-muted">মোট অর্ডার</div>
                  <div className="font-display text-3xl font-bold text-ink mt-1 tabular-nums">
                    {toBnDigits(summary.totalOrders)}
                  </div>
                </div>
                <div className="border border-line rounded-[14px] bg-ivory-surface p-5">
                  <div className="text-xs text-ink-muted">মোট পোশাক</div>
                  <div className="font-display text-3xl font-bold text-ink mt-1 tabular-nums">
                    {toBnDigits(summary.totalPieces)}
                  </div>
                </div>
                <div className="border border-line rounded-[14px] bg-ivory-surface p-5">
                  <div className="text-xs text-ink-muted">মোট পরিশোধ</div>
                  <div className="font-display text-2xl font-bold text-forest mt-2">
                    <MoneyText minor={summary.totalPaidMinor} />
                  </div>
                </div>
                <div className="border border-line rounded-[14px] bg-ivory-surface p-5">
                  <div className="text-xs text-ink-muted">মোট বকেয়া</div>
                  <div className="font-display text-2xl font-bold text-ink mt-2">
                    <MoneyText minor={summary.totalDueMinor} />
                  </div>
                </div>
              </div>

              {orders.length === 0 ? (
                <div className="border border-line rounded-[14px] bg-ivory-surface p-8 text-center space-y-4">
                  <p className="text-sm text-ink-muted">এখনো কোনো অর্ডার পাওয়া যায়নি।</p>
                  <button
                    type="button"
                    onClick={() => navigate('/custom-order')}
                    className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer"
                  >
                    প্রথম অর্ডার তৈরি করুন
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-semibold text-ink">সাম্প্রতিক অর্ডার</h2>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="text-sm text-forest font-medium hover:underline cursor-pointer"
                    >
                      সবগুলো দেখুন
                    </button>
                  </div>
                  <div className="border border-line rounded-[14px] bg-ivory-surface divide-y divide-line">
                    {orders.slice(0, 3).map((ord) => (
                      <div
                        key={ord.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="font-semibold text-ink tabular-nums">
                            {ord.id}
                            <span className="mx-2 text-ink-subtle">·</span>
                            <span className="text-forest font-medium">
                              {orderStateLabelBn(ord.state)}
                            </span>
                          </div>
                          <div className="text-xs text-ink-muted">
                            {toBnDigits(ord.pieces.length)} টি পোশাক · প্রত্যাশিত তারিখ:{' '}
                            {formatDateBn(ord.requestedDate)}
                          </div>
                        </div>
                        <div className="text-sm sm:text-right">
                          <div className="font-semibold text-ink">
                            মোট <MoneyText minor={ord.totalMinor} />
                          </div>
                          <div className="text-xs text-ink-muted">
                            পরিশোধ <MoneyText minor={ord.paidMinor} /> · বকেয়া{' '}
                            <MoneyText minor={ord.dueMinor} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-6">
              {orders.length === 0 ? (
                <div className="border border-line rounded-[14px] bg-ivory-surface p-8 text-center text-sm text-ink-muted">
                  আপনার কোনো অর্ডার নেই।
                </div>
              ) : (
                orders.map((ord) => (
                  <article
                    key={ord.id}
                    className="border border-line rounded-[14px] bg-ivory-surface overflow-hidden"
                  >
                    <div className="p-5 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="font-display text-xl font-bold text-ink tabular-nums">
                          অর্ডার {ord.id}
                          <span className="mx-2 text-ink-subtle text-base font-normal">·</span>
                          <span className="text-base font-sans font-medium text-forest">
                            {orderStateLabelBn(ord.state)}
                          </span>
                        </div>
                        <p className="text-xs text-ink-muted mt-1">
                          তারিখ: {formatDateTimeDhaka(ord.createdAtUtc)} ·{' '}
                          {ord.deliveryMethod === 'pickup' ? 'দোকান থেকে সংগ্রহ' : 'ডেলিভারি'} · ডেমো রসিদ
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center justify-center gap-2 border border-line-strong px-3 min-h-[44px] rounded-[10px] text-xs font-medium text-ink hover:bg-ivory whitespace-nowrap cursor-pointer no-print"
                      >
                        <Printer className="w-4 h-4" aria-hidden="true" />
                        <span>অর্ডার স্লিপ প্রিন্ট</span>
                      </button>
                    </div>

                    <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="lg:col-span-2 space-y-3">
                        <h3 className="text-xs font-semibold text-ink-muted">পোশাকভিত্তিক অবস্থা</h3>
                        <div className="divide-y divide-line border border-line rounded-[10px] bg-ivory">
                          {ord.pieces.map((p) => (
                            <div
                              key={p.id}
                              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                            >
                              <div>
                                <div className="font-medium text-ink">
                                  {p.productNameBn} ({p.pieceNo})
                                </div>
                                <div className="text-xs text-ink-muted mt-0.5">
                                  সদস্য: {p.wearerNameBn} ·{' '}
                                  {p.fabricSource === 'customer'
                                    ? 'নিজস্ব কাপড়'
                                    : p.fabricNameBn ?? 'দোকানের কাপড়'}
                                  {p.custodyTag ? ` · ট্যাগ ${p.custodyTag}` : ''}
                                </div>
                              </div>
                              <div className="text-xs font-semibold text-forest whitespace-nowrap">
                                {pieceStatusLabelBn(p.status)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-4 text-sm">
                        <div className="space-y-1.5 border border-line rounded-[10px] p-4 bg-ivory">
                          <h3 className="text-xs font-semibold text-ink-muted mb-2">হিসাবের বিবরণ</h3>
                          <div className="flex justify-between">
                            <span className="text-ink-muted">মোট বিল</span>
                            <span className="font-semibold text-ink">
                              <MoneyText minor={ord.totalMinor} />
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-ink-muted">মোট পরিশোধ</span>
                            <span className="font-medium text-forest">
                              <MoneyText minor={ord.paidMinor} />
                            </span>
                          </div>
                          <div className="flex justify-between pt-2 border-t border-line">
                            <span className="font-semibold text-ink">বকেয়া</span>
                            <span className="font-bold text-ink">
                              <MoneyText minor={ord.dueMinor} />
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <h3 className="text-xs font-semibold text-ink-muted">পরিশোধের রসিদ</h3>
                          {ord.payments.length === 0 ? (
                            <p className="text-xs text-ink-muted">এখনো কোনো জমা নেই।</p>
                          ) : (
                            <ul className="space-y-2">
                              {ord.payments.map((pay) => (
                                <li
                                  key={pay.id}
                                  className="border border-line rounded-[10px] p-3 bg-ivory text-xs space-y-0.5"
                                >
                                  <div className="flex justify-between font-semibold text-ink">
                                    <span>{pay.receiptNo}</span>
                                    <MoneyText minor={pay.amountMinor} />
                                  </div>
                                  <div className="text-ink-muted">
                                    {pay.methodLabelBn} · {formatDateTimeDhaka(pay.createdAtUtc)}
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {tab === 'wearers' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div className="lg:col-span-2 space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">সদস্যদের তালিকা</h2>
                <div className="border border-line rounded-[14px] bg-ivory-surface divide-y divide-line">
                  {wearers.length === 0 ? (
                    <div className="p-6 text-sm text-ink-muted">কোনো সদস্য সংরক্ষিত নেই।</div>
                  ) : (
                    wearers.map((w) => (
                      <div key={w.id} className="p-4 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <div className="font-semibold text-ink">{w.displayName}</div>
                          <div className="text-xs text-ink-muted">{w.relationshipLabelBn}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOrderForWearer(w)}
                          className="text-xs font-medium text-forest hover:underline min-h-[44px] px-2 cursor-pointer"
                        >
                          অর্ডার করুন
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <form
                onSubmit={(e) => void handleAddWearer(e)}
                className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-4"
              >
                <h2 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
                  <Plus className="w-4 h-4 text-forest" aria-hidden="true" />
                  <span>নতুন সদস্য যোগ করুন</span>
                </h2>
                <div className="space-y-1.5">
                  <label htmlFor="wearer-name" className="block text-sm font-medium text-ink">
                    নাম
                  </label>
                  <input
                    id="wearer-name"
                    type="text"
                    aria-invalid={Boolean(wearerError) || undefined}
                    value={newWearerName}
                    onChange={(e) => {
                      setNewWearerName(e.target.value);
                      if (wearerError) setWearerError(null);
                    }}
                    placeholder="যেমন: আব্বু / বড় ভাই"
                    className={`w-full min-h-[44px] px-3 rounded-[10px] border bg-white text-sm text-ink ${
                      wearerError ? 'border-danger' : 'border-line-strong'
                    }`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="wearer-rel" className="block text-sm font-medium text-ink">
                    সম্পর্ক
                  </label>
                  <select
                    id="wearer-rel"
                    value={newWearerRel}
                    onChange={(e) =>
                      setNewWearerRel(e.target.value as 'family' | 'other' | 'self')
                    }
                    className="w-full min-h-[44px] px-3 rounded-[10px] border border-line-strong bg-white text-sm text-ink"
                  >
                    <option value="family">পরিবারের সদস্য</option>
                    <option value="self">নিজের জন্য</option>
                    <option value="other">অন্যান্য</option>
                  </select>
                </div>
                {wearerError && (
                  <p role="alert" className="text-xs text-danger font-medium">
                    {wearerError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={savingWearer}
                  className="w-full bg-forest hover:bg-forest-hover text-white min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer disabled:opacity-60"
                >
                  {savingWearer ? 'সংরক্ষণ হচ্ছে...' : 'সদস্য সংরক্ষণ করুন'}
                </button>
              </form>
            </div>
          )}

          {tab === 'measurements' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-semibold text-ink">মাপের খাতা</h2>
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    className="inline-flex border border-line-strong rounded-[10px] overflow-hidden"
                    role="group"
                    aria-label="মাপের একক"
                  >
                    <button
                      type="button"
                      aria-pressed={measureUnit === 'in'}
                      onClick={() => setMeasureUnit('in')}
                      className={`px-3.5 min-h-[40px] text-xs font-medium cursor-pointer ${
                        measureUnit === 'in' ? 'bg-forest text-white' : 'bg-white text-ink'
                      }`}
                    >
                      ইঞ্চি
                    </button>
                    <button
                      type="button"
                      aria-pressed={measureUnit === 'cm'}
                      onClick={() => setMeasureUnit('cm')}
                      className={`px-3.5 min-h-[40px] text-xs font-medium cursor-pointer ${
                        measureUnit === 'cm' ? 'bg-forest text-white' : 'bg-white text-ink'
                      }`}
                    >
                      সেমি
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/measurement-guide')}
                    className="inline-flex items-center gap-1.5 text-sm text-forest font-medium hover:underline cursor-pointer"
                  >
                    <Ruler className="w-4 h-4" aria-hidden="true" />
                    <span>মাপের নির্দেশিকা</span>
                  </button>
                </div>
              </div>

              {measurements.length === 0 ? (
                <div className="border border-line rounded-[14px] bg-ivory-surface p-8 text-center text-sm text-ink-muted">
                  {ACCOUNT_MEASUREMENT_NOTE_BN}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {measurements.map((m) => {
                    const wName = wearers.find((w) => w.id === m.wearerId)?.displayName ?? 'সদস্য';
                    return (
                      <article
                        key={m.id}
                        className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold text-ink">
                              {wName} · {garmentCategoryLabelBn(m.garment)} · সংস্করণ{' '}
                              {toBnDigits(m.revision)}
                            </div>
                            <div className="text-xs text-ink-muted mt-0.5">
                              {m.status === 'Verified' ? 'দোকান কর্তৃক যাচাইকৃত' : 'যাচাই অপেক্ষমাণ'}{' '}
                              · মাপক: {m.measuredBy}
                            </div>
                          </div>
                          <span className="text-xs text-forest font-medium">
                            {measureUnit === 'in' ? 'ইঞ্চি' : 'সেমি'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line text-xs tabular-nums">
                          {Object.values(m.values).map((v) => (
                            <div
                              key={v.code}
                              className="flex justify-between gap-2 bg-ivory px-3 py-2 rounded-[8px]"
                            >
                              <span className="text-ink-muted">
                                {getDimensionLabel(m.garment, v.code)}
                              </span>
                              <span className="font-semibold text-ink">
                                {formatNumberBn(fromMm(v.canonicalMm, measureUnit), 2)}{' '}
                                {measureUnit === 'in' ? 'ইঞ্চি' : 'সেমি'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'profile' && (
            <div className="max-w-[640px] border border-line rounded-[14px] bg-ivory-surface p-6 space-y-5 text-sm">
              <div className="space-y-1">
                <div className="text-xs text-ink-muted">গ্রাহকের নাম</div>
                <div className="font-semibold text-base text-ink">{session.displayName}</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-ink-muted">মোবাইল নম্বর (সুরক্ষিত)</div>
                <div className="font-semibold text-base text-ink">
                  {session.mobileMasked ?? 'সংরক্ষিত নয়'}
                </div>
              </div>
              <div className="pt-4 border-t border-line text-xs text-ink-muted leading-relaxed">
                এটি ডেমো অ্যাকাউন্ট। অন্য গ্রাহকের তথ্য ও অর্ডার সম্পূর্ণ বিচ্ছিন্ন রাখা হয়েছে।
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="border border-forest text-forest bg-white hover:bg-forest-soft px-4 min-h-[44px] rounded-[10px] font-medium whitespace-nowrap cursor-pointer"
                >
                  অন্য ভূমিকা পরীক্ষা করুন
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="bg-ink hover:bg-ink/90 text-white px-4 min-h-[44px] rounded-[10px] font-medium whitespace-nowrap cursor-pointer"
                >
                  বের হয়ে যান
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <DemoNotice />
    </div>
  );
}
