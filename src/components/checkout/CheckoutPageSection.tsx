import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCw } from 'lucide-react';
import { toBnDigits, todayIsoDhaka } from '../../domain/format';
import { DeliveryMethod, QuoteBreakdown } from '../../domain/types';
import { tailorService } from '../../services';
import { useApp } from '../../state/AppContext';
import { DemoNotice, MoneyText } from '../DesignPrimitives';
import {
  CheckoutFieldKey,
  DELIVERY_OPTIONS,
  defaultRequestedDateIso,
  measurementModeLabelBn,
  sanitizeDemoCustomerName,
  validateCheckoutForm,
} from './checkoutHelpers';

/**
 * বসুন্ধরা টেইলার্স — ০৫-চেকআউট / অর্ডার অনুরোধ (/checkout)
 * ক্রম: ০১ যোগাযোগ ও ডেলিভারি → ০২ তারিখ → ০৩ দাম (কোটেশন) → ০৪ অনুমোদন ও জমা।
 * UI থেকে সরাসরি fetch বা localStorage নিষিদ্ধ; কেবল tailorService পোর্ট ব্যবহৃত।
 */
export function CheckoutPageSection() {
  const { cart, cartLoading, session, refreshCart, navigate, showToast } = useApp();
  const [name, setName] = useState(() =>
    session.role === 'customer' ? sanitizeDemoCustomerName(session.displayName) : '',
  );
  const [mobile, setMobile] = useState(() =>
    session.customerId === 'C1'
      ? '01700000001'
      : session.customerId === 'C2'
        ? '01700000002'
        : '',
  );
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('pickup');
  const [address, setAddress] = useState('');
  const [requestedDate, setRequestedDate] = useState(() => defaultRequestedDateIso(7));
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [quote, setQuote] = useState<QuoteBreakdown | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<CheckoutFieldKey, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const keyRef = useRef(`req-${Date.now()}-${Math.floor(Math.random() * 10000)}`);
  const quoteSeq = useRef(0);

  const loadQuote = useCallback(async () => {
    if (cart.length === 0) {
      setQuote(null);
      return;
    }
    const seq = (quoteSeq.current += 1);
    setQuoteError(null);
    try {
      const next = await tailorService.previewQuote(cart, deliveryMethod);
      if (quoteSeq.current !== seq) return;
      setQuote(next);
    } catch {
      if (quoteSeq.current !== seq) return;
      setQuote(null);
      setQuoteError('কোটেশন হিসাব করা যায়নি। আবার চেষ্টা করুন।');
    }
  }, [cart, deliveryMethod]);

  useEffect(() => {
    void loadQuote();
  }, [loadQuote]);

  const clearFieldError = (key: CheckoutFieldKey) => {
    if (!fieldErrors[key]) return;
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  if (cartLoading && cart.length === 0) {
    return (
      <div className="max-w-[1000px] mx-auto px-4 md:px-6 py-10 space-y-6" aria-busy="true">
        <div className="h-9 w-72 bg-forest-soft/60 rounded animate-pulse" />
        <div className="h-64 bg-forest-soft/50 rounded-[14px] border border-line animate-pulse" />
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-[800px] mx-auto px-4 md:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-ink">চেকআউটের জন্য ব্যাগ খালি</h1>
        <p className="text-sm text-ink-muted">আগে পছন্দের পোশাক ব্যাগে যোগ করুন।</p>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="bg-forest hover:bg-forest-hover text-white px-6 min-h-[48px] rounded-[10px] text-sm font-medium cursor-pointer"
        >
          পোশাক বাছুন
        </button>
      </div>
    );
  }

  const handleSubmit = async () => {
    if (submitting) return;
    setError(null);
    const checked = validateCheckoutForm({
      customerName: name,
      customerMobile: mobile,
      deliveryMethod,
      deliveryAddress: address,
      requestedDate,
      confirmed,
      minDateIso: todayIsoDhaka(),
    });
    setFieldErrors(checked.fieldErrors);
    if (checked.firstError) {
      setError(checked.firstError);
      return;
    }

    setSubmitting(true);
    try {
      const order = await tailorService.submitOrderRequest({
        deliveryMethod,
        deliveryAddress: deliveryMethod === 'delivery' ? address.trim() : undefined,
        requestedDate,
        customerName: name.trim(),
        customerMobile: checked.normalizedMobile,
        quoteVersion: quote?.quoteVersion ?? 'Q-1',
        notes: notes.trim() || undefined,
        idempotencyKey: keyRef.current,
      });
      await refreshCart();
      showToast(`অর্ডার অনুরোধ ${order.id} পাঠানো হয়েছে`);
      navigate(`/confirmation?id=${encodeURIComponent(order.id)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'অনুরোধ পাঠানো যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1000px] mx-auto px-4 md:px-6 py-10 space-y-6">
      <button
        type="button"
        onClick={() => navigate('/cart')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline min-h-[44px] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>ব্যাগে ফিরুন</span>
      </button>

      <div>
        <h1 className="font-display text-3xl font-bold text-ink">চেকআউট ও অর্ডার অনুরোধ</h1>
        <p className="text-sm text-ink-muted mt-1">
          এটি একটি অনুরোধ জমা দেওয়া। দোকান দাম ও সম্ভাব্য তারিখ যাচাই করার পর অর্ডার চূড়ান্ত হবে।
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* ০১ • যোগাযোগ ও ডেলিভারি */}
          <section
            aria-label="যোগাযোগ ও ডেলিভারি"
            className="border border-line rounded-[14px] bg-ivory-surface p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-ink">১. যোগাযোগ ও ডেলিভারি</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="bt-co-name" className="block text-sm font-medium text-ink">
                  নাম *
                </label>
                <input
                  id="bt-co-name"
                  type="text"
                  aria-invalid={Boolean(fieldErrors.customerName) || undefined}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearFieldError('customerName');
                  }}
                  placeholder="আপনার পূর্ণ নাম"
                  className={`w-full border rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm ${
                    fieldErrors.customerName ? 'border-danger' : 'border-line-strong'
                  }`}
                />
                {fieldErrors.customerName && (
                  <p role="alert" className="text-xs text-danger font-medium">
                    {fieldErrors.customerName}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="bt-co-mobile" className="block text-sm font-medium text-ink">
                  মোবাইল *
                </label>
                <input
                  id="bt-co-mobile"
                  type="tel"
                  aria-invalid={Boolean(fieldErrors.customerMobile) || undefined}
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value);
                    clearFieldError('customerMobile');
                  }}
                  placeholder="০১৭xxxxxxxx"
                  className={`w-full border rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm tabular-nums ${
                    fieldErrors.customerMobile ? 'border-danger' : 'border-line-strong'
                  }`}
                />
                {fieldErrors.customerMobile && (
                  <p role="alert" className="text-xs text-danger font-medium">
                    {fieldErrors.customerMobile}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1" role="group" aria-label="ডেলিভারি পদ্ধতি">
              {DELIVERY_OPTIONS.map((opt) => {
                const active = deliveryMethod === opt.method;
                return (
                  <button
                    key={opt.method}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setDeliveryMethod(opt.method);
                      clearFieldError('deliveryAddress');
                    }}
                    className={`p-3.5 border rounded-[10px] text-left cursor-pointer transition-colors ${
                      active
                        ? 'border-forest bg-forest-soft font-semibold text-forest'
                        : 'border-line bg-white text-ink hover:border-forest'
                    }`}
                  >
                    <div>{opt.titleBn}</div>
                    <div className="text-xs font-normal text-ink-muted mt-0.5 tabular-nums">
                      {opt.feeMinor === 0 ? (
                        opt.descBn
                      ) : (
                        <>
                          {opt.descBn} (<MoneyText minor={opt.feeMinor} />)
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {deliveryMethod === 'delivery' && (
              <div className="space-y-1">
                <label htmlFor="bt-co-address" className="block text-sm font-medium text-ink">
                  ডেলিভারি ঠিকানা *
                </label>
                <textarea
                  id="bt-co-address"
                  rows={2}
                  aria-invalid={Boolean(fieldErrors.deliveryAddress) || undefined}
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    clearFieldError('deliveryAddress');
                  }}
                  placeholder="বাড়ি, সড়ক, এলাকা ও জেলা"
                  className={`w-full border rounded-[10px] p-3 bg-white text-ink text-sm ${
                    fieldErrors.deliveryAddress ? 'border-danger' : 'border-line-strong'
                  }`}
                />
                {fieldErrors.deliveryAddress && (
                  <p role="alert" className="text-xs text-danger font-medium">
                    {fieldErrors.deliveryAddress}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* ০২ • চাহিদার তারিখ */}
          <section
            aria-label="চাহিদার তারিখ"
            className="border border-line rounded-[14px] bg-ivory-surface p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-ink">২. চাহিদার তারিখ</h2>
            <div className="space-y-1 max-w-xs">
              <label htmlFor="bt-co-date" className="block text-sm font-medium text-ink">
                কবে প্রয়োজন? *
              </label>
              <input
                id="bt-co-date"
                type="date"
                min={todayIsoDhaka()}
                aria-invalid={Boolean(fieldErrors.requestedDate) || undefined}
                value={requestedDate}
                onChange={(e) => {
                  setRequestedDate(e.target.value);
                  clearFieldError('requestedDate');
                }}
                className={`w-full border rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm tabular-nums ${
                  fieldErrors.requestedDate ? 'border-danger' : 'border-line-strong'
                }`}
              />
              {fieldErrors.requestedDate && (
                <p role="alert" className="text-xs text-danger font-medium">
                  {fieldErrors.requestedDate}
                </p>
              )}
            </div>
            <p className="text-xs text-ink-muted">
              এটি আপনার চাহিদার তারিখ। চূড়ান্ত তারিখ দোকান পর্যালোচনার পর নিশ্চিত করবে।
            </p>
            <div className="space-y-1">
              <label htmlFor="bt-co-notes" className="block text-sm font-medium text-ink">
                অতিরিক্ত নোট (ঐচ্ছিক)
              </label>
              <input
                id="bt-co-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="যেমন: সন্ধ্যার পর যোগাযোগ করবেন"
                className="w-full border border-line-strong rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm"
              />
            </div>
          </section>

          {/* ০৪ • অনুমোদন ও জমা */}
          <label
            className={`flex items-start gap-3 p-4 border rounded-[14px] bg-ivory-surface cursor-pointer text-sm ${
              fieldErrors.confirmed ? 'border-danger' : 'border-line'
            }`}
          >
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => {
                setConfirmed(e.target.checked);
                clearFieldError('confirmed');
              }}
              className="mt-1 w-4 h-4 accent-forest shrink-0"
            />
            <span className="leading-relaxed">
              তথ্য মিলিয়ে দেখেছি। আমি জানি যে এটি একটি ডেমো অর্ডার অনুরোধ এবং দোকান দাম ও তারিখ যাচাই করে নিশ্চিত করবে (এখন কোনো অর্থ পরিশোধিত হচ্ছে না)।
            </span>
          </label>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-[10px] border border-danger/40 bg-danger-soft text-danger text-sm"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={submitting || Boolean(quoteError)}
            onClick={() => void handleSubmit()}
            className="w-full sm:w-auto bg-forest hover:bg-forest-hover disabled:opacity-60 text-white font-semibold px-8 min-h-[48px] rounded-[10px] text-sm cursor-pointer transition-colors"
          >
            {submitting ? 'পাঠানো হচ্ছে...' : 'অর্ডার অনুরোধ পাঠান'}
          </button>
        </div>

        {/* ০৩ • দাম (কোটেশন) */}
        <aside
          aria-label="খরচের বিবরণ"
          className="lg:sticky lg:top-24 border border-line rounded-[14px] bg-ivory-surface p-6 text-sm space-y-4"
        >
          <div>
            <h2 className="font-display text-xl font-bold text-ink">খরচের বিবরণ</h2>
            <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
              {toBnDigits(cart.length)}টি সারি
              {quote ? ` · কোটেশন ${quote.quoteVersion}` : ''}
            </p>
          </div>

          <ul className="space-y-2 border-b border-line pb-4 text-xs text-ink-muted">
            {cart.map((item) => (
              <li key={item.id} className="space-y-0.5">
                <div className="font-medium text-ink text-sm">
                  {item.productNameBn} × {toBnDigits(item.qty)}
                </div>
                <div>{measurementModeLabelBn(item.measurementMode, item.measurementRevision)}</div>
              </li>
            ))}
          </ul>

          {quoteError ? (
            <div role="alert" className="p-3 rounded-[10px] bg-danger-soft text-danger text-xs space-y-2">
              <p>{quoteError}</p>
              <button
                type="button"
                onClick={() => void loadQuote()}
                className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>পুনরায় হিসাব করুন</span>
              </button>
            </div>
          ) : quote ? (
            <>
              <dl className="space-y-2 border-b border-line pb-4">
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
                  <dt className="text-ink-muted">বাড়তি কাজ</dt>
                  <dd>
                    <MoneyText minor={quote.extrasMinor} />
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">ডেলিভারি</dt>
                  <dd>
                    <MoneyText minor={quote.deliveryMinor} />
                  </dd>
                </div>
              </dl>

              <div className="flex justify-between font-bold text-lg text-ink">
                <span>মোট</span>
                <MoneyText minor={quote.totalMinor} />
              </div>

              <div className="flex justify-between text-xs text-ink-muted gap-3">
                <span>প্রস্তাবিত অগ্রিম (অনুমোদনসাপেক্ষ)</span>
                <MoneyText minor={quote.suggestedAdvanceMinor} />
              </div>
            </>
          ) : (
            <div className="h-32 bg-forest-soft/50 rounded-[10px] animate-pulse" aria-busy="true" />
          )}
        </aside>
      </div>

      <DemoNotice />
    </div>
  );
}
