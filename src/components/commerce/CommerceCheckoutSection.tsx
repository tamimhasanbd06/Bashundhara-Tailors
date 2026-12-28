'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import type {
  CommerceOrder,
  CommerceOrderItem,
  CommerceOrderStatusEntry,
  CommerceQuoteResponse,
  DirectCheckoutPayload,
} from '../../domain/commerce';
import {
  clearCustomTailoringDraft,
  clearDirectCheckout,
  clearReadymadeCart,
  getDirectCheckout,
  getReadymadeCart,
} from '../../services/commerceClient';
import { formatMoneyLocale, t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { CustomSelect } from '../forms';
import { CommerceOrderTimelineCard } from './CommerceOrderTimelineCard';

type DeliveryMethod = 'pickup' | 'courier_narayanganj' | 'courier_bd';
type PaymentMethod = 'cash_on_delivery' | 'bkash_sim' | 'nagad_sim' | 'bank_sim';

export function CommerceCheckoutSection() {
  const { locale, navigate, session, showToast } = useApp();
  const [payload, setPayload] = useState<DirectCheckoutPayload | null>(null);
  const [quote, setQuote] = useState<CommerceQuoteResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState(session.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('courier_narayanganj');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash_on_delivery');
  const [discountCode, setDiscountCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{
    order: CommerceOrder;
    items: CommerceOrderItem[];
    history: CommerceOrderStatusEntry[];
  } | null>(null);

  const idempotencyKeyRef = useRef<string>('');
  useEffect(() => {
    idempotencyKeyRef.current = `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }, []);

  useEffect(() => {
    if (session.displayName && !customerName) {
      setCustomerName(session.displayName);
    }
  }, [session.displayName, customerName]);

  useEffect(() => {
    const direct = getDirectCheckout();
    if (direct && (direct.readymade_items?.length || direct.custom_config)) {
      setPayload(direct);
      return;
    }
    const bag = getReadymadeCart();
    if (bag.length > 0) {
      setPayload({
        source: 'readymade_cart',
        created_at: new Date().toISOString(),
        readymade_items: bag.map((i) => ({ variant_id: i.variant_id, qty: i.qty })),
      });
      return;
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!payload) return;
    let active = true;
    const loadQuote = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/commerce/custom-tailoring', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'bt-web',
          },
          body: JSON.stringify({
            readymade_items: payload.readymade_items,
            custom_config: payload.custom_config,
            delivery_method: deliveryMethod,
            discount_code: appliedCoupon || undefined,
          }),
        });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? 'Unable to verify pricing.');
          setQuote(null);
        } else {
          setQuote(data as CommerceQuoteResponse);
        }
      } catch {
        if (active) setError(t(locale, 'সার্ভার থেকে মূল্য যাচাই করা যায়নি।', 'Unable to verify quote from server.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadQuote();
    return () => {
      active = false;
    };
  }, [payload, deliveryMethod, appliedCoupon, locale]);

  const deliveryOptions = useMemo(
    () => [
      {
        value: 'courier_narayanganj',
        labelBn: 'নারায়ণগঞ্জ কুরিয়ার (৳৮০ / ৳১২,০০০+ ফ্রি)',
        labelEn: 'Narayanganj Courier (৳80 / Free ৳12,000+)',
      },
      {
        value: 'courier_bd',
        labelBn: 'সারা বাংলাদেশ কুরিয়ার (৳১৪০ / ৳১২,০০০+ ফ্রি)',
        labelEn: 'Nationwide Courier (৳140 / Free ৳12,000+)',
      },
      {
        value: 'pickup',
        labelBn: 'দোকান থেকে সংগ্রহ (ফ্রি — মাদানী নগর)',
        labelEn: 'Workshop Pickup (Free — Madani Nagar)',
      },
    ],
    [],
  );

  const paymentOptions = useMemo(
    () => [
      {
        value: 'cash_on_delivery',
        labelBn: 'ক্যাশ অন ডেলিভারি (সিমুলেশন)',
        labelEn: 'Cash on Delivery (Simulated)',
      },
      {
        value: 'bkash_sim',
        labelBn: 'বিকাশ পেমেন্ট (সিমুলেশন)',
        labelEn: 'bKash Payment (Simulated)',
      },
      {
        value: 'nagad_sim',
        labelBn: 'নগদ পেমেন্ট (সিমুলেশন)',
        labelEn: 'Nagad Payment (Simulated)',
      },
      {
        value: 'bank_sim',
        labelBn: 'ব্যাংক ট্রান্সফার (সিমুলেশন)',
        labelEn: 'Bank Transfer (Simulated)',
      },
    ],
    [],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!payload || !quote || submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/commerce/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
          'X-Idempotency-Key': idempotencyKeyRef.current,
        },
        body: JSON.stringify({
          idempotency_key: idempotencyKeyRef.current,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          customer_email: customerEmail.trim(),
          delivery_method: deliveryMethod,
          delivery_address: deliveryAddress.trim(),
          payment_method: paymentMethod,
          discount_code: appliedCoupon || undefined,
          notes: notes.trim(),
          readymade_items: payload.readymade_items,
          custom_config: payload.custom_config,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? t(locale, 'অর্ডার সম্পন্ন করা যায়নি।', 'Order could not be placed.'));
        return;
      }

      setConfirmed({
        order: data.order,
        items: data.items,
        history: data.history,
      });

      // Strictly preserve existing readymade cart when checking out via Buy Now or Custom Tailoring
      clearDirectCheckout();
      if (payload.source === 'readymade_cart') {
        clearReadymadeCart();
      } else if (payload.source === 'custom_tailoring') {
        clearCustomTailoringDraft();
      }
      showToast(t(locale, 'আপনার অর্ডার সফলভাবে নিশ্চিত হয়েছে।', 'Your order has been confirmed.'));
    } catch {
      setError(t(locale, 'নেটওয়ার্ক ত্রুটি হয়েছে। আবার চেষ্টা করুন।', 'Network error. Please retry.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="bg-ivory min-h-[75vh] py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="rounded-[16px] border border-gold-border bg-ivory-surface p-6 sm:p-8 shadow-[var(--shadow-card)] text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-forest-soft text-forest mx-auto inline-flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>
            <h1 className="font-serif text-3xl font-semibold text-ink">
              {t(locale, 'অর্ডার নিশ্চিত হয়েছে!', 'Order Confirmed!')}
            </h1>
            <p className="text-sm text-ink-muted">
              {t(locale, 'অর্ডার নম্বর:', 'Order Number:')}{' '}
              <strong className="font-mono text-forest text-base">{confirmed.order.order_no}</strong>
            </p>
            <p className="text-xs text-ink-muted">
              {t(
                locale,
                'পেমেন্ট সিমুলেশন — এটি ডেমো সংস্করণ, কোনো বাস্তব টাকা কাটা হয়নি।',
                'Simulated payment notice — no real charge was processed.',
              )}
            </p>
          </div>

          <CommerceOrderTimelineCard
            order={confirmed.order}
            items={confirmed.items}
            history={confirmed.history}
            locale={locale}
          />

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/track-order')}
              className="min-h-[46px] px-6 rounded-[10px] bg-forest text-ivory text-sm font-semibold cursor-pointer"
            >
              {t(locale, 'অর্ডার ট্র্যাক করুন', 'Track Order')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/readymade')}
              className="min-h-[46px] px-6 rounded-[10px] border border-forest text-forest text-sm font-semibold cursor-pointer"
            >
              {t(locale, 'আরও পোশাক দেখুন', 'Continue Shopping')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!loading && !payload) {
    return (
      <div className="bg-ivory min-h-[70vh] py-20 text-center px-4">
        <h1 className="font-serif text-3xl font-semibold text-ink">
          {t(locale, 'চেকআউটে কোনো আইটেম নেই', 'No Items Selected for Checkout')}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          {t(
            locale,
            'রেডিমেড পোশাক বা কাস্টম টেইলারিং থেকে পছন্দের পোশাক বেছে নিন।',
            'Choose a readymade design or configure a bespoke garment first.',
          )}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/readymade')}
            className="min-h-[46px] px-6 rounded-[10px] bg-forest text-ivory text-sm font-semibold cursor-pointer"
          >
            {t(locale, 'রেডিমেড পোশাক', 'Browse Readymade')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/custom-tailoring')}
            className="min-h-[46px] px-6 rounded-[10px] border border-forest text-forest text-sm font-semibold cursor-pointer"
          >
            {t(locale, 'কাস্টম টেইলারিং', 'Start Custom Tailoring')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-ivory min-h-[80vh] pb-16">
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-4">
        <button
          type="button"
          onClick={() =>
            navigate(payload?.source === 'custom_tailoring' ? '/custom-tailoring' : '/readymade')
          }
          className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-forest min-h-[44px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {t(locale, 'পেছনে ফিরুন', 'Back')}
        </button>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-ink">
          {t(locale, 'চেকআউট ও অর্ডার নিশ্চিতকরণ', 'Checkout & Order Confirmation')}
        </h1>
        {payload?.source === 'buy_now' && (
          <p className="mt-1 text-xs font-medium text-forest">
            {t(
              locale,
              'সরাসরি ক্রয় (Buy Now) — আপনার বিদ্যমান রেডিমেড কার্ট অপরিবর্তিত থাকবে।',
              'Direct Buy Now — your existing readymade bag stays intact.',
            )}
          </p>
        )}
      </div>

      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 pt-4">
        {error && (
          <div className="mb-6 rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Customer & Delivery Details */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-[16px] border border-line bg-ivory-surface p-5 sm:p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-ink">
                {t(locale, 'গ্রাহকের তথ্য', 'Customer Details')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-semibold text-ink-muted mb-1">
                    {t(locale, 'পূর্ণ নাম *', 'Full Name *')}
                  </label>
                  <input
                    id="chk-name"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-[10px] border border-line bg-ivory text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="chk-phone" className="block text-xs font-semibold text-ink-muted mb-1">
                    {t(locale, 'মোবাইল নম্বর *', 'Phone Number *')}
                  </label>
                  <input
                    id="chk-phone"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full min-h-[44px] px-3.5 rounded-[10px] border border-line bg-ivory text-sm text-ink tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="chk-email" className="block text-xs font-semibold text-ink-muted mb-1">
                  {t(locale, 'ইমেইল (ঐচ্ছিক)', 'Email (optional)')}
                </label>
                <input
                  id="chk-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-[10px] border border-line bg-ivory text-sm text-ink"
                />
              </div>
            </div>

            <div className="rounded-[16px] border border-line bg-ivory-surface p-5 sm:p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-ink">
                {t(locale, 'ডেলিভারি ও পেমেন্ট', 'Delivery & Payment')}
              </h2>
              <CustomSelect
                label={t(locale, 'ডেলিভারি পদ্ধতি', 'Delivery Method')}
                value={deliveryMethod}
                onChange={(val) => setDeliveryMethod(val as DeliveryMethod)}
                options={deliveryOptions.map((o) => ({
                  value: o.value,
                  labelBn: locale === 'en' ? o.labelEn : o.labelBn,
                }))}
              />

              {deliveryMethod !== 'pickup' && (
                <div>
                  <label htmlFor="chk-addr" className="block text-xs font-semibold text-ink-muted mb-1">
                    {t(locale, 'সম্পূর্ণ ঠিকানা *', 'Full Delivery Address *')}
                  </label>
                  <textarea
                    id="chk-addr"
                    required
                    rows={3}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[10px] border border-line bg-ivory text-sm text-ink"
                  />
                </div>
              )}

              <CustomSelect
                label={t(locale, 'পেমেন্ট মাধ্যম', 'Payment Method')}
                value={paymentMethod}
                onChange={(val) => setPaymentMethod(val as PaymentMethod)}
                options={paymentOptions.map((o) => ({
                  value: o.value,
                  labelBn: locale === 'en' ? o.labelEn : o.labelBn,
                }))}
              />

              <div>
                <label htmlFor="chk-notes" className="block text-xs font-semibold text-ink-muted mb-1">
                  {t(locale, 'অতিরিক্ত নির্দেশনা (ঐচ্ছিক)', 'Order Notes (optional)')}
                </label>
                <input
                  id="chk-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-[10px] border border-line bg-ivory text-sm text-ink"
                />
              </div>
            </div>
          </div>

          {/* Verified Order Summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-[100px] rounded-[16px] border border-gold-border/60 bg-ivory-surface shadow-[var(--shadow-card)] overflow-hidden">
            <div className="bg-midnight text-ivory px-5 py-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-gold-light font-semibold">
                {t(locale, 'সার্ভার-যাচাইকৃত সারাংশ', 'VERIFIED ORDER SUMMARY')}
              </p>
            </div>
            <div className="p-5 space-y-4">
              {loading ? (
                <p className="text-sm text-ink-muted py-6 text-center">
                  {t(locale, 'মূল্য যাচাই হচ্ছে…', 'Verifying prices…')}
                </p>
              ) : quote ? (
                <>
                  {(() => {
                    const hasEstimate = quote.items.some(
                      (it) => it.custom_snapshot?.price_is_estimate === true,
                    );
                    return (
                      <>
                        {hasEstimate && (
                          <div className="rounded-[10px] border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 leading-snug">
                            <p className="font-semibold">
                              {t(
                                locale,
                                'আনুমানিক মোট (শোরুম মাপ অপেক্ষমাণ)',
                                'Estimated Total (Showroom Measurement Pending)',
                              )}
                            </p>
                            <p className="mt-0.5 text-amber-900">
                              {t(
                                locale,
                                'অর্ডারটি "মাপ অপেক্ষমাণ" অবস্থায় থাকবে। কর্মীরা মাপ নিয়ে অনুমোদন না করা পর্যন্ত কাটিং শুরু বা চূড়ান্ত মূল্য নিশ্চিত করা হবে না।',
                                'Your order will stay in Measurement Pending status until staff measure and approve your fit and final price.',
                              )}
                            </p>
                          </div>
                        )}

                        <ul className="divide-y divide-line">
                          {quote.items.map((it, idx) => (
                            <li key={idx} className="py-3 flex justify-between gap-3 text-sm">
                              <div className="min-w-0">
                                <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-forest-soft text-forest mb-1">
                                  {it.item_type === 'READYMADE'
                                    ? t(locale, 'রেডিমেড', 'Readymade')
                                    : t(locale, 'কাস্টম', 'Custom')}
                                </span>
                                <p className="font-medium text-ink leading-snug">
                                  {locale === 'en' ? it.summary_en : it.summary_bn}
                                </p>
                                <p className="text-xs text-ink-muted tabular-nums">
                                  {formatMoneyLocale(it.unit_price_bdt, locale)} × {it.qty}
                                  {it.custom_snapshot?.price_is_estimate
                                    ? ` · ${t(locale, 'আনুমানিক', 'Est.')}`
                                    : ''}
                                </p>
                              </div>
                              <span className="font-semibold text-ink tabular-nums shrink-0">
                                {formatMoneyLocale(it.line_total_bdt, locale)}
                              </span>
                            </li>
                          ))}
                        </ul>

                        {/* Coupon */}
                        <div className="flex gap-2 pt-2 border-t border-line">
                          <div className="relative flex-1">
                            <Tag className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                            <input
                              type="text"
                              value={discountCode}
                              onChange={(e) => setDiscountCode(e.target.value)}
                              placeholder={t(locale, 'কুপন (যেমন HERITAGE5)', 'Promo (e.g. HERITAGE5)')}
                              className="w-full min-h-[42px] pl-9 pr-3 rounded-[10px] border border-line bg-ivory text-xs uppercase"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setAppliedCoupon(discountCode.trim().toUpperCase())}
                            className="min-h-[42px] px-4 rounded-[10px] border border-forest text-forest text-xs font-semibold cursor-pointer"
                          >
                            {t(locale, 'প্রয়োগ', 'Apply')}
                          </button>
                        </div>

                        <div className="space-y-1.5 text-sm border-t border-line pt-3 tabular-nums">
                          <div className="flex justify-between text-ink-muted">
                            <span>{t(locale, 'উপমোট', 'Subtotal')}</span>
                            <span>{formatMoneyLocale(quote.subtotal_bdt, locale)}</span>
                          </div>
                          {quote.discount_bdt > 0 && (
                            <div className="flex justify-between text-forest font-medium">
                              <span>
                                {t(locale, 'ছাড়', 'Discount')} ({quote.discount_code})
                              </span>
                              <span>−{formatMoneyLocale(quote.discount_bdt, locale)}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-ink-muted">
                            <span>{t(locale, 'ডেলিভারি চার্জ', 'Delivery Fee')}</span>
                            <span>{formatMoneyLocale(quote.delivery_fee_bdt, locale)}</span>
                          </div>
                          <div className="flex justify-between items-baseline pt-2 border-t border-line font-bold text-lg text-ink">
                            <span>
                              {hasEstimate
                                ? t(locale, 'আনুমানিক সর্বমোট', 'Estimated Total')
                                : t(locale, 'সর্বমোট (যাচাইকৃত)', 'Verified Total')}
                            </span>
                            <span className={hasEstimate ? 'text-amber-800' : 'text-forest'}>
                              {formatMoneyLocale(quote.total_bdt, locale)}
                            </span>
                          </div>
                        </div>
                      </>
                    );
                  })()}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[52px] rounded-[12px] bg-midnight hover:bg-forest text-ivory text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-gold-light" aria-hidden="true" />
                    {submitting
                      ? t(locale, 'অর্ডার প্রক্রিয়াকরণ হচ্ছে…', 'Confirming Order…')
                      : t(locale, 'অর্ডার নিশ্চিত করুন', 'Confirm Order')}
                  </button>

                  <p className="text-[11px] text-ink-muted flex items-start gap-1.5 leading-snug">
                    <ShieldCheck className="w-4 h-4 text-forest shrink-0 mt-0.5" aria-hidden="true" />
                    {t(
                      locale,
                      'ডেমো পেমেন্ট সিমুলেশন — কোনো বাস্তব লেনদেন সম্পন্ন হয় না। অর্ডারের প্রতিটি মূল্য সার্ভার থেকে যাচাইকৃত।',
                      'Simulated payment mode — no real charges occur. All pricing and stock are verified atomically on the server.',
                    )}
                  </p>
                </>
              ) : null}
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
