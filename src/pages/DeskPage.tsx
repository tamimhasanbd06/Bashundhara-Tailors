import { FormEvent, useCallback, useEffect, useState } from 'react';
import { LogOut, RotateCcw } from 'lucide-react';
import {
  formatBdtFromMinor,
  formatDateTimeDhaka,
  formatNumberBn,
  orderStateLabelBn,
  parseLocaleDecimal,
  paymentMethodLabelBn,
  pieceStatusLabelBn,
  toBnDigits,
} from '../domain/format';
import {
  CustodyItem,
  DeskSummary,
  OrderRecord,
  PaymentMethod,
  PieceStatus,
  RollRecord,
  SupplierRecord,
} from '../domain/types';
import { tailorService } from '../services';
import { useApp } from '../state/AppContext';

type DeskTab = 'summary' | 'orders' | 'inventory';

const PIECE_STATUS_OPTIONS: PieceStatus[] = [
  'PendingMeasurement',
  'MeasurementVerified',
  'PendingFabric',
  'ReadyToCut',
  'Cutting',
  'Sewing',
  'Trial',
  'Alteration',
  'QualityCheck',
  'Ready',
  'Delivered',
];

export function DeskPage() {
  const { session, navigate, logout, resetDemo, showToast } = useApp();
  const [tab, setTab] = useState<DeskTab>('summary');
  const [summary, setSummary] = useState<DeskSummary | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [rolls, setRolls] = useState<RollRecord[]>([]);
  const [custody, setCustody] = useState<CustodyItem[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deskError, setDeskError] = useState<string | null>(null);

  const [payOrderId, setPayOrderId] = useState<string>('');
  const [payAmount, setPayAmount] = useState<string>('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [payRef, setPayRef] = useState<string>('');
  const [paying, setPaying] = useState(false);

  const [updatingPieceId, setUpdatingPieceId] = useState<string | null>(null);

  const isStaff = session.role !== 'guest' && session.role !== 'customer';
  const canRecordPayment =
    session.role === 'owner' ||
    session.role === 'manager' ||
    session.role === 'cashier' ||
    session.role === 'accountant';
  const canSeeSuppliers =
    session.role === 'owner' ||
    session.role === 'manager' ||
    session.role === 'warehouse';
  const canSeePurchaseRates =
    session.role === 'owner' ||
    session.role === 'manager' ||
    session.role === 'accountant' ||
    session.role === 'warehouse';

  const loadDesk = useCallback(async () => {
    if (!isStaff) return;
    setLoading(true);
    setDeskError(null);
    try {
      const [sum, ord, rl, cu] = await Promise.all([
        tailorService.getDeskSummary(),
        tailorService.listAllOrders(),
        tailorService.listRolls(),
        tailorService.listCustody(),
      ]);
      setSummary(sum);
      setOrders(ord);
      setRolls(rl);
      setCustody(cu);
      if (ord.length > 0 && !payOrderId) {
        const firstDue = ord.find((o) => o.dueMinor > 0) ?? ord[0];
        setPayOrderId(firstDue.id);
      }
      if (canSeeSuppliers) {
        const sup = await tailorService.listSuppliers();
        setSuppliers(sup);
      } else {
        setSuppliers([]);
      }
    } catch (err) {
      setDeskError(err instanceof Error ? err.message : 'দপ্তর তথ্য লোড করা যায়নি');
    } finally {
      setLoading(false);
    }
  }, [canSeeSuppliers, isStaff, payOrderId]);

  useEffect(() => {
    loadDesk();
  }, [loadDesk, session.role]);

  if (!isStaff) {
    return (
      <div className="max-w-[760px] mx-auto px-4 md:px-6 py-16 text-center space-y-5">
        <h1 className="font-display text-3xl font-bold text-ink">দপ্তর প্যানেল সংরক্ষিত</h1>
        <p className="text-ink-muted">
          এই প্যানেলটি শুধু অনুমোদিত কর্মীদের জন্য। ডেমোতে কর্মী ভূমিকা নির্বাচন করে প্রবেশ করুন।
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/login?next=/desk')}
            className="bg-forest text-white px-6 min-h-[48px] rounded-md font-medium whitespace-nowrap cursor-pointer"
          >
            ভূমিকা নির্বাচন করুন
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="border border-line text-ink px-6 min-h-[48px] rounded-md font-medium whitespace-nowrap cursor-pointer"
          >
            হোমপেইজে ফিরুন
          </button>
        </div>
      </div>
    );
  }

  const handleAdvancePiece = async (orderId: string, pieceId: string, nextStatus: PieceStatus) => {
    setUpdatingPieceId(pieceId);
    setDeskError(null);
    try {
      await tailorService.advancePieceStatus(orderId, pieceId, nextStatus);
      await loadDesk();
      showToast(`পোশাকের অবস্থা “${pieceStatusLabelBn(nextStatus)}” হিসেবে হালনাগাদ হয়েছে`);
    } catch (err) {
      setDeskError(err instanceof Error ? err.message : 'অবস্থা পরিবর্তন করা যায়নি');
    } finally {
      setUpdatingPieceId(null);
    }
  };

  const handleRecordPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (paying) return;
    setDeskError(null);
    const amountTaka = parseLocaleDecimal(payAmount);
    if (!payOrderId) {
      setDeskError('অর্ডার নির্বাচন করুন।');
      return;
    }
    if (!amountTaka || amountTaka <= 0) {
      setDeskError('সঠিক জমার পরিমাণ লিখুন।');
      return;
    }
    setPaying(true);
    try {
      await tailorService.recordPayment({
        orderId: payOrderId,
        amountMinor: Math.round(amountTaka * 100),
        method: payMethod,
        reference: payRef,
      });
      setPayAmount('');
      setPayRef('');
      await loadDesk();
      showToast('জমা ও রসিদ সফলভাবে নথিভুক্ত হয়েছে (ডেমো)');
    } catch (err) {
      setDeskError(err instanceof Error ? err.message : 'টাকা গ্রহণ করা যায়নি');
    } finally {
      setPaying(false);
    }
  };

  const handleReset = async () => {
    await resetDemo();
    setPayOrderId('');
    await loadDesk();
  };

  const tabs: { id: DeskTab; labelBn: string }[] = [
    { id: 'summary', labelBn: 'সারাংশ' },
    { id: 'orders', labelBn: 'অর্ডার ও কাজ' },
    { id: 'inventory', labelBn: 'মজুত ও রোল' },
  ];

  const selectedPayOrder = orders.find((o) => o.id === payOrderId);

  return (
    <div className="max-w-[1240px] mx-auto px-4 md:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-xs text-forest font-medium mb-1">
            দপ্তর প্যানেল · ডেমো সংস্করণ · ভূমিকা: {session.roleLabelBn}
          </p>
          <h1 className="font-display text-3xl font-bold text-ink">{session.displayName}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="border border-line bg-ivory-surface text-ink px-4 min-h-[44px] rounded-md text-sm font-medium whitespace-nowrap hover:border-forest cursor-pointer"
          >
            ভূমিকা বদলান
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 border border-line bg-ivory-surface text-ink px-4 min-h-[44px] rounded-md text-sm font-medium whitespace-nowrap hover:border-forest cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>রিসেট</span>
          </button>
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-2 bg-ink text-white px-4 min-h-[44px] rounded-md text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>বের হয়ে যান</span>
          </button>
        </div>
      </div>

      {deskError && (
        <div role="alert" className="border border-red-300 bg-red-50 text-red-900 rounded-md p-4 text-sm">
          {deskError}
        </div>
      )}

      <div className="flex overflow-x-auto gap-1 border-b border-line" role="tablist" aria-label="দপ্তর বিভাগ">
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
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

      {loading ? (
        <div className="py-12 text-center text-sm text-ink-muted">দপ্তর তথ্য লোড হচ্ছে...</div>
      ) : (
        <>
          {tab === 'summary' && summary && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="border border-line rounded-lg bg-ivory-surface p-5">
                  <div className="text-xs text-ink-muted">মোট বিক্রি (আর্ডার)</div>
                  <div className="font-display text-2xl font-bold text-ink mt-2 tabular-nums">
                    {formatBdtFromMinor(summary.totalSalesMinor)}
                  </div>
                </div>
                <div className="border border-line rounded-lg bg-ivory-surface p-5">
                  <div className="text-xs text-ink-muted">নগদ আদায়</div>
                  <div className="font-display text-2xl font-bold text-forest mt-2 tabular-nums">
                    {formatBdtFromMinor(summary.cashCollectedMinor)}
                  </div>
                </div>
                <div className="border border-line rounded-lg bg-ivory-surface p-5">
                  <div className="text-xs text-ink-muted">অনলাইন / ওয়ালেট আদায়</div>
                  <div className="font-display text-2xl font-bold text-forest mt-2 tabular-nums">
                    {formatBdtFromMinor(summary.onlineCollectedMinor)}
                  </div>
                </div>
                <div className="border border-line rounded-lg bg-ivory-surface p-5">
                  <div className="text-xs text-ink-muted">মোট বকেয়া</div>
                  <div className="font-display text-2xl font-bold text-ink mt-2 tabular-nums">
                    {formatBdtFromMinor(summary.totalDueMinor)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="border border-line rounded-lg bg-ivory p-4">
                  <div className="text-xs text-ink-muted">নতুন অনুরোধ</div>
                  <div className="font-display text-2xl font-bold text-ink mt-1 tabular-nums">
                    {toBnDigits(summary.newOrders)}
                  </div>
                </div>
                <div className="border border-line rounded-lg bg-ivory p-4">
                  <div className="text-xs text-ink-muted">মাপ বাকি</div>
                  <div className="font-display text-2xl font-bold text-ink mt-1 tabular-nums">
                    {toBnDigits(summary.pendingMeasurement)}
                  </div>
                </div>
                <div className="border border-line rounded-lg bg-ivory p-4">
                  <div className="text-xs text-ink-muted">ট্রায়াল</div>
                  <div className="font-display text-2xl font-bold text-ink mt-1 tabular-nums">
                    {toBnDigits(summary.todaysTrials)}
                  </div>
                </div>
                <div className="border border-line rounded-lg bg-ivory p-4">
                  <div className="text-xs text-ink-muted">প্রস্তুত হস্তান্তর</div>
                  <div className="font-display text-2xl font-bold text-ink mt-1 tabular-nums">
                    {toBnDigits(summary.todaysDeliveries)}
                  </div>
                </div>
                <div className="border border-line rounded-lg bg-ivory p-4">
                  <div className="text-xs text-ink-muted">সংশোধন বাকি</div>
                  <div className="font-display text-2xl font-bold text-ink mt-1 tabular-nums">
                    {toBnDigits(summary.delayedPieces)}
                  </div>
                </div>
              </div>

              <div className="border border-line rounded-lg bg-ivory-surface p-5 text-sm text-ink-muted">
                বিক্রির মোট অঙ্ক, নগদ আদায়, ডিজিটাল আদায় ও বকেয়া সবসময় আলাদাভাবে দেখানো হয়েছে—যাতে দিনের শেষে ক্যাশবাক্স মেলানো সহজ হয়।
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
              <div className="xl:col-span-2 space-y-5">
                {orders.map((ord) => (
                  <article key={ord.id} className="border border-line rounded-lg bg-ivory-surface overflow-hidden">
                    <div className="p-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-ink tabular-nums">
                          {ord.id} · {ord.customerNameBn}
                          <span className="mx-2 text-ink-subtle">·</span>
                          <span className="text-forest">{orderStateLabelBn(ord.state)}</span>
                        </div>
                        <div className="text-xs text-ink-muted mt-0.5 tabular-nums">
                          মোট {formatBdtFromMinor(ord.totalMinor)} · পরিশোধ {formatBdtFromMinor(ord.paidMinor)} · বকেয়া {formatBdtFromMinor(ord.dueMinor)}
                        </div>
                      </div>
                      <div className="text-xs text-ink-muted">
                        {ord.channel === 'online' ? 'অনলাইন' : 'কাউন্টার'} · {ord.customerMobileMasked}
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
                              {piece.fabricSource === 'customer' ? 'নিজস্ব কাপড়' : piece.fabricNameBn ?? 'দোকানের কাপড়'}
                              {piece.custodyTag ? ` · ট্যাগ ${piece.custodyTag}` : ''} ·{' '}
                              {piece.measurementVerified ? 'মাপ যাচাইকৃত' : 'মাপ যাচাই বাকি'}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="sr-only" htmlFor={`status-${piece.id}`}>
                              {piece.pieceNo} অবস্থা
                            </label>
                            <select
                              id={`status-${piece.id}`}
                              disabled={updatingPieceId === piece.id}
                              value={piece.status}
                              onChange={(e) =>
                                handleAdvancePiece(ord.id, piece.id, e.target.value as PieceStatus)
                              }
                              className="min-h-[44px] px-3 rounded-md border border-line bg-white text-xs font-medium text-ink cursor-pointer"
                            >
                              {PIECE_STATUS_OPTIONS.map((st) => (
                                <option key={st} value={st}>
                                  {pieceStatusLabelBn(st)}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>

                    {ord.payments.length > 0 && (
                      <div className="px-4 py-3 bg-ivory border-t border-line text-xs text-ink-muted flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                        {ord.payments.map((pay) => (
                          <span key={pay.id}>
                            {pay.receiptNo}: {formatBdtFromMinor(pay.amountMinor)} ({pay.methodLabelBn}) ·{' '}
                            {formatDateTimeDhaka(pay.createdAtUtc)}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>

              {canRecordPayment ? (
                <form
                  onSubmit={handleRecordPayment}
                  className="border border-line rounded-lg bg-ivory-surface p-5 space-y-4 sticky top-20"
                >
                  <h2 className="font-display text-xl font-semibold text-ink">টাকা গ্রহণ ও রসিদ</h2>
                  <p className="text-xs text-ink-muted">
                    এটি ডেমো লেনদেন। বকেয়ার বেশি জমা গ্রহণ করা হবে না।
                  </p>

                  <div className="space-y-1.5">
                    <label htmlFor="pay-order" className="block text-sm font-medium text-ink">
                      অর্ডার নির্বাচন করুন
                    </label>
                    <select
                      id="pay-order"
                      value={payOrderId}
                      onChange={(e) => setPayOrderId(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-md border border-line bg-white text-sm text-ink"
                    >
                      {orders.map((ord) => (
                        <option key={ord.id} value={ord.id}>
                          {ord.id} — {ord.customerNameBn} (বকেয়া {formatBdtFromMinor(ord.dueMinor)})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedPayOrder && (
                    <div className="text-xs text-ink-muted bg-ivory border border-line rounded-md p-3 tabular-nums">
                      বর্তমান বকেয়া:{' '}
                      <span className="font-semibold text-ink">
                        {formatBdtFromMinor(selectedPayOrder.dueMinor)}
                      </span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="pay-amount" className="block text-sm font-medium text-ink">
                      জমার পরিমাণ (টাকা)
                    </label>
                    <input
                      id="pay-amount"
                      type="text"
                      inputMode="decimal"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      placeholder="যেমন: ৫০০ বা 500"
                      className="w-full min-h-[44px] px-3 rounded-md border border-line bg-white text-sm text-ink tabular-nums"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="pay-method" className="block text-sm font-medium text-ink">
                      পরিশোধের মাধ্যম
                    </label>
                    <select
                      id="pay-method"
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                      className="w-full min-h-[44px] px-3 rounded-md border border-line bg-white text-sm text-ink"
                    >
                      {(['cash', 'bkash', 'nagad', 'rocket', 'card', 'bank'] as PaymentMethod[]).map(
                        (m) => (
                          <option key={m} value={m}>
                            {paymentMethodLabelBn(m)}
                          </option>
                        ),
                      )}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="pay-ref" className="block text-sm font-medium text-ink">
                      রেফারেন্স নম্বর (ঐচ্ছিক)
                    </label>
                    <input
                      id="pay-ref"
                      type="text"
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      placeholder="যেমন: TRX-1024"
                      className="w-full min-h-[44px] px-3 rounded-md border border-line bg-white text-sm text-ink"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={paying}
                    className="w-full bg-forest text-white min-h-[48px] rounded-md text-sm font-medium cursor-pointer disabled:opacity-60"
                  >
                    {paying ? 'নথিভুক্ত হচ্ছে...' : 'জমা নথিভুক্ত করুন'}
                  </button>
                </form>
              ) : (
                <div className="border border-line rounded-lg bg-ivory-surface p-5 text-sm text-ink-muted">
                  বর্তমান ভূমিকা ({session.roleLabelBn}) টাকা গ্রহণ করতে পারবে না। টাকা গ্রহণের জন্য মালিক, ম্যানেজার, ক্যাশিয়ার বা হিসাবরক্ষক ভূমিকা ব্যবহার করুন।
                </div>
              )}
            </div>
          )}

          {tab === 'inventory' && (
            <div className="space-y-8">
              <section className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-ink">দোকানের কাপড় ও রোল মজুত</h2>
                <div className="overflow-x-auto border border-line rounded-lg bg-ivory-surface">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead className="border-b border-line bg-ivory text-xs text-ink-muted">
                      <tr>
                        <th className="py-3 px-4 font-semibold">রোল কোড</th>
                        <th className="py-3 px-4 font-semibold">কাপড়</th>
                        <th className="py-3 px-4 font-semibold">মোট</th>
                        <th className="py-3 px-4 font-semibold">সংরক্ষিত</th>
                        <th className="py-3 px-4 font-semibold">বিক্রয়যোগ্য</th>
                        <th className="py-3 px-4 font-semibold">ব্যবহৃত</th>
                        <th className="py-3 px-4 font-semibold">অপচয়</th>
                        {canSeePurchaseRates && (
                          <th className="py-3 px-4 font-semibold">ক্রয়দর/গজ</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line tabular-nums">
                      {rolls.map((r) => {
                        const total = Number(r.totalYards);
                        const reserved = Number(r.reservedYards);
                        const used = Number(r.usedYards);
                        const waste = Number(r.wasteYards);
                        const available = Math.max(0, total - reserved - used - waste);
                        return (
                          <tr key={r.id}>
                            <td className="py-3 px-4 font-semibold text-ink whitespace-nowrap">{r.code}</td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-ink">{r.fabricNameBn}</div>
                              <div className="text-xs text-ink-muted">{r.colorBn} · বহর {toBnDigits(r.widthIn)} ইঞ্চি</div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">{formatNumberBn(total, 1)} গজ</td>
                            <td className="py-3 px-4 whitespace-nowrap">{formatNumberBn(reserved, 1)} গজ</td>
                            <td className="py-3 px-4 font-semibold text-forest whitespace-nowrap">
                              {formatNumberBn(available, 1)} গজ
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">{formatNumberBn(used, 1)} গজ</td>
                            <td className="py-3 px-4 whitespace-nowrap">{formatNumberBn(waste, 1)} গজ</td>
                            {canSeePurchaseRates && (
                              <td className="py-3 px-4 whitespace-nowrap">
                                {formatBdtFromMinor(r.purchaseRateMinor)}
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
                  <h2 className="font-display text-xl font-semibold text-ink">গ্রাহকের জিম্মায় রাখা কাপড়ের খাতা</h2>
                  <p className="text-xs text-ink-muted mt-1">
                    গ্রাহকের নিজস্ব কাপড় কখনো দোকানের বিক্রয়যোগ্য মজুতে যোগ করা হয় না।
                  </p>
                </div>
                <div className="overflow-x-auto border border-line rounded-lg bg-ivory-surface">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead className="border-b border-line bg-ivory text-xs text-ink-muted">
                      <tr>
                        <th className="py-3 px-4 font-semibold">ট্যাগ</th>
                        <th className="py-3 px-4 font-semibold">গ্রাহক ও অর্ডার</th>
                        <th className="py-3 px-4 font-semibold">বিবরণ</th>
                        <th className="py-3 px-4 font-semibold">গ্রহণ</th>
                        <th className="py-3 px-4 font-semibold">ব্যবহার</th>
                        <th className="py-3 px-4 font-semibold">অপচয়</th>
                        <th className="py-3 px-4 font-semibold">ফেরত</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line tabular-nums">
                      {custody.map((c) => (
                        <tr key={c.id}>
                          <td className="py-3 px-4 font-semibold text-ink whitespace-nowrap">{c.tag}</td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-ink">{c.customerNameBn}</div>
                            <div className="text-xs text-ink-muted">{c.orderId}</div>
                          </td>
                          <td className="py-3 px-4">{c.descriptionBn}</td>
                          <td className="py-3 px-4 whitespace-nowrap">{formatNumberBn(c.receivedYards, 1)} গজ</td>
                          <td className="py-3 px-4 whitespace-nowrap">{formatNumberBn(c.usedYards, 1)} গজ</td>
                          <td className="py-3 px-4 whitespace-nowrap">{formatNumberBn(c.wasteYards, 1)} গজ</td>
                          <td className="py-3 px-4 whitespace-nowrap">{formatNumberBn(c.returnedYards, 1)} গজ</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {canSeeSuppliers && (
                <section className="space-y-3">
                  <h2 className="font-display text-xl font-semibold text-ink">সরবরাহকারী তালিকা</h2>
                  <div className="overflow-x-auto border border-line rounded-lg bg-ivory-surface">
                    <table className="w-full text-sm text-left border-collapse">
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
                            <td className="py-3 px-4 whitespace-nowrap">{formatBdtFromMinor(s.totalPurchaseMinor)}</td>
                            <td className="py-3 px-4 whitespace-nowrap">{formatBdtFromMinor(s.paidMinor)}</td>
                            <td className="py-3 px-4 font-semibold whitespace-nowrap">{formatBdtFromMinor(s.dueMinor)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
