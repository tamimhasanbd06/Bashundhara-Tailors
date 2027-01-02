'use client';

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileText, LogOut, ReceiptText, RotateCcw, RotateCw } from 'lucide-react';
import {
  formatDateTimeDhaka,
  formatNumberBn,
  orderStateLabelBn,
  paymentMethodLabelBn,
  pieceStatusLabelBn,
  toBnDigits,
} from '../../domain/format';
import {
  CustodyItem,
  DeskSummary,
  Fabric,
  MeasurementRecord,
  OrderRecord,
  OrderState,
  PaymentEntry,
  PaymentMethod,
  PieceStatus,
  RollRecord,
  SupplierRecord,
} from '../../domain/types';
import { tailorService } from '../../services';
import {
  AdjustRollStockInput,
  CreateRollInput,
  RecordCustodyInput,
  ReturnCustodyInput,
} from '../../services/contracts';
import { useApp } from '../../state/AppContext';
import { DemoNotice, MoneyText } from '../DesignPrimitives';
import { CustomInput, CustomSelect, sanitizeTextInput } from '../forms';
import { DeskPrintModal } from './DeskPrintModal';
import { InventoryFormsPanel } from './InventoryFormsPanel';
import { MeasurementVerifyPanel } from './MeasurementVerifyPanel';
import { RoleOverviewStrip } from '../demo/RoleOverviewStrip';
import {
  DESK_ORDER_STATE_FILTERS,
  PAYMENT_METHODS,
  PIECE_STATUS_OPTIONS,
  computeAvailableRollYards,
  computeCustodyRemainingYards,
  filterDeskOrders,
  getDeskPermissions,
  getPieceMeasurementModeNoteBn,
  validatePaymentInput,
} from './deskHelpers';

type DeskTab = 'summary' | 'orders' | 'measurements' | 'inventory';

/**
 * বসুন্ধরা টেইলার্স — ০৭-ডেস্ক / কর্মী ও দপ্তর প্যানেল (/desk)
 * বিভাগ: সারাংশ, অর্ডার ও কাজ (কার্যপত্র/অর্থ রসিদ প্রিন্টসহ), মাপ যাচাই প্যানেল, মজুত ও হেফাজত ফর্ম।
 * RBAC অনুযায়ী ক্রয়দর, সরবরাহকারী, মাপ যাচাই, হেফাজত, রোল ও টাকা গ্রহণের ফর্ম নিয়ন্ত্রিত।
 * UI থেকে সরাসরি fetch বা localStorage নিষিদ্ধ; কেবল tailorService পোর্ট ব্যবহৃত।
 */
export function DeskPageSection() {
  const { session, navigate, logout, resetDemo, showToast } = useApp();
  const [tab, setTab] = useState<DeskTab>('summary');
  const [summary, setSummary] = useState<DeskSummary | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [measurements, setMeasurements] = useState<MeasurementRecord[]>([]);
  const [dimensionLabels, setDimensionLabels] = useState<Record<string, string>>({});
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [rolls, setRolls] = useState<RollRecord[]>([]);
  const [custody, setCustody] = useState<CustodyItem[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deskError, setDeskError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [orderQuery, setOrderQuery] = useState('');
  const [orderStateFilter, setOrderStateFilter] = useState<OrderState | 'ALL'>('ALL');

  const [payOrderId, setPayOrderId] = useState<string>('');
  const [payAmount, setPayAmount] = useState<string>('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [payRef, setPayRef] = useState<string>('');
  const [payError, setPayError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const [updatingPieceId, setUpdatingPieceId] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const [printState, setPrintState] = useState<{
    mode: 'job-card' | 'receipt';
    order: OrderRecord;
    payment: PaymentEntry | null;
  } | null>(null);
  const printReturnFocusRef = useRef<HTMLElement | null>(null);
  const loadSeq = useRef(0);

  const permissions = useMemo(() => getDeskPermissions(session.role), [session.role]);

  const loadDesk = useCallback(async () => {
    if (!permissions.isStaff) return;
    const seq = (loadSeq.current += 1);
    setLoading(true);
    setDeskError(null);
    try {
      const [sum, ord, ms, fab, rl, cu, pTpl, jTpl, pjTpl] = await Promise.all([
        tailorService.getDeskSummary(),
        tailorService.listAllOrders(),
        tailorService.listMeasurements(),
        tailorService.listFabrics(),
        tailorService.listRolls(),
        tailorService.listCustody(),
        tailorService.getMeasurementTemplate('panjabi'),
        tailorService.getMeasurementTemplate('jubba'),
        tailorService.getMeasurementTemplate('pajama'),
      ]);
      let sup: SupplierRecord[] = [];
      if (permissions.canSeeSuppliers) {
        sup = await tailorService.listSuppliers();
      }
      if (loadSeq.current !== seq) return;
      const labelMap: Record<string, string> = {};
      for (const tpl of [pTpl, jTpl, pjTpl]) {
        for (const dim of tpl.dimensions) {
          labelMap[dim.code] = dim.labelBn;
        }
      }
      setSummary(sum);
      setOrders(ord);
      setMeasurements(ms);
      setDimensionLabels(labelMap);
      setFabrics(fab);
      setRolls(rl);
      setCustody(cu);
      setSuppliers(sup);
      setPayOrderId((prev) => {
        if (prev && ord.some((o) => o.id === prev)) return prev;
        const firstDue = ord.find((o) => o.dueMinor > 0) ?? ord[0];
        return firstDue?.id ?? '';
      });
    } catch (err) {
      if (loadSeq.current !== seq) return;
      setDeskError(err instanceof Error ? err.message : 'দপ্তর তথ্য লোড করা যায়নি');
    } finally {
      if (loadSeq.current === seq) {
        setLoading(false);
      }
    }
  }, [permissions.canSeeSuppliers, permissions.isStaff]);

  useEffect(() => {
    void loadDesk();
  }, [loadDesk, session.role]);

  const filteredOrders = useMemo(
    () => filterDeskOrders(orders, orderQuery, orderStateFilter),
    [orders, orderQuery, orderStateFilter],
  );

  const selectedPayOrder = useMemo(
    () => orders.find((o) => o.id === payOrderId),
    [orders, payOrderId],
  );

  const stateFilterOptions = useMemo(
    () =>
      DESK_ORDER_STATE_FILTERS.map((st) => ({
        value: st,
        labelBn: st === 'ALL' ? 'সব অবস্থা' : orderStateLabelBn(st),
      })),
    [],
  );

  const pieceStatusOptions = useMemo(
    () =>
      PIECE_STATUS_OPTIONS.map((st) => ({
        value: st,
        labelBn: pieceStatusLabelBn(st),
      })),
    [],
  );

  const payOrderOptions = useMemo(
    () =>
      orders.map((ord) => ({
        value: ord.id,
        labelBn: `${ord.id} — ${ord.customerNameBn}`,
      })),
    [orders],
  );

  const payMethodOptions = useMemo(
    () =>
      PAYMENT_METHODS.map((m) => ({
        value: m,
        labelBn: paymentMethodLabelBn(m),
      })),
    [],
  );

  const openPrint = (
    mode: 'job-card' | 'receipt',
    order: OrderRecord,
    payment: PaymentEntry | null,
    triggerEl: HTMLElement | null,
  ) => {
    printReturnFocusRef.current = triggerEl;
    setPrintState({ mode, order, payment });
  };

  if (!permissions.isStaff) {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-10 py-16 text-center space-y-5">
        <h1 className="font-display text-3xl font-bold text-ink">দপ্তর প্যানেল সংরক্ষিত</h1>
        <p className="text-sm text-ink-muted max-w-md mx-auto">
          এই প্যানেলটি শুধু অনুমোদিত কর্মীদের জন্য। ডেমোতে কর্মী ভূমিকা নির্বাচন করে প্রবেশ করুন।
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/login?next=/desk')}
            className="bg-forest hover:bg-forest-hover text-white px-6 min-h-[48px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            ভূমিকা নির্বাচন করুন
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="border border-line-strong text-ink bg-ivory-surface hover:bg-forest-soft px-6 min-h-[48px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            হোমপেইজে ফিরুন
          </button>
        </div>
        <DemoNotice />
      </div>
    );
  }

  const handleAdvancePiece = async (orderId: string, pieceId: string, nextStatus: PieceStatus) => {
    if (updatingPieceId) return;
    setUpdatingPieceId(pieceId);
    setActionError(null);
    try {
      await tailorService.advancePieceStatus(orderId, pieceId, nextStatus);
      await loadDesk();
      showToast(`পোশাকের অবস্থা “${pieceStatusLabelBn(nextStatus)}” হিসেবে হালনাগাদ হয়েছে`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'অবস্থা পরিবর্তন করা যায়নি');
    } finally {
      setUpdatingPieceId(null);
    }
  };

  const handleVerifyPiece = async (orderId: string, pieceId: string, note: string) => {
    await tailorService.verifyPieceMeasurement({ orderId, pieceId, note });
    await loadDesk();
    showToast('মাপ যাচাই সম্পন্ন হয়েছে');
  };

  const handleRecordCustody = async (input: RecordCustodyInput) => {
    await tailorService.recordCustodyItem(input);
    await loadDesk();
    showToast('গ্রাহকের কাপড় হেফাজত খাতায় যুক্ত হয়েছে');
  };

  const handleReturnCustody = async (input: ReturnCustodyInput) => {
    await tailorService.returnCustodyRemainder(input);
    await loadDesk();
    showToast('অবশিষ্ট কাপড়ের ফেরত ও অপচয় হালনাগাদ হয়েছে');
  };

  const handleCreateRoll = async (input: CreateRollInput) => {
    await tailorService.createRoll(input);
    await loadDesk();
    showToast('নতুন কাপড়ের রোল মজুতে যুক্ত হয়েছে');
  };

  const handleAdjustRoll = async (input: AdjustRollStockInput) => {
    await tailorService.adjustRollStock(input);
    await loadDesk();
    showToast('রোলের স্টক সমন্বয় সম্পন্ন হয়েছে');
  };

  const handleRecordPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (paying) return;
    setPayError(null);
    setActionError(null);
    const check = validatePaymentInput({
      orderId: payOrderId,
      amountText: payAmount,
      dueMinor: selectedPayOrder ? selectedPayOrder.dueMinor : null,
    });
    if (!check.valid) {
      setPayError(check.error);
      return;
    }

    setPaying(true);
    try {
      const updated = await tailorService.recordPayment({
        orderId: payOrderId,
        amountMinor: check.amountMinor,
        method: payMethod,
        reference: sanitizeTextInput(payRef, { maxLength: 60 }),
      });
      setPayAmount('');
      setPayRef('');
      await loadDesk();
      showToast('জমা ও রসিদ সফলভাবে নথিভুক্ত হয়েছে (ডেমো)');
      const latestPayment = updated.payments[updated.payments.length - 1] ?? null;
      if (latestPayment) {
        setPrintState({ mode: 'receipt', order: updated, payment: latestPayment });
      }
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'টাকা গ্রহণ করা যায়নি');
    } finally {
      setPaying(false);
    }
  };

  const handleReset = async () => {
    if (resetting) return;
    setResetting(true);
    setActionError(null);
    try {
      await resetDemo();
      setPayOrderId('');
      setPayAmount('');
      setPayRef('');
      setOrderQuery('');
      setOrderStateFilter('ALL');
      setPrintState(null);
      await loadDesk();
      showToast('নমুনা তথ্য প্রাথমিক অবস্থায় রিসেট হয়েছে');
    } catch {
      setActionError('রিসেট করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setResetting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      showToast('দপ্তর প্যানেল থেকে বের হয়েছেন');
    } catch {
      setActionError('বের হতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    }
  };

  const tabs: { id: DeskTab; labelBn: string }[] = [
    { id: 'summary', labelBn: 'সারাংশ' },
    { id: 'orders', labelBn: 'অর্ডার ও কাজ' },
    { id: 'measurements', labelBn: 'মাপ যাচাই' },
    { id: 'inventory', labelBn: 'মজুত ও হেফাজত' },
  ];

  const isPrintOpen = Boolean(printState);

  return (
    <>
      <div
        className={`max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8 ${
          isPrintOpen ? 'no-print' : ''
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-6">
          <div>
            <p className="text-xs text-forest font-medium mb-1">
              দপ্তর প্যানেল · ডেমো সংস্করণ · ভূমিকা: {session.roleLabelBn}
            </p>
            <h1 className="font-display text-3xl font-bold text-ink">{session.displayName}</h1>
          </div>
          <div className="flex flex-wrap gap-2 no-print">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="border border-line-strong bg-ivory-surface text-ink px-4 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap hover:border-forest cursor-pointer"
            >
              ভূমিকা বদলান
            </button>
            <button
              type="button"
              disabled={resetting}
              onClick={() => void handleReset()}
              className="inline-flex items-center gap-2 border border-line-strong bg-ivory-surface text-ink px-4 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap hover:border-forest cursor-pointer disabled:opacity-60"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>{resetting ? 'রিসেট হচ্ছে...' : 'রিসেট'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-2 bg-ink hover:bg-ink/90 text-white px-4 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>বের হয়ে যান</span>
            </button>
          </div>
        </div>

        {actionError && (
          <div
            role="alert"
            className="border border-danger/40 bg-danger-soft text-danger rounded-[10px] p-4 text-sm"
          >
            {actionError}
          </div>
        )}

        <div
          className="flex overflow-x-auto gap-1 border-b border-line no-print"
          role="tablist"
          aria-label="দপ্তর বিভাগ"
        >
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                id={`desk-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`desk-panel-${item.id}`}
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

        {deskError ? (
          <div
            role="alert"
            className="py-12 px-6 text-center border border-danger/40 rounded-[14px] bg-danger-soft space-y-3"
          >
            <p className="text-sm font-medium text-danger">{deskError}</p>
            <button
              type="button"
              onClick={() => void loadDesk()}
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
          <div id={`desk-panel-${tab}`} role="tabpanel" aria-labelledby={`desk-tab-${tab}`}>
            {tab === 'summary' && summary && (
              <div className="space-y-8">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                  <div className="border border-line rounded-[14px] bg-ivory-surface p-5">
                    <div className="text-xs text-ink-muted">মোট বিক্রি (অর্ডার)</div>
                    <div className="font-display text-2xl font-bold text-ink mt-2">
                      <MoneyText minor={summary.totalSalesMinor} />
                    </div>
                  </div>
                  <div className="border border-line rounded-[14px] bg-ivory-surface p-5">
                    <div className="text-xs text-ink-muted">নগদ আদায়</div>
                    <div className="font-display text-2xl font-bold text-forest mt-2">
                      <MoneyText minor={summary.cashCollectedMinor} />
                    </div>
                  </div>
                  <div className="border border-line rounded-[14px] bg-ivory-surface p-5">
                    <div className="text-xs text-ink-muted">অনলাইন / ওয়ালেট আদায়</div>
                    <div className="font-display text-2xl font-bold text-forest mt-2">
                      <MoneyText minor={summary.onlineCollectedMinor} />
                    </div>
                  </div>
                  <div className="border border-line rounded-[14px] bg-ivory-surface p-5">
                    <div className="text-xs text-ink-muted">মোট বকেয়া</div>
                    <div className="font-display text-2xl font-bold text-ink mt-2">
                      <MoneyText minor={summary.totalDueMinor} />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="border border-line rounded-[14px] bg-ivory p-4">
                    <div className="text-xs text-ink-muted">নতুন অনুরোধ</div>
                    <div className="font-display text-2xl font-bold text-ink mt-1 tabular-nums">
                      {toBnDigits(summary.newOrders)}
                    </div>
                  </div>
                  <div className="border border-line rounded-[14px] bg-ivory p-4">
                    <div className="text-xs text-ink-muted">মাপ বাকি</div>
                    <div className="font-display text-2xl font-bold text-ink mt-1 tabular-nums">
                      {toBnDigits(summary.pendingMeasurement)}
                    </div>
                  </div>
                  <div className="border border-line rounded-[14px] bg-ivory p-4">
                    <div className="text-xs text-ink-muted">ট্রায়াল</div>
                    <div className="font-display text-2xl font-bold text-ink mt-1 tabular-nums">
                      {toBnDigits(summary.todaysTrials)}
                    </div>
                  </div>
                  <div className="border border-line rounded-[14px] bg-ivory p-4">
                    <div className="text-xs text-ink-muted">প্রস্তুত হস্তান্তর</div>
                    <div className="font-display text-2xl font-bold text-ink mt-1 tabular-nums">
                      {toBnDigits(summary.todaysDeliveries)}
                    </div>
                  </div>
                  <div className="border border-line rounded-[14px] bg-ivory p-4">
                    <div className="text-xs text-ink-muted">সংশোধন বাকি</div>
                    <div className="font-display text-2xl font-bold text-ink mt-1 tabular-nums">
                      {toBnDigits(summary.delayedPieces)}
                    </div>
                  </div>
                </div>

                <RoleOverviewStrip variant="desk" />

                <div className="border border-line rounded-[14px] bg-ivory-surface p-5 text-sm text-ink-muted leading-relaxed">
                  বিক্রির মোট অঙ্ক, নগদ আদায়, ডিজিটাল আদায় ও বকেয়া সবসময় আলাদাভাবে দেখানো হয়েছে—যাতে দিনের শেষে ক্যাশবাক্স মেলানো সহজ হয়। মাপ যাচাই না হওয়া পর্যন্ত দোকানে মাপের পোশাকে কাটিং শুরু করা যাবে না।
                </div>
              </div>
            )}

            {tab === 'orders' && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-6 items-start">
                <div className="md:col-span-7 xl:col-span-8 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-ivory-surface border border-line rounded-[14px] p-4 items-end">
                    <div className="sm:col-span-2">
                      <CustomInput
                        id="desk-order-search"
                        label="অর্ডার অনুসন্ধান"
                        clearable
                        value={orderQuery}
                        onValueChange={setOrderQuery}
                        placeholder="অর্ডার নম্বর, নাম, পিস নম্বর বা ট্যাগ খুঁজুন"
                      />
                    </div>
                    <CustomSelect
                      id="desk-state-filter"
                      label="অর্ডারের অবস্থা"
                      value={orderStateFilter}
                      options={stateFilterOptions}
                      onChange={(next) => setOrderStateFilter(next as OrderState | 'ALL')}
                    />
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="border border-line rounded-[14px] bg-ivory-surface p-8 text-center space-y-3">
                      <p className="text-sm text-ink-muted">মিলে এমন কোনো অর্ডার পাওয়া যায়নি।</p>
                      {(orderQuery || orderStateFilter !== 'ALL') && (
                        <button
                          type="button"
                          onClick={() => {
                            setOrderQuery('');
                            setOrderStateFilter('ALL');
                          }}
                          className="text-sm font-medium text-forest hover:underline cursor-pointer"
                        >
                          ছাঁকনি মুছুন
                        </button>
                      )}
                    </div>
                  ) : (
                    filteredOrders.map((ord) => (
                      <article
                        key={ord.id}
                        className="border border-line rounded-[14px] bg-ivory-surface overflow-hidden"
                      >
                        <div className="p-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <div className="font-semibold text-ink tabular-nums">
                              {ord.id} · {ord.customerNameBn}
                              <span className="mx-2 text-ink-subtle">·</span>
                              <span className="text-forest">{orderStateLabelBn(ord.state)}</span>
                            </div>
                            <div className="text-xs text-ink-muted mt-0.5">
                              মোট <MoneyText minor={ord.totalMinor} /> · পরিশোধ{' '}
                              <MoneyText minor={ord.paidMinor} /> · বকেয়া{' '}
                              <MoneyText minor={ord.dueMinor} /> ·{' '}
                              {ord.channel === 'online' ? 'অনলাইন' : 'কাউন্টার'} ·{' '}
                              {ord.customerMobileMasked}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2 no-print">
                            <button
                              type="button"
                              onClick={(e) => openPrint('job-card', ord, null, e.currentTarget)}
                              className="inline-flex items-center gap-1.5 border border-forest text-forest bg-white hover:bg-forest-soft px-3 min-h-[40px] rounded-[10px] text-xs font-medium whitespace-nowrap cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>কার্যপত্র প্রিন্ট</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => openPrint('receipt', ord, null, e.currentTarget)}
                              className="inline-flex items-center gap-1.5 border border-line-strong text-ink bg-white hover:bg-forest-soft px-3 min-h-[40px] rounded-[10px] text-xs font-medium whitespace-nowrap cursor-pointer"
                            >
                              <ReceiptText className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>স্লিপ প্রিন্ট</span>
                            </button>
                          </div>
                        </div>

                        <div className="divide-y divide-line">
                          {ord.pieces.map((piece) => (
                            <div
                              key={piece.id}
                              className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-sm"
                            >
                              <div className="space-y-0.5">
                                <div className="font-medium text-ink">
                                  {piece.productNameBn} ({piece.pieceNo})
                                </div>
                                <div className="text-xs text-ink-muted">
                                  সদস্য: {piece.wearerNameBn} ·{' '}
                                  {piece.fabricSource === 'customer'
                                    ? 'নিজস্ব কাপড়'
                                    : piece.fabricNameBn ?? 'দোকানের কাপড়'}
                                  {piece.custodyTag ? ` · ট্যাগ ${piece.custodyTag}` : ''} ·{' '}
                                  {getPieceMeasurementModeNoteBn(piece.measurementMode)} ·{' '}
                                  {piece.measurementVerified ? 'মাপ যাচাইকৃত' : 'মাপ যাচাই বাকি'}
                                </div>
                              </div>
                              <div className="w-full md:w-[210px] shrink-0">
                                <CustomSelect
                                  id={`status-${piece.id}`}
                                  label="পোশাকের অবস্থা"
                                  disabled={updatingPieceId === piece.id}
                                  value={piece.status}
                                  options={pieceStatusOptions}
                                  onChange={(next) =>
                                    void handleAdvancePiece(ord.id, piece.id, next as PieceStatus)
                                  }
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        {ord.payments.length > 0 && (
                          <div className="px-4 py-3 bg-ivory border-t border-line text-xs text-ink-muted flex flex-wrap gap-3 tabular-nums">
                            {ord.payments.map((pay) => (
                              <button
                                key={pay.id}
                                type="button"
                                onClick={(e) => openPrint('receipt', ord, pay, e.currentTarget)}
                                className="inline-flex items-center gap-1.5 border border-line rounded-[8px] bg-white px-2.5 py-1.5 text-ink hover:border-forest hover:text-forest cursor-pointer"
                              >
                                <ReceiptText className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>
                                  {pay.receiptNo}: <MoneyText minor={pay.amountMinor} /> (
                                  {pay.methodLabelBn})
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </article>
                    ))
                  )}
                </div>

                {permissions.canRecordPayment ? (
                  <form
                    onSubmit={(e) => void handleRecordPayment(e)}
                    noValidate
                    className="md:col-span-5 xl:col-span-4 border border-line rounded-[14px] bg-ivory-surface p-5 space-y-4 md:sticky md:top-20"
                  >
                    <h2 className="font-display text-xl font-semibold text-ink">টাকা গ্রহণ ও রসিদ</h2>
                    <p className="text-xs text-ink-muted">
                      এটি ডেমো লেনদেন। বকেয়ার বেশি জমা গ্রহণ করা হবে না।
                    </p>

                    <CustomSelect
                      id="pay-order"
                      label="অর্ডার নির্বাচন করুন"
                      required
                      value={payOrderId}
                      options={payOrderOptions}
                      onChange={(next) => {
                        setPayOrderId(next);
                        setPayError(null);
                      }}
                    />

                    {selectedPayOrder && (
                      <div className="text-xs text-ink-muted bg-ivory border border-line rounded-[10px] p-3">
                        বর্তমান বকেয়া:{' '}
                        <span className="font-semibold text-ink">
                          <MoneyText minor={selectedPayOrder.dueMinor} />
                        </span>
                      </div>
                    )}

                    <CustomInput
                      id="pay-amount"
                      label="জমার পরিমাণ (টাকা)"
                      required
                      inputMode="decimal"
                      value={payAmount}
                      error={payError}
                      placeholder="যেমন: ৫০০ বা 500"
                      onValueChange={(next) => {
                        setPayAmount(next);
                        if (payError) setPayError(null);
                      }}
                    />

                    <CustomSelect
                      id="pay-method"
                      label="পরিশোধের মাধ্যম"
                      required
                      value={payMethod}
                      options={payMethodOptions}
                      onChange={(next) => setPayMethod(next as PaymentMethod)}
                    />

                    <CustomInput
                      id="pay-ref"
                      label="রেফারেন্স নম্বর (ঐচ্ছিক)"
                      value={payRef}
                      placeholder="যেমন: TRX-1024"
                      onValueChange={setPayRef}
                    />

                    <button
                      type="submit"
                      disabled={paying || (selectedPayOrder?.dueMinor ?? 0) <= 0}
                      className="w-full bg-forest hover:bg-forest-hover text-white min-h-[48px] rounded-[10px] text-sm font-medium cursor-pointer disabled:opacity-60"
                    >
                      {paying ? 'নথিভুক্ত হচ্ছে...' : 'জমা নথিভুক্ত করুন ও রসিদ দেখুন'}
                    </button>
                  </form>
                ) : (
                  <div className="border border-line rounded-[14px] bg-ivory-surface p-5 text-sm text-ink-muted leading-relaxed">
                    বর্তমান ভূমিকা ({session.roleLabelBn}) টাকা গ্রহণ করতে পারবে না। টাকা গ্রহণের জন্য মালিক, ম্যানেজার, ক্যাশিয়ার বা হিসাবরক্ষক ভূমিকা ব্যবহার করুন।
                  </div>
                )}
              </div>
            )}

            {tab === 'measurements' && (
              <MeasurementVerifyPanel
                orders={orders}
                measurements={measurements}
                dimensionLabels={dimensionLabels}
                canVerify={permissions.canVerifyMeasurement}
                roleLabelBn={session.roleLabelBn}
                onVerifyPiece={handleVerifyPiece}
              />
            )}

            {tab === 'inventory' && (
              <div className="space-y-8">
                <InventoryFormsPanel
                  orders={orders}
                  fabrics={fabrics}
                  suppliers={suppliers}
                  rolls={rolls}
                  custody={custody}
                  permissions={permissions}
                  onRecordCustody={handleRecordCustody}
                  onReturnCustody={handleReturnCustody}
                  onCreateRoll={handleCreateRoll}
                  onAdjustRoll={handleAdjustRoll}
                />

                <section className="space-y-3">
                  <h2 className="font-display text-xl font-semibold text-ink">দোকানের কাপড় ও রোল মজুত</h2>
                  <div className="overflow-x-auto border border-line rounded-[14px] bg-ivory-surface">
                    <table className="w-full min-w-[680px] text-sm text-left border-collapse">
                      <thead className="border-b border-line bg-ivory text-xs text-ink-muted">
                        <tr>
                          <th className="py-3 px-4 font-semibold">রোল কোড</th>
                          <th className="py-3 px-4 font-semibold">কাপড়</th>
                          <th className="py-3 px-4 font-semibold">মোট</th>
                          <th className="py-3 px-4 font-semibold">সংরক্ষিত</th>
                          <th className="py-3 px-4 font-semibold">বিক্রয়যোগ্য</th>
                          <th className="py-3 px-4 font-semibold">ব্যবহৃত</th>
                          <th className="py-3 px-4 font-semibold">অপচয়</th>
                          {permissions.canSeePurchaseRates && (
                            <th className="py-3 px-4 font-semibold">ক্রয়দর/একক</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line tabular-nums">
                        {rolls.map((r) => {
                          const available = computeAvailableRollYards(r);
                          const unitBn = r.uom === 'm' ? 'মিটার' : 'গজ';
                          return (
                            <tr key={r.id}>
                              <td className="py-3 px-4 font-semibold text-ink whitespace-nowrap">
                                {r.code}
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-medium text-ink">{r.fabricNameBn}</div>
                                <div className="text-xs text-ink-muted">
                                  {r.colorBn} · বহর {toBnDigits(r.widthIn)} ইঞ্চি
                                </div>
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                {formatNumberBn(Number(r.totalYards), 1)} {unitBn}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                {formatNumberBn(Number(r.reservedYards), 1)} {unitBn}
                              </td>
                              <td className="py-3 px-4 font-semibold text-forest whitespace-nowrap">
                                {formatNumberBn(available, 1)} {unitBn}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                {formatNumberBn(Number(r.usedYards), 1)} {unitBn}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                {formatNumberBn(Number(r.wasteYards), 1)} {unitBn}
                              </td>
                              {permissions.canSeePurchaseRates && (
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <MoneyText minor={r.purchaseRateMinor} />
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="space-y-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-ink">
                      গ্রাহকের জিম্মায় রাখা কাপড়ের খাতা
                    </h2>
                    <p className="text-xs text-ink-muted mt-1">
                      গ্রাহকের নিজস্ব কাপড় কখনো দোকানের বিক্রয়যোগ্য মজুতে যোগ করা হয় না।
                    </p>
                  </div>
                  <div className="overflow-x-auto border border-line rounded-[14px] bg-ivory-surface">
                    <table className="w-full min-w-[740px] text-sm text-left border-collapse">
                      <thead className="border-b border-line bg-ivory text-xs text-ink-muted">
                        <tr>
                          <th className="py-3 px-4 font-semibold">ট্যাগ</th>
                          <th className="py-3 px-4 font-semibold">গ্রাহক ও অর্ডার</th>
                          <th className="py-3 px-4 font-semibold">বিবরণ</th>
                          <th className="py-3 px-4 font-semibold">গ্রহণ</th>
                          <th className="py-3 px-4 font-semibold">ব্যবহার</th>
                          <th className="py-3 px-4 font-semibold">অপচয়</th>
                          <th className="py-3 px-4 font-semibold">ফেরত</th>
                          <th className="py-3 px-4 font-semibold">অবশিষ্ট</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line tabular-nums">
                        {custody.map((c) => {
                          const remaining = computeCustodyRemainingYards(c);
                          const unitBn = c.uom === 'm' ? 'মিটার' : 'গজ';
                          return (
                            <tr key={c.id}>
                              <td className="py-3 px-4 font-semibold text-ink whitespace-nowrap">
                                {c.tag}
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-medium text-ink">{c.customerNameBn}</div>
                                <div className="text-xs text-ink-muted">{c.orderId}</div>
                              </td>
                              <td className="py-3 px-4">{c.descriptionBn}</td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                {formatNumberBn(c.receivedYards, 1)} {unitBn}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                {formatNumberBn(c.usedYards, 1)} {unitBn}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                {formatNumberBn(c.wasteYards, 1)} {unitBn}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                {formatNumberBn(c.returnedYards, 1)} {unitBn}
                              </td>
                              <td className="py-3 px-4 font-semibold text-forest whitespace-nowrap">
                                {formatNumberBn(remaining, 1)} {unitBn}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                {permissions.canSeeSuppliers && (
                  <section className="space-y-3">
                    <h2 className="font-display text-xl font-semibold text-ink">সরবরাহকারী তালিকা</h2>
                    <div className="overflow-x-auto border border-line rounded-[14px] bg-ivory-surface">
                      <table className="w-full min-w-[640px] text-sm text-left border-collapse">
                        <thead className="border-b border-line bg-ivory text-xs text-ink-muted">
                          <tr>
                            <th className="py-3 px-4 font-semibold">সরবরাহকারী</th>
                            <th className="py-3 px-4 font-semibold">ঠিকানা ও ফোন</th>
                            <th className="py-3 px-4 font-semibold">মোট ক্রয়</th>
                            <th className="py-3 px-4 font-semibold">পরিশোধ</th>
                            <th className="py-3 px-4 font-semibold">বকেয়া</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line tabular-nums">
                          {suppliers.map((s) => (
                            <tr key={s.id}>
                              <td className="py-3 px-4 font-semibold text-ink">{s.nameBn}</td>
                              <td className="py-3 px-4 text-xs text-ink-muted">
                                {s.addressBn} · {toBnDigits(s.phone)}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <MoneyText minor={s.totalPurchaseMinor} />
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <MoneyText minor={s.paidMinor} />
                              </td>
                              <td className="py-3 px-4 font-semibold whitespace-nowrap">
                                <MoneyText minor={s.dueMinor} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        )}

        <DemoNotice />
      </div>

      <DeskPrintModal
        mode={printState?.mode ?? null}
        order={printState?.order ?? null}
        payment={printState?.payment ?? null}
        dimensionLabels={dimensionLabels}
        onClose={() => setPrintState(null)}
        returnFocusRef={printReturnFocusRef}
      />
    </>
  );
}
