import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCw, Trash2 } from 'lucide-react';
import { toBnDigits } from '../../domain/format';
import { QuoteBreakdown } from '../../domain/types';
import { tailorService } from '../../services';
import { useApp } from '../../state/AppContext';
import { DemoNotice, MoneyText } from '../DesignPrimitives';
import { LuxuryLogoLoader } from '../ui/LuxuryLogoLoader';
import { MobilePageHeader, MobileStickyActions } from '../mobile';
import { computeCartLineTotalMinor, measurementModeLabelBn } from './checkoutHelpers';

/**
 * বসুন্ধরা টেইলার্স — ০৫-চেকআউট / অর্ডার ব্যাগ (/cart)
 * ক্রম: ০১ পোশাকের সারি → ০২ সারাংশ ও চেকআউটে যাওয়া।
 * UI থেকে সরাসরি fetch বা localStorage নিষিদ্ধ; কেবল tailorService পোর্ট ব্যবহৃত।
 */
export function CartPageSection() {
  const { cart, cartLoading, cartError, refreshCart, navigate, showToast } = useApp();
  const [quote, setQuote] = useState<QuoteBreakdown | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const quoteSeq = useRef(0);

  const loadQuote = useCallback(async () => {
    const seq = (quoteSeq.current += 1);
    setQuoteError(null);
    try {
      const next = await tailorService.previewQuote(cart, 'pickup');
      if (quoteSeq.current !== seq) return;
      setQuote(next);
    } catch {
      if (quoteSeq.current !== seq) return;
      setQuote(null);
      setQuoteError('খরচের সারাংশ হিসাব করা যায়নি। আবার চেষ্টা করুন।');
    }
  }, [cart]);

  useEffect(() => {
    void loadQuote();
  }, [loadQuote]);

  const handleRemove = async (id: string) => {
    if (removingId) return;
    setRemovingId(id);
    try {
      await tailorService.removeFromCart(id);
      await refreshCart();
      showToast('পোশাক ব্যাগ থেকে সরানো হয়েছে');
    } catch {
      showToast('পোশাক সরানো যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setRemovingId(null);
    }
  };

  if (cartError) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-10 py-16">
        <div
          role="alert"
          className="max-w-lg mx-auto py-10 px-6 text-center border border-danger/40 rounded-[14px] bg-danger-soft space-y-4"
        >
          <h1 className="font-display text-2xl font-bold text-ink">ব্যাগের তথ্য লোড করা যায়নি</h1>
          <p className="text-sm text-danger">{cartError}</p>
          <button
            type="button"
            onClick={() => void refreshCart()}
            className="inline-flex items-center gap-2 bg-forest hover:bg-forest-hover text-white px-6 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
            <span>আবার চেষ্টা করুন</span>
          </button>
        </div>
      </div>
    );
  }

  if (cartLoading && cart.length === 0) {
    return (
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-14" aria-busy="true">
        <LuxuryLogoLoader compact labelBn="ব্যাগ লোড হচ্ছে…" labelEn="Loading Bag…" />
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-10 py-16 text-center space-y-4 bt-fade-in">
        <h1 className="font-display text-3xl font-bold text-ink">আপনার ব্যাগ খালি</h1>
        <p className="text-sm text-ink-muted max-w-md mx-auto">
          পছন্দের পাঞ্জাবি, জুব্বা বা পায়জামা বাছাই করে মাপ দিয়ে ব্যাগে যোগ করুন।
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="bg-forest hover:bg-forest-hover text-white px-6 min-h-[48px] rounded-[10px] text-sm font-semibold cursor-pointer transition-colors"
          >
            পোশাক বাছুন
          </button>
          <button
            type="button"
            onClick={() => navigate('/custom-order')}
            className="border border-forest text-forest bg-ivory-surface hover:bg-forest-soft px-6 min-h-[48px] rounded-[10px] text-sm font-medium cursor-pointer transition-colors"
          >
            নিজের মাপে অর্ডার
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <MobilePageHeader
        title="অর্ডার ব্যাগ"
        subtitle={`${toBnDigits(cart.length)}টি পোশাকের সারি`}
        onBack={() => navigate('/readymade')}
      />
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-10 pb-24 md:pb-10 space-y-6 md:space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="hidden md:block">
            <h1 className="font-display text-3xl font-bold text-ink">অর্ডার ব্যাগ</h1>
            <p className="text-sm text-ink-muted mt-1 tabular-nums">
              মোট {toBnDigits(cart.length)}টি সারি যোগ করা আছে।
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/custom-order')}
            className="text-sm font-medium text-forest hover:underline min-h-[44px] cursor-pointer"
          >
            + আরেকটি পোশাক যোগ করুন
          </button>
        </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* ০১ • পোশাকের সারি */}
        <section aria-label="ব্যাগের পোশাকসমূহ" className="md:col-span-7 xl:col-span-8 space-y-4">
          {cart.map((line) => {
            const lineTotal = computeCartLineTotalMinor(line);
            const designList = Object.values(line.design).filter(Boolean);
            return (
              <article
                key={line.id}
                className="border border-line rounded-[14px] bg-ivory-surface p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1.5 text-sm min-w-0">
                  <h2 className="font-semibold text-lg text-ink">{line.productNameBn}</h2>
                  <p className="text-ink-muted tabular-nums">
                    কার জন্য: <strong className="text-ink">{line.wearerNameBn}</strong> · সংখ্যা:{' '}
                    {toBnDigits(line.qty)}টি
                  </p>
                  <p className="text-ink-muted">
                    কাপড়:{' '}
                    {line.fabricSource === 'customer'
                      ? line.customerFabricNote?.trim()
                        ? `নিজের কাপড় (${line.customerFabricNote.trim()}) • মূল্য শূন্য`
                        : 'নিজের কাপড় (মূল্য শূন্য)'
                      : line.fabricNameBn ?? 'দোকানের কাপড়'}
                  </p>
                  <p className="text-ink-muted">
                    মাপ: {measurementModeLabelBn(line.measurementMode, line.measurementRevision)}
                  </p>
                  <p className="text-xs text-ink-muted">
                    নকশা: {designList.length > 0 ? designList.join(' · ') : 'সাধারণ'}
                  </p>
                  {line.referencePhotoName && (
                    <p className="text-xs text-ink-muted">
                      রেফারেন্স ছবি: {line.referencePhotoName} (ডেমো মেমরি)
                    </p>
                  )}
                  {line.specialNote.trim() && (
                    <p className="text-xs text-ink-muted">নোট: {line.specialNote.trim()}</p>
                  )}
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                  <div className="font-bold text-base text-ink">
                    <MoneyText minor={lineTotal} />
                  </div>
                  <button
                    type="button"
                    disabled={removingId === line.id}
                    onClick={() => void handleRemove(line.id)}
                    className="inline-flex items-center gap-1.5 text-sm text-danger hover:underline min-h-[44px] px-2 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>{removingId === line.id ? 'সরানো হচ্ছে...' : 'সরান'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        {/* ০২ • সারাংশ */}
        <aside
          aria-label="খরচের সারাংশ"
          className="md:col-span-5 xl:col-span-4 md:sticky md:top-20 xl:top-24 border border-line rounded-[14px] bg-ivory-surface p-5 sm:p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-ink">সারাংশ</h2>

          {quoteError ? (
            <div role="alert" className="p-3 rounded-[10px] bg-danger-soft text-danger text-sm space-y-2">
              <p>{quoteError}</p>
              <button
                type="button"
                onClick={() => void loadQuote()}
                className="text-xs font-semibold underline cursor-pointer"
              >
                আবার হিসাব করুন
              </button>
            </div>
          ) : quote ? (
            <>
              <dl className="space-y-2 text-sm border-b border-line pb-4">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">সেলাই মজুরি</dt>
                  <dd>
                    <MoneyText minor={quote.stitchingMinor} />
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">কাপড়</dt>
                  <dd>
                    <MoneyText minor={quote.fabricMinor} />
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">অতিরিক্ত কাজ</dt>
                  <dd>
                    <MoneyText minor={quote.extrasMinor} />
                  </dd>
                </div>
              </dl>

              <div className="flex justify-between font-bold text-lg text-ink">
                <span>মোট (ডেলিভারি ছাড়া)</span>
                <MoneyText minor={quote.totalMinor} />
              </div>
            </>
          ) : (
            <div className="h-28 bg-forest-soft/50 rounded-[10px] animate-pulse" aria-busy="true" />
          )}

          <button
            type="button"
            disabled={Boolean(quoteError) || !quote}
            onClick={() => navigate('/checkout')}
            className="w-full bg-forest hover:bg-forest-hover disabled:opacity-60 text-white font-semibold min-h-[48px] rounded-[10px] text-sm cursor-pointer transition-colors"
          >
            চেকআউটে যান →
          </button>

          <p className="text-xs text-ink-muted leading-relaxed">
            পরবর্তী ধাপে ডেলিভারি পদ্ধতি ও চাহিদার তারিখ দিয়ে অর্ডার অনুরোধ পাঠাতে পারবেন। এখন কোনো টাকা কাটা হবে না।
          </p>
        </aside>
      </div>

        <DemoNotice />
      </div>

      <MobileStickyActions aboveNav>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] text-ink-muted leading-tight">মোট (ডেলিভারি ছাড়া)</div>
            <div className="text-base font-bold text-ink tabular-nums truncate">
              {quote ? <MoneyText minor={quote.totalMinor} /> : '…'}
            </div>
          </div>
          <button
            type="button"
            disabled={Boolean(quoteError) || !quote}
            onClick={() => navigate('/checkout')}
            className="bg-forest hover:bg-forest-hover disabled:opacity-60 text-white font-semibold min-h-[48px] px-5 rounded-[10px] text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            চেকআউটে যান →
          </button>
        </div>
      </MobileStickyActions>
    </>
  );
}
