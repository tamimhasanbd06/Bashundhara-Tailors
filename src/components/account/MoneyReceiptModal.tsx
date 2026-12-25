import { useEffect, useRef } from 'react';
import { Printer, X } from 'lucide-react';
import { BRAND_DIRECTORY } from '../../data/brandDirectory';
import { formatDateBn, formatDateTimeDhaka, orderStateLabelBn, toBnDigits } from '../../domain/format';
import { OrderRecord, PaymentEntry } from '../../domain/types';
import { MoneyText } from '../DesignPrimitives';
import { getMeasurementModeLabelBn } from './accountHelpers';

export interface MoneyReceiptModalProps {
  order: OrderRecord | null;
  payment: PaymentEntry | null;
  onClose: () => void;
  returnFocusRef?: { current: HTMLElement | null };
}

/**
 * প্রিন্টযোগ্য অর্থ রসিদ ভিউ (Money Receipt) — @media print সমর্থনসহ।
 * একক পেমেন্ট রসিদ ও সম্পূর্ণ অর্ডার স্লিপ উভয়ই সমর্থন করে।
 * ডেমো রেফারেন্স ও L05-মুক্ত মাপ পদ্ধতি স্পষ্টভাবে দেখানো হয়।
 */
export function MoneyReceiptModal({
  order,
  payment,
  onClose,
  returnFocusRef,
}: MoneyReceiptModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!order) return;
    closeBtnRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      returnFocusRef?.current?.focus();
    };
  }, [order, onClose, returnFocusRef]);

  if (!order) return null;

  const primaryBranch = BRAND_DIRECTORY.branches[0];
  const uniqueModes = Array.from(
    new Set(order.pieces.map((piece) => getMeasurementModeLabelBn(piece.measurementMode))),
  );

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block"
      role="dialog"
      aria-modal="true"
      aria-labelledby="money-receipt-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] rounded-[14px] border border-line bg-ivory-surface shadow-2xl overflow-hidden print:max-w-none print:rounded-none print:border-0 print:shadow-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-line bg-ivory flex items-center justify-between gap-3 no-print">
          <h2 id="money-receipt-title" className="font-display text-lg font-bold text-ink">
            {payment ? `অর্থ রসিদ (${payment.receiptNo})` : `অর্ডার স্লিপ (${order.id})`}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="রসিদ বন্ধ করুন"
            className="w-10 h-10 inline-flex items-center justify-center rounded-[8px] border border-line text-ink hover:bg-forest-soft cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <article className="receipt demo p-6 space-y-4 text-sm text-ink bg-white mx-auto">
          <header className="text-center border-b border-dashed border-line-strong pb-3 space-y-1">
            <div className="font-display text-xl font-bold text-ink">
              {BRAND_DIRECTORY.primaryNameBn}
            </div>
            <p className="text-xs text-ink-muted">{primaryBranch.addressBn}</p>
            <p className="text-xs text-ink-muted tabular-nums">
              হটলাইন: {primaryBranch.hotlinesBn.join(' / ')}
            </p>
            <p className="text-xs font-semibold text-warn pt-1">
              নমুনা রসিদ • বাস্তব লেনদেন নয়
            </p>
          </header>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs border-b border-dashed border-line-strong pb-3">
            <div>
              <dt className="text-ink-muted">অর্ডার নম্বর</dt>
              <dd className="font-semibold text-ink tabular-nums">{order.id}</dd>
            </div>
            <div className="text-right">
              <dt className="text-ink-muted">অবস্থা</dt>
              <dd className="font-semibold text-forest">{orderStateLabelBn(order.state)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">গ্রাহক</dt>
              <dd className="font-medium text-ink">{order.customerNameBn}</dd>
            </div>
            <div className="text-right">
              <dt className="text-ink-muted">মোবাইল</dt>
              <dd className="font-medium text-ink tabular-nums">{order.customerMobileMasked}</dd>
            </div>
            {payment ? (
              <>
                <div>
                  <dt className="text-ink-muted">রসিদ নম্বর</dt>
                  <dd className="font-semibold text-ink tabular-nums">{payment.receiptNo}</dd>
                </div>
                <div className="text-right">
                  <dt className="text-ink-muted">জমার তারিখ</dt>
                  <dd className="font-medium text-ink">{formatDateTimeDhaka(payment.createdAtUtc)}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">মাধ্যম</dt>
                  <dd className="font-medium text-ink">{payment.methodLabelBn}</dd>
                </div>
                <div className="text-right">
                  <dt className="text-ink-muted">ডেমো রেফারেন্স</dt>
                  <dd className="font-medium text-ink tabular-nums">{payment.reference || '—'}</dd>
                </div>
              </>
            ) : (
              <>
                <div>
                  <dt className="text-ink-muted">অর্ডারের তারিখ</dt>
                  <dd className="font-medium text-ink">{formatDateTimeDhaka(order.createdAtUtc)}</dd>
                </div>
                <div className="text-right">
                  <dt className="text-ink-muted">প্রত্যাশিত তারিখ</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {formatDateBn(order.requestedDate)}
                  </dd>
                </div>
              </>
            )}
          </dl>

          <div className="space-y-1.5 border-b border-dashed border-line-strong pb-3">
            <div className="text-xs font-semibold text-ink-muted">পোশাকের তালিকা</div>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-line text-ink-muted">
                  <th className="text-left py-1 font-medium">বিবরণ</th>
                  <th className="text-right py-1 font-medium">মূল্য</th>
                </tr>
              </thead>
              <tbody>
                {order.pieces.map((piece) => (
                  <tr key={piece.id} className="border-b border-line/50">
                    <td className="py-1.5 pr-2">
                      <div className="font-medium text-ink">
                        {piece.productNameBn} ({piece.pieceNo})
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        সদস্য: {piece.wearerNameBn} ·{' '}
                        {piece.fabricSource === 'customer' ? 'নিজস্ব কাপড়' : piece.fabricNameBn ?? 'দোকানের কাপড়'}
                      </div>
                    </td>
                    <td className="py-1.5 text-right money font-medium text-ink">
                      <MoneyText minor={piece.stitchingMinor + piece.fabricMinor + piece.extrasMinor} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-1 text-xs total">
            <div className="flex justify-between">
              <span className="text-ink-muted">মোট বিল ({toBnDigits(order.pieces.length)} টি পোশাক)</span>
              <MoneyText minor={order.totalMinor} className="font-semibold text-ink" />
            </div>
            {payment && (
              <div className="flex justify-between text-forest font-semibold py-1 border-y border-dashed border-line-strong">
                <span>এই রসিদে জমা ({payment.methodLabelBn})</span>
                <MoneyText minor={payment.amountMinor} />
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-ink-muted">সর্বমোট পরিশোধ</span>
              <MoneyText minor={order.paidMinor} className="font-medium text-forest" />
            </div>
            <div className="flex justify-between font-bold text-ink pt-1 border-t border-line">
              <span>বর্তমান বকেয়া</span>
              <MoneyText minor={order.dueMinor} />
            </div>
          </div>

          <footer className="pt-3 border-t border-dashed border-line-strong text-[11px] text-ink-muted space-y-1 text-center">
            <p>
              মাপ পদ্ধতি: {uniqueModes.join(' / ')}
            </p>
            <p>অনুমোদিত মাপ পথ কেবল অনলাইনে নিজে মাপ দেওয়া অথবা দোকানে এসে মাপ দেওয়া।</p>
            <p className="font-medium text-ink pt-1">
              {BRAND_DIRECTORY.primaryNameBn}-এর সাথে থাকার জন্য ধন্যবাদ।
            </p>
          </footer>
        </article>

        <div className="px-5 py-3.5 border-t border-line bg-ivory flex flex-wrap justify-end gap-2 no-print">
          <button
            type="button"
            onClick={onClose}
            className="border border-line-strong text-ink bg-white hover:bg-forest-soft px-4 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            বন্ধ করুন
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>রসিদ প্রিন্ট করুন</span>
          </button>
        </div>
      </div>
    </div>
  );
}
