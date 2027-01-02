import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, LogOut, Plus, Printer, ReceiptText, RotateCw, Ruler } from 'lucide-react';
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
  Address,
  GarmentCategory,
  MeasurementRecord,
  MeasurementTemplate,
  MeasurementUnit,
  OrderRecord,
  PaymentEntry,
  Wearer,
} from '../../domain/types';
import { tailorService } from '../../services';
import { SaveAddressInput } from '../../services/contracts';
import { useApp } from '../../state/AppContext';
import { DemoNotice, MoneyText } from '../DesignPrimitives';
import { CustomInput, CustomSelect, sanitizeTextInput } from '../forms';
import { AddressManagerSection } from './AddressManagerSection';
import { CustomerServerPanel } from './CustomerServerPanel';
import { CustomerCommercePanel } from '../commerce/CustomerCommercePanel';
import { AppSettingsPanel } from '../pwa/AppSettingsPanel';
import { MoneyReceiptModal } from './MoneyReceiptModal';
import { OrderDetailDrawer } from './OrderDetailDrawer';
import { RoleOverviewStrip } from '../demo/RoleOverviewStrip';
import {
  ACCOUNT_MEASUREMENT_NOTE_BN,
  WEARER_RELATIONSHIP_OPTIONS,
  garmentCategoryLabelBn,
  groupMeasurementsByWearerAndGarment,
  summarizeCustomerOrders,
  validateNewWearerName,
} from './accountHelpers';

type AccountTab = 'summary' | 'orders' | 'wearers' | 'measurements' | 'addresses' | 'profile';

/**
 * বসুন্ধরা টেইলার্স — ০৬-অ্যাকাউন্ট / গ্রাহক ড্যাশবোর্ড (/account)
 * বিভাগ: সারাংশ, আমার অর্ডার, সদস্য, মাপের খাতা, ঠিকানা ও প্রোফাইল।
 * গ্রাহক ১ ও গ্রাহক ২-এর তথ্য সম্পূর্ণ বিচ্ছিন্ন; UI থেকে সরাসরি fetch/localStorage নিষিদ্ধ।
 */
export function AccountPageSection() {
  const { session, navigate, logout, setDraft, showToast } = useApp();
  const [tab, setTab] = useState<AccountTab>('summary');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [wearers, setWearers] = useState<Wearer[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [measurements, setMeasurements] = useState<MeasurementRecord[]>([]);
  const [templates, setTemplates] = useState<Partial<Record<GarmentCategory, MeasurementTemplate>>>({});
  const [designLabels, setDesignLabels] = useState<
    Record<string, { groupLabelBn: string; labelBn: string }>
  >({});
  const [measureUnit, setMeasureUnit] = useState<MeasurementUnit>('in');
  const [measurementWearerFilter, setMeasurementWearerFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [newWearerName, setNewWearerName] = useState('');
  const [newWearerRel, setNewWearerRel] = useState<'family' | 'other' | 'self'>('family');
  const [wearerError, setWearerError] = useState<string | null>(null);
  const [savingWearer, setSavingWearer] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [receiptState, setReceiptState] = useState<{
    order: OrderRecord;
    payment: PaymentEntry | null;
  } | null>(null);

  const drawerReturnFocusRef = useRef<HTMLElement | null>(null);
  const receiptReturnFocusRef = useRef<HTMLElement | null>(null);
  const loadSeq = useRef(0);

  const loadData = useCallback(async () => {
    if (session.role !== 'customer') return;
    const seq = (loadSeq.current += 1);
    setLoading(true);
    setLoadError(null);
    try {
      const [ord, wr, addr, ms, designOpts, panjabiTpl, jubbaTpl, pajamaTpl] = await Promise.all([
        tailorService.listMyOrders(),
        tailorService.listWearers(),
        tailorService.listAddresses(),
        tailorService.listMeasurements(),
        tailorService.getDesignOptions(),
        tailorService.getMeasurementTemplate('panjabi'),
        tailorService.getMeasurementTemplate('jubba'),
        tailorService.getMeasurementTemplate('pajama'),
      ]);
      if (loadSeq.current !== seq) return;
      const optMap: Record<string, { groupLabelBn: string; labelBn: string }> = {};
      for (const opt of designOpts) {
        optMap[opt.id] = { groupLabelBn: opt.groupLabelBn, labelBn: opt.labelBn };
      }
      setOrders(ord);
      setWearers(wr);
      setAddresses(addr);
      setMeasurements(ms);
      setDesignLabels(optMap);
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
    setSelectedOrder(null);
    setReceiptState(null);
    setMeasurementWearerFilter('all');
    void loadData();
  }, [loadData, session.customerId]);

  const summary = useMemo(() => summarizeCustomerOrders(orders), [orders]);

  const measurementFilterOptions = useMemo(
    () => [
      { value: 'all', labelBn: 'সব সদস্য' },
      ...wearers.map((w) => ({
        value: w.id,
        labelBn: w.displayName,
        descriptionBn: w.relationshipLabelBn,
      })),
    ],
    [wearers],
  );

  const measurementGroups = useMemo(
    () => groupMeasurementsByWearerAndGarment(measurements, measurementWearerFilter),
    [measurements, measurementWearerFilter],
  );

  const getDimensionLabel = (garment: GarmentCategory, code: string): string => {
    return templates[garment]?.dimensions.find((d) => d.code === code)?.labelBn ?? code;
  };

  const openOrderDetail = (ord: OrderRecord, triggerEl: HTMLElement | null) => {
    drawerReturnFocusRef.current = triggerEl;
    setSelectedOrder(ord);
  };

  const openMoneyReceipt = (
    ord: OrderRecord,
    payment: PaymentEntry | null,
    triggerEl?: HTMLElement | null,
  ) => {
    if (triggerEl) {
      receiptReturnFocusRef.current = triggerEl;
    } else if (document.activeElement instanceof HTMLElement) {
      receiptReturnFocusRef.current = document.activeElement;
    }
    setReceiptState({ order: ord, payment });
  };

  if (session.role !== 'customer') {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-10 py-16 text-center space-y-5">
        <h1 className="font-display text-3xl font-bold text-ink">গ্রাহক অ্যাকাউন্ট</h1>
        <p className="text-sm text-ink-muted max-w-md mx-auto">
          আপনার অর্ডার, সদস্যদের তালিকা, মাপের ইতিহাস ও ডেলিভারি ঠিকানা দেখতে গ্রাহক হিসেবে প্রবেশ করুন।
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
    const cleaned = sanitizeTextInput(newWearerName, { maxLength: 80 });
    const check = validateNewWearerName(cleaned);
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

  const handleSaveAddress = async (input: SaveAddressInput) => {
    await tailorService.saveAddress(input);
    await loadData();
    showToast(input.id ? 'ঠিকানা হালনাগাদ করা হয়েছে' : 'নতুন ঠিকানা সংরক্ষণ করা হয়েছে');
  };

  const handleDeleteAddress = async (addressId: string) => {
    await tailorService.deleteAddress(addressId);
    await loadData();
    showToast('ঠিকানা মুছে ফেলা হয়েছে');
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
    { id: 'addresses', labelBn: 'ঠিকানা' },
    { id: 'profile', labelBn: 'প্রোফাইল' },
  ];

  const isReceiptOpen = Boolean(receiptState);

  return (
    <>
      <div
        className={`max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8 ${
          isReceiptOpen ? 'no-print' : ''
        }`}
      >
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
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4" aria-busy="true">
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
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                  <div className="border border-line rounded-[14px] bg-ivory-surface p-3.5 sm:p-5">
                    <div className="text-xs text-ink-muted">মোট অর্ডার</div>
                    <div className="font-display text-2xl sm:text-3xl font-bold text-ink mt-1 tabular-nums">
                      {toBnDigits(summary.totalOrders)}
                    </div>
                  </div>
                  <div className="border border-line rounded-[14px] bg-ivory-surface p-3.5 sm:p-5">
                    <div className="text-xs text-ink-muted">মোট পোশাক</div>
                    <div className="font-display text-2xl sm:text-3xl font-bold text-ink mt-1 tabular-nums">
                      {toBnDigits(summary.totalPieces)}
                    </div>
                  </div>
                  <div className="border border-line rounded-[14px] bg-ivory-surface p-3.5 sm:p-5">
                    <div className="text-xs text-ink-muted">মোট পরিশোধ</div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-forest mt-1.5 sm:mt-2">
                      <MoneyText minor={summary.totalPaidMinor} />
                    </div>
                  </div>
                  <div className="border border-line rounded-[14px] bg-ivory-surface p-3.5 sm:p-5">
                    <div className="text-xs text-ink-muted">মোট বকেয়া</div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-ink mt-1.5 sm:mt-2">
                      <MoneyText minor={summary.totalDueMinor} />
                    </div>
                  </div>
                </div>

                <RoleOverviewStrip variant="customer" />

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
                          className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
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
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3 md:text-right">
                            <div className="text-sm">
                              <div className="font-semibold text-ink">
                                মোট <MoneyText minor={ord.totalMinor} />
                              </div>
                              <div className="text-xs text-ink-muted">
                                পরিশোধ <MoneyText minor={ord.paidMinor} /> · বকেয়া{' '}
                                <MoneyText minor={ord.dueMinor} />
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2 no-print">
                              <button
                                type="button"
                                onClick={(e) => openOrderDetail(ord, e.currentTarget)}
                                className="inline-flex items-center gap-1.5 border border-forest text-forest bg-white hover:bg-forest-soft px-3 min-h-[40px] rounded-[10px] text-xs font-medium whitespace-nowrap cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>বিস্তারিত</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => openMoneyReceipt(ord, null, e.currentTarget)}
                                className="inline-flex items-center gap-1.5 border border-line-strong text-ink bg-white hover:bg-forest-soft px-3 min-h-[40px] rounded-[10px] text-xs font-medium whitespace-nowrap cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>রসিদ</span>
                              </button>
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
                        <div className="flex flex-wrap gap-2 no-print">
                          <button
                            type="button"
                            onClick={(e) => openOrderDetail(ord, e.currentTarget)}
                            className="inline-flex items-center justify-center gap-1.5 border border-forest text-forest bg-white hover:bg-forest-soft px-3 min-h-[44px] rounded-[10px] text-xs font-medium whitespace-nowrap cursor-pointer"
                          >
                            <Eye className="w-4 h-4" aria-hidden="true" />
                            <span>বিস্তারিত দেখুন</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => openMoneyReceipt(ord, null, e.currentTarget)}
                            className="inline-flex items-center justify-center gap-2 border border-line-strong bg-white px-3 min-h-[44px] rounded-[10px] text-xs font-medium text-ink hover:bg-forest-soft whitespace-nowrap cursor-pointer"
                          >
                            <Printer className="w-4 h-4" aria-hidden="true" />
                            <span>অর্ডার স্লিপ প্রিন্ট</span>
                          </button>
                        </div>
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
                                    className="border border-line rounded-[10px] p-3 bg-ivory text-xs space-y-2"
                                  >
                                    <div>
                                      <div className="flex justify-between font-semibold text-ink">
                                        <span>{pay.receiptNo}</span>
                                        <MoneyText minor={pay.amountMinor} />
                                      </div>
                                      <div className="text-ink-muted mt-0.5">
                                        {pay.methodLabelBn} · {formatDateTimeDhaka(pay.createdAtUtc)}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={(e) => openMoneyReceipt(ord, pay, e.currentTarget)}
                                      className="inline-flex items-center gap-1.5 text-xs font-medium text-forest hover:underline cursor-pointer no-print"
                                    >
                                      <ReceiptText className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>অর্থ রসিদ দেখুন ও প্রিন্ট</span>
                                    </button>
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
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-6 items-start">
                <div className="md:col-span-7 xl:col-span-8 space-y-3">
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
                  noValidate
                  className="md:col-span-5 xl:col-span-4 border border-line rounded-[14px] bg-ivory-surface p-5 space-y-4"
                >
                  <h2 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
                    <Plus className="w-4 h-4 text-forest" aria-hidden="true" />
                    <span>নতুন সদস্য যোগ করুন</span>
                  </h2>
                  <CustomInput
                    id="wearer-name"
                    label="নাম"
                    required
                    clearable
                    value={newWearerName}
                    error={wearerError}
                    placeholder="যেমন: আব্বু / বড় ভাই"
                    onValueChange={(next) => {
                      setNewWearerName(next);
                      if (wearerError) setWearerError(null);
                    }}
                  />
                  <CustomSelect
                    id="wearer-rel"
                    label="সম্পর্ক"
                    required
                    value={newWearerRel}
                    options={WEARER_RELATIONSHIP_OPTIONS}
                    onChange={(next) => setNewWearerRel(next as 'family' | 'other' | 'self')}
                  />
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
              <div className="space-y-5">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-xl font-semibold text-ink">মাপের খাতা ও ইতিহাস</h2>
                    <p className="text-xs text-ink-muted">
                      সর্বশেষ সংস্করণ সবার আগে দেখানো হয়। মাপ দেওয়ার অনুমোদিত পথ কেবল অনলাইনে নিজে বা দোকানে এসে।
                    </p>
                  </div>
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="w-full sm:w-[220px]">
                      <CustomSelect
                        id="measurement-wearer-filter"
                        label="সদস্য অনুযায়ী ছাঁকুন"
                        value={measurementWearerFilter}
                        options={measurementFilterOptions}
                        onChange={(next) => setMeasurementWearerFilter(next)}
                      />
                    </div>
                    <div
                      className="inline-flex border border-line-strong rounded-[10px] overflow-hidden"
                      role="group"
                      aria-label="মাপের একক"
                    >
                      <button
                        type="button"
                        aria-pressed={measureUnit === 'in'}
                        onClick={() => setMeasureUnit('in')}
                        className={`px-3.5 min-h-[44px] text-xs font-medium cursor-pointer ${
                          measureUnit === 'in' ? 'bg-forest text-white' : 'bg-white text-ink'
                        }`}
                      >
                        ইঞ্চি
                      </button>
                      <button
                        type="button"
                        aria-pressed={measureUnit === 'cm'}
                        onClick={() => setMeasureUnit('cm')}
                        className={`px-3.5 min-h-[44px] text-xs font-medium cursor-pointer ${
                          measureUnit === 'cm' ? 'bg-forest text-white' : 'bg-white text-ink'
                        }`}
                      >
                        সেমি
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/measurement-guide')}
                      className="inline-flex items-center gap-1.5 min-h-[44px] text-sm text-forest font-medium hover:underline cursor-pointer"
                    >
                      <Ruler className="w-4 h-4" aria-hidden="true" />
                      <span>মাপের নির্দেশিকা</span>
                    </button>
                  </div>
                </div>

                {measurementGroups.length === 0 ? (
                  <div className="border border-line rounded-[14px] bg-ivory-surface p-8 text-center text-sm text-ink-muted">
                    {measurementWearerFilter !== 'all'
                      ? 'নির্বাচিত সদস্যের জন্য এখনো কোনো মাপ সংরক্ষিত নেই।'
                      : ACCOUNT_MEASUREMENT_NOTE_BN}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {measurementGroups.map((group) => {
                      const wName = wearers.find((w) => w.id === group.wearerId)?.displayName ?? 'সদস্য';
                      return (
                        <section key={group.key} className="space-y-3">
                          <h3 className="font-display text-lg font-semibold text-ink">
                            {wName} · {garmentCategoryLabelBn(group.garment)}{' '}
                            <span className="font-sans text-xs font-normal text-ink-muted">
                              ({toBnDigits(group.records.length)} টি সংস্করণ)
                            </span>
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {group.records.map((m) => {
                              const isLatest = m.revision === group.latestRevision;
                              return (
                                <article
                                  key={m.id}
                                  className={`border rounded-[14px] bg-ivory-surface p-5 space-y-3 ${
                                    isLatest ? 'border-forest' : 'border-line'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <div className="font-semibold text-ink">
                                        সংস্করণ {toBnDigits(m.revision)}{' '}
                                        <span
                                          className={`text-xs font-medium ml-1 ${
                                            isLatest ? 'text-forest' : 'text-ink-muted'
                                          }`}
                                        >
                                          ({isLatest ? 'সর্বশেষ' : 'পূর্বের ইতিহাস'})
                                        </span>
                                      </div>
                                      <div className="text-xs text-ink-muted mt-0.5">
                                        {m.status === 'Verified'
                                          ? 'দোকান কর্তৃক যাচাইকৃত'
                                          : 'যাচাই অপেক্ষমাণ'}{' '}
                                        · মাপক: {m.measuredBy} · {formatDateTimeDhaka(m.createdAtUtc)}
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
                        </section>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === 'addresses' && (
              <AddressManagerSection
                addresses={addresses}
                onSave={handleSaveAddress}
                onDelete={handleDeleteAddress}
              />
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
                <div className="space-y-1">
                  <div className="text-xs text-ink-muted">সংরক্ষিত ডেলিভারি ঠিকানা</div>
                  <div className="font-medium text-ink">
                    {toBnDigits(addresses.length)} টি ঠিকানা{' '}
                    <button
                      type="button"
                      onClick={() => setTab('addresses')}
                      className="text-forest underline ml-2 cursor-pointer"
                    >
                      ব্যবস্থাপনা করুন
                    </button>
                  </div>
                </div>
                <div className="pt-4 border-t border-line text-xs text-ink-muted leading-relaxed">
                  এটি ডেমো অ্যাকাউন্ট। অন্য গ্রাহকের তথ্য, ঠিকানা ও অর্ডার সম্পূর্ণ বিচ্ছিন্ন রাখা হয়েছে।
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

        <CustomerServerPanel />
        <CustomerCommercePanel />
        <AppSettingsPanel />

        <DemoNotice />
      </div>

      <OrderDetailDrawer
        order={selectedOrder}
        designLabels={designLabels}
        onClose={() => setSelectedOrder(null)}
        onOpenReceipt={(ord, pay) => openMoneyReceipt(ord, pay)}
        returnFocusRef={drawerReturnFocusRef}
      />

      <MoneyReceiptModal
        order={receiptState?.order ?? null}
        payment={receiptState?.payment ?? null}
        onClose={() => setReceiptState(null)}
        returnFocusRef={receiptReturnFocusRef}
      />
    </>
  );
}
