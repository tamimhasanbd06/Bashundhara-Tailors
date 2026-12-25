import { useEffect, useRef } from 'react';
import { Printer, ReceiptText, X } from 'lucide-react';
import {
  formatDateBn,
  formatDateTimeDhaka,
  orderStateLabelBn,
  pieceStatusLabelBn,
  toBnDigits,
} from '../../domain/format';
import { OrderRecord, PaymentEntry } from '../../domain/types';
import { MoneyText } from '../DesignPrimitives';
import { getMeasurementModeLabelBn } from './accountHelpers';

export interface OrderDetailDrawerProps {
  order: OrderRecord | null;
  designLabels?: Record<string, { groupLabelBn: string; labelBn: string }>;
  onClose: () => void;
  onOpenReceipt: (order: OrderRecord, payment: PaymentEntry | null) => void;
  returnFocusRef?: { current: HTMLElement | null };
}

const DESIGN_GROUP_FALLBACK_BN: Record<string, string> = {
  collar: 'কলার',
  sleeve: 'হাতা',
  cuff: 'কাফ',
  pocket: 'পকেট',
  button: 'বোতাম',
  fit: 'ফিট',
  embroidery: 'নকশা',
  waist: 'কোমর',
  muhuri: 'মুহুরি',
};

/**
 * অর্ডার বিস্তারিত ড্রয়ার — কিবোর্ড-অ্যাক্সেসিবল (Esc দিয়ে বন্ধ ও ফোকাস প্রত্যাবর্তন)।
 * পিসভিত্তিক অগ্রগতি, কাপড়, মাপ পদ্ধতি (L05-মুক্ত), ডিজাইন ও পেমেন্ট/বকেয়া দেখায়।
 */
export function OrderDetailDrawer({
  order,
  designLabels,
  onClose,
  onOpenReceipt,
  returnFocusRef,
}: OrderDetailDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!order) return;
    closeBtnRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      returnFocusRef?.current?.focus();
    };
  }, [order, onClose, returnFocusRef]);

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[680px] h-full bg-ivory-surface border-l border-line flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-line flex items-start justify-between gap-4 bg-ivory">
          <div>
            <p className="text-xs font-medium text-forest">
              অর্ডার বিস্তারিত · {orderStateLabelBn(order.state)}
            </p>
            <h2 id="order-drawer-title" className="font-display text-2xl font-bold text-ink tabular-nums">
              {order.id}
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              তৈরির সময়: {formatDateTimeDhaka(order.createdAtUtc)} ·{' '}
              {order.deliveryMethod === 'pickup' ? 'দোকান থেকে সংগ্রহ' : 'ডেলিভারি'}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="বিস্তারিত বন্ধ করুন"
            className="w-11 h-11 inline-flex items-center justify-center rounded-[10px] border border-line text-ink hover:bg-forest-soft cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="border border-line rounded-[12px] p-4 bg-ivory space-y-1">
              <div className="text-xs text-ink-muted">প্রত্যাশিত ডেলিভারি / সংগ্রহ</div>
              <div className="font-semibold text-ink tabular-nums">
                {formatDateBn(order.requestedDate)}
              </div>
              {order.promisedDate && (
                <div className="text-xs text-forest tabular-nums">
                  নিশ্চিত তারিখ: {formatDateBn(order.promisedDate)}
                </div>
              )}
            </div>
            <div className="border border-line rounded-[12px] p-4 bg-ivory space-y-1">
              <div className="text-xs text-ink-muted">ডেলিভারি / সংগ্রহের বিবরণ</div>
              <div className="font-semibold text-ink">
                {order.deliveryMethod === 'pickup' ? 'দোকান থেকে সংগ্রহ' : 'ঠিকানায় ডেলিভারি'}
              </div>
              {order.deliveryAddress && (
                <div className="text-xs text-ink-muted break-words">{order.deliveryAddress}</div>
              )}
            </div>
          </div>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-ink">
                পোশাকভিত্তিক অগ্রগতি ({toBnDigits(order.pieces.length)} টি)
              </h3>
            </div>
            <div className="space-y-3">
              {order.pieces.map((piece) => {
                const designEntries = Object.entries(piece.designSnapshot ?? {});
                return (
                  <article
                    key={piece.id}
                    className="border border-line rounded-[12px] p-4 bg-ivory space-y-2.5 text-sm"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-ink">
                          {piece.productNameBn} <span className="text-ink-muted font-normal">({piece.pieceNo})</span>
                        </div>
                        <div className="text-xs text-ink-muted mt-0.5">
                          সদস্য: {piece.wearerNameBn}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-forest whitespace-nowrap">
                        {pieceStatusLabelBn(piece.status)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-line text-xs">
                      <div>
                        <span className="text-ink-muted">কাপড়: </span>
                        <span className="font-medium text-ink">
                          {piece.fabricSource === 'customer'
                            ? 'গ্রাহকের নিজস্ব কাপড়'
                            : piece.fabricNameBn ?? 'দোকানের কাপড়'}
                        </span>
                        {piece.custodyTag && (
                          <span className="text-forest"> · ট্যাগ {piece.custodyTag}</span>
                        )}
                      </div>
                      <div>
                        <span className="text-ink-muted">মাপ পদ্ধতি: </span>
                        <span className="font-medium text-ink">
                          {getMeasurementModeLabelBn(piece.measurementMode)}
                        </span>
                        {piece.measurementVerified && (
                          <span className="text-forest"> · যাচাইকৃত</span>
                        )}
                      </div>
                      {piece.trialDate && (
                        <div>
                          <span className="text-ink-muted">ট্রায়াল তারিখ: </span>
                          <span className="font-medium text-ink tabular-nums">
                            {formatDateBn(piece.trialDate)}
                          </span>
                        </div>
                      )}
                      <div>
                        <span className="text-ink-muted">পিস খরচ: </span>
                        <span className="font-semibold text-ink">
                          <MoneyText minor={piece.stitchingMinor + piece.fabricMinor + piece.extrasMinor} />
                        </span>
                      </div>
                    </div>

                    {designEntries.length > 0 && (
                      <div className="text-xs text-ink-muted pt-1">
                        ডিজাইন:{' '}
                        {designEntries
                          .filter(([, val]) => Boolean(val))
                          .map(([key, val]) => {
                            const matched = designLabels?.[String(val)];
                            const groupBn = matched?.groupLabelBn ?? DESIGN_GROUP_FALLBACK_BN[key] ?? key;
                            const valueBn = matched?.labelBn ?? String(val);
                            return `${groupBn}: ${valueBn}`;
                          })
                          .join(' · ')}
                      </div>
                    )}
                    {piece.specialNote && (
                      <div className="text-xs text-ink-muted">নোট: {piece.specialNote}</div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          <section className="border border-line rounded-[12px] p-4 bg-ivory space-y-2 text-sm">
            <h3 className="font-display text-lg font-semibold text-ink mb-2">আর্থিক সারাংশ</h3>
            <div className="flex justify-between">
              <span className="text-ink-muted">সেলাই মজুরি</span>
              <MoneyText minor={order.stitchingMinor} />
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">কাপড়ের মূল্য</span>
              <MoneyText minor={order.fabricMinor} />
            </div>
            {order.extrasMinor > 0 && (
              <div className="flex justify-between">
                <span className="text-ink-muted">অতিরিক্ত কাজ</span>
                <MoneyText minor={order.extrasMinor} />
              </div>
            )}
            {order.deliveryMinor > 0 && (
              <div className="flex justify-between">
                <span className="text-ink-muted">ডেলিভারি চার্জ</span>
                <MoneyText minor={order.deliveryMinor} />
              </div>
            )}
            {order.discountMinor > 0 && (
              <div className="flex justify-between text-forest">
                <span>ছাড়</span>
                <span>
                  -<MoneyText minor={order.discountMinor} />
                </span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-line font-bold text-ink">
              <span>মোট বিল</span>
              <MoneyText minor={order.totalMinor} />
            </div>
            <div className="flex justify-between text-forest font-medium">
              <span>মোট জমা</span>
              <MoneyText minor={order.paidMinor} />
            </div>
            <div className="flex justify-between pt-2 border-t border-line font-bold text-ink">
              <span>বকেয়া</span>
              <MoneyText minor={order.dueMinor} />
            </div>
          </section>

          <section className="space-y-2.5">
            <h3 className="font-display text-lg font-semibold text-ink">পরিশোধের ইতিহাস ও রসিদ</h3>
            {order.payments.length === 0 ? (
              <p className="text-sm text-ink-muted border border-line rounded-[12px] p-4 bg-ivory">
                এখনো কোনো জমা রেকর্ড করা হয়নি।
              </p>
            ) : (
              <ul className="space-y-2">
                {order.payments.map((pay) => (
                  <li
                    key={pay.id}
                    className="border border-line rounded-[12px] p-3.5 bg-ivory flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                  >
                    <div className="space-y-0.5">
                      <div className="font-semibold text-ink tabular-nums">
                        {pay.receiptNo} · <MoneyText minor={pay.amountMinor} />
                      </div>
                      <div className="text-xs text-ink-muted">
                        {pay.methodLabelBn} · রেফারেন্স: {pay.reference || '—'} ·{' '}
                        {formatDateTimeDhaka(pay.createdAtUtc)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(order, pay)}
                      className="inline-flex items-center justify-center gap-1.5 border border-forest text-forest bg-ivory-surface hover:bg-forest-soft px-3 min-h-[40px] rounded-[10px] text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      <ReceiptText className="w-4 h-4" aria-hidden="true" />
                      <span>রসিদ দেখুন</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="px-5 py-4 border-t border-line bg-ivory flex flex-wrap justify-between gap-3">
          <button
            type="button"
            onClick={() => onOpenReceipt(order, null)}
            className="inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>অর্ডার রসিদ প্রিন্ট</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center border border-line-strong text-ink bg-ivory-surface hover:bg-forest-soft px-5 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
}
