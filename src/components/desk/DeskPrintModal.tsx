'use client';

import { useEffect, useRef } from 'react';
import { Printer, X } from 'lucide-react';
import { BRAND_DIRECTORY } from '../../data/brandDirectory';
import {
  formatDateBn,
  formatDateTimeDhaka,
  formatNumberBn,
  fromMm,
  orderStateLabelBn,
  pieceStatusLabelBn,
  toBnDigits,
} from '../../domain/format';
import { OrderRecord, PaymentEntry } from '../../domain/types';
import { MoneyText } from '../DesignPrimitives';
import { getPieceMeasurementModeNoteBn } from './deskHelpers';

export interface DeskPrintModalProps {
  mode: 'job-card' | 'receipt' | null;
  order: OrderRecord | null;
  payment: PaymentEntry | null;
  dimensionLabels: Record<string, string>;
  onClose: () => void;
  returnFocusRef?: { current: HTMLElement | null };
}

/**
 * দপ্তর প্রিন্ট মোডাল — কার্যপত্র (Job Card, A4) ও অর্থ রসিদ (Money Receipt, 80mm)।
 * @media print সমর্থনসহ; L05-মুক্ত অনুমোদিত মাপ পদ্ধতি ও ডেমো সতর্কবার্তা প্রদর্শন করে।
 */
export function DeskPrintModal({
  mode,
  order,
  payment,
  dimensionLabels,
  onClose,
  returnFocusRef,
}: DeskPrintModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!order || !mode) return;
    closeBtnRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('receipt-modal-open');

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove('receipt-modal-open');
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      returnFocusRef?.current?.focus();
    };
  }, [order, mode, onClose, returnFocusRef]);

  if (!order || !mode) return null;

  const primaryBranch = BRAND_DIRECTORY.branches[0];
  const isJobCard = mode === 'job-card';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block"
      role="dialog"
      aria-modal="true"
      aria-labelledby="desk-print-title"
      onClick={onClose}
    >
      <div
        className={`w-full rounded-[14px] border border-line bg-ivory-surface shadow-2xl overflow-hidden print:max-w-none print:rounded-none print:border-0 print:shadow-none ${
          isJobCard ? 'max-w-[780px]' : 'max-w-[540px]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-line bg-ivory flex items-center justify-between gap-3 no-print">
          <h2 id="desk-print-title" className="font-display text-lg font-bold text-ink">
            {isJobCard
              ? `কার্যপত্র (Job Card) — ${order.id}`
              : payment
                ? `অর্থ রসিদ — ${payment.receiptNo}`
                : `অর্ডার স্লিপ — ${order.id}`}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="প্রিন্ট ভিউ বন্ধ করুন"
            className="w-10 h-10 inline-flex items-center justify-center rounded-[8px] border border-line text-ink hover:bg-forest-soft cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto print:max-h-none print:overflow-visible bg-white">
          {isJobCard ? (
            <article className="invoice demo p-6 space-y-5 text-sm text-ink">
              <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-line-strong pb-4">
                <div className="space-y-1">
                  <div className="font-display text-2xl font-bold text-ink">
                    {BRAND_DIRECTORY.primaryNameBn}
                  </div>
                  <p className="text-xs text-ink-muted">{primaryBranch.addressBn}</p>
                  <p className="text-xs text-ink-muted tabular-nums">
                    হটলাইন: {primaryBranch.hotlinesBn.join(' / ')}
                  </p>
                </div>
                <div className="text-left sm:text-right space-y-1">
                  <div className="font-display text-lg font-bold text-forest">কার্যপত্র (Job Card)</div>
                  <div className="text-xs font-semibold text-warn">নমুনা নথি • অভ্যন্তরীণ কপি</div>
                  <div className="text-xs text-ink-muted tabular-nums">অর্ডার: {order.id}</div>
                </div>
              </header>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border border-line rounded-[10px] p-3.5 bg-ivory/60">
                <div>
                  <dt className="text-ink-muted">গ্রাহক</dt>
                  <dd className="font-semibold text-ink">{order.customerNameBn}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">মোবাইল</dt>
                  <dd className="font-semibold text-ink tabular-nums">{order.customerMobileMasked}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">প্রত্যাশিত তারিখ</dt>
                  <dd className="font-semibold text-ink tabular-nums">
                    {formatDateBn(order.requestedDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">অর্ডারের অবস্থা</dt>
                  <dd className="font-semibold text-forest">{orderStateLabelBn(order.state)}</dd>
                </div>
              </dl>

              <div className="space-y-4">
                {order.pieces.map((piece) => {
                  const designEntries = Object.entries(piece.designSnapshot ?? {}).filter(
                    ([, val]) => Boolean(val),
                  );
                  return (
                    <section
                      key={piece.id}
                      className="border border-line-strong rounded-[10px] p-4 space-y-3 total"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
                        <div>
                          <div className="font-semibold text-ink">
                            {piece.productNameBn} ({piece.pieceNo})
                          </div>
                          <div className="text-xs text-ink-muted">
                            সদস্য: {piece.wearerNameBn} ·{' '}
                            {piece.fabricSource === 'customer'
                              ? 'নিজস্ব কাপড় (হেফাজত)'
                              : piece.fabricNameBn ?? 'দোকানের কাপড়'}
                            {piece.custodyTag ? ` · ট্যাগ: ${piece.custodyTag}` : ''}
                          </div>
                        </div>
                        <div className="text-right text-xs">
                          <div className="font-semibold text-forest">
                            {pieceStatusLabelBn(piece.status)}
                          </div>
                          <div className="text-ink-muted">
                            {getPieceMeasurementModeNoteBn(piece.measurementMode)} ·{' '}
                            {piece.measurementVerified ? 'মাপ যাচাইকৃত' : 'মাপ যাচাই বাকি'}
                          </div>
                        </div>
                      </div>

                      {designEntries.length > 0 && (
                        <div className="text-xs">
                          <span className="font-semibold text-ink-muted mr-2">ডিজাইন বিবরণ:</span>
                          <span className="text-ink">
                            {designEntries.map(([, val]) => val).join(' · ')}
                          </span>
                        </div>
                      )}

                      {piece.measurementSnapshot && piece.measurementSnapshot.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
                          {piece.measurementSnapshot.map((mv) => (
                            <div
                              key={mv.code}
                              className="border border-line rounded-[6px] px-2.5 py-1.5 bg-ivory/50 flex justify-between gap-2"
                            >
                              <span className="text-ink-muted">
                                {dimensionLabels[mv.code] ?? mv.code}
                              </span>
                              <span className="font-semibold text-ink">
                                {formatNumberBn(fromMm(mv.canonicalMm, 'in'), 2)}&Prime;
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-warn">
                          মাপের মান এখনো সংযুক্ত নয় (দোকানে এসে বা অনলাইনে নিজে মাপ যাচাই করুন)।
                        </p>
                      )}

                      {piece.specialNote && (
                        <p className="text-xs text-ink-muted border-t border-dashed border-line pt-2">
                          <span className="font-semibold text-ink">বিশেষ নোট:</span>{' '}
                          {piece.specialNote}
                        </p>
                      )}

                      <div className="grid grid-cols-3 gap-4 pt-3 text-[11px] text-ink-muted border-t border-dashed border-line">
                        <div>কাটিং মাস্টার: ____________</div>
                        <div>দর্জি: ____________</div>
                        <div>মান পরীক্ষা (QC): ____________</div>
                      </div>
                    </section>
                  );
                })}
              </div>

              <footer className="text-[11px] text-ink-muted border-t border-line pt-3 flex flex-wrap justify-between gap-2">
                <span>মাপ দেওয়ার অনুমোদিত পথ: অনলাইনে নিজে মাপ দেওয়া অথবা দোকানে এসে মাপ দেওয়া।</span>
                <span className="tabular-nums">মোট পোশাক: {toBnDigits(order.pieces.length)} টি</span>
              </footer>
            </article>
          ) : (
            <article className="receipt demo p-6 space-y-4 text-sm text-ink mx-auto">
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
                  <dt className="text-ink-muted">গ্রাহক</dt>
                  <dd className="font-medium text-ink">{order.customerNameBn}</dd>
                </div>
                {payment ? (
                  <>
                    <div>
                      <dt className="text-ink-muted">রসিদ নম্বর</dt>
                      <dd className="font-semibold text-ink tabular-nums">{payment.receiptNo}</dd>
                    </div>
                    <div className="text-right">
                      <dt className="text-ink-muted">তারিখ</dt>
                      <dd className="font-medium text-ink">{formatDateTimeDhaka(payment.createdAtUtc)}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">মাধ্যম</dt>
                      <dd className="font-medium text-ink">{payment.methodLabelBn}</dd>
                    </div>
                    <div className="text-right">
                      <dt className="text-ink-muted">রেফারেন্স</dt>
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
                  <span className="text-ink-muted">মোট পরিশোধ</span>
                  <MoneyText minor={order.paidMinor} className="font-medium text-forest" />
                </div>
                <div className="flex justify-between font-bold text-ink pt-1 border-t border-line">
                  <span>বর্তমান বকেয়া</span>
                  <MoneyText minor={order.dueMinor} />
                </div>
              </div>

              <footer className="pt-3 border-t border-dashed border-line-strong text-[11px] text-ink-muted text-center space-y-1">
                <p>মাপ পদ্ধতি: অনলাইনে নিজে অথবা দোকানে এসে (দপ্তর কপি)।</p>
                {payment && <p>সংগ্রহকারী: {payment.collectedBy}</p>}
              </footer>
            </article>
          )}
        </div>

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
            <span>{isJobCard ? 'কার্যপত্র প্রিন্ট করুন' : 'রসিদ প্রিন্ট করুন'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
