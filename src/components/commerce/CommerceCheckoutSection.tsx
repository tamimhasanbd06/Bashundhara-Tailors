'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Printer,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import type {
  CommerceOrder,
  CommerceOrderItem,
  CommerceOrderStatusEntry,
  CommercePaymentRecord,
  CommerceQuoteResponse,
  DirectCheckoutPayload,
  PaymentProviderId,
} from '../../domain/commerce';
import {
  clearCustomTailoringDraft,
  clearDirectCheckout,
  clearReadymadeCart,
  getDirectCheckout,
  getReadymadeCart,
} from '../../services/commerceClient';
import {
  formatMoneyLocale,
  getDictText,
  localizeApiError,
  t,
} from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { CustomSelect } from '../forms';
import { CommerceOrderTimelineCard } from './CommerceOrderTimelineCard';
import {
  formatProviderLabel,
  PaymentSelectorPanel,
} from './PaymentSelectorPanel';
import { placeDemoOrderFromConfirmation } from '../../lib/demo-db';

type DeliveryMethod = 'pickup' | 'courier_narayanganj' | 'courier_bd';

export function CommerceCheckoutSection() {
  const { locale, navigate, session, showToast } = useApp();
  const [payload, setPayload] = useState<DirectCheckoutPayload | null>(null);
  const [quote, setQuote] = useState<CommerceQuoteResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const localeRef = useRef(locale);
  localeRef.current = locale;

  const [customerName, setCustomerName] = useState(session.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('courier_narayanganj');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [discountCode, setDiscountCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [notes, setNotes] = useState('');

  // Mandatory payment simulation state
  const [selectedProvider, setSelectedProvider] = useState<PaymentProviderId>('sslcommerz');
  const [bankCode, setBankCode] = useState('dutch_bangla_demo');
  const [paymentRecord, setPaymentRecord] = useState<CommercePaymentRecord | null>(null);
  const [paymentBusy, setPaymentBusy] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{
    order: CommerceOrder;
    items: CommerceOrderItem[];
    history: CommerceOrderStatusEntry[];
    durableStorage?: boolean;
    persistenceMode?: string;
  } | null>(null);

  const idempotencyKeyRef = useRef<string>('');
  const paymentKeyRef = useRef<string>('');
  const submitInFlightRef = useRef(false);
  const paymentInFlightRef = useRef(false);
  useEffect(() => {
    const seed = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    idempotencyKeyRef.current = `chk-${seed}`;
    paymentKeyRef.current = `pay-${seed}`;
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

  // Refresh authoritative server-side quote whenever items, delivery method, or coupon change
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
          setError(localizeApiError(data.error, localeRef.current));
          setQuote(null);
        } else {
          setQuote(data as CommerceQuoteResponse);
        }
      } catch {
        if (active) {
          setError(
            t(
              localeRef.current,
              'সার্ভার থেকে মূল্য যাচাই করা যায়নি।',
              'Unable to verify quote from server.',
            ),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadQuote();
    return () => {
      active = false;
    };
  }, [payload, deliveryMethod, appliedCoupon]);

  // Reset any stale payment intent if delivery method or coupon alters the authoritative total
  const resetPaymentIntent = (newAttemptKey = false) => {
    setPaymentRecord(null);
    if (newAttemptKey) {
      paymentKeyRef.current = `pay-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }
  };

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

  const hasEstimate = Boolean(
    quote?.items.some((it) => it.custom_snapshot?.price_is_estimate === true),
  );
  const paymentVerified = Boolean(
    paymentRecord &&
      (paymentRecord.status === 'SIMULATED_SUCCESS' ||
        paymentRecord.status === 'VERIFIED_PAID') &&
      quote &&
      paymentRecord.amount_bdt === quote.total_bdt,
  );
  const canSubmitOrder = Boolean(quote && !loading && !submitting && (hasEstimate || paymentVerified));

  const handleStartPayment = async () => {
    if (!payload || !quote || hasEstimate || paymentBusy || paymentInFlightRef.current) return;
    paymentInFlightRef.current = true;
    setError(null);
    setPaymentBusy(true);

    try {
      const attemptKey =
        paymentRecord?.status === 'FAILED' || paymentRecord?.status === 'CANCELLED'
          ? `pay-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
          : paymentKeyRef.current;
      paymentKeyRef.current = attemptKey;

      const createRes = await fetch('/api/commerce/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
          'X-Idempotency-Key': attemptKey,
        },
        body: JSON.stringify({
          action: 'create',
          provider: selectedProvider,
          bank_code: selectedProvider === 'bank_transfer' ? bankCode : undefined,
          idempotency_key: attemptKey,
          delivery_method: deliveryMethod,
          discount_code: appliedCoupon || undefined,
          readymade_items: payload.readymade_items,
          custom_config: payload.custom_config,
        }),
      });
      const createData = await createRes.json();
      if (!createRes.ok || !createData.payment) {
        setError(localizeApiError(createData.error, locale));
        return;
      }

      const initRes = await fetch('/api/commerce/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
        },
        body: JSON.stringify({
          action: 'initiate',
          payment_id: createData.payment.payment_id,
          provider: selectedProvider,
        }),
      });
      const initData = await initRes.json();
      if (!initRes.ok || !initData.payment) {
        setError(localizeApiError(initData.error, locale));
        return;
      }
      setPaymentRecord(initData.payment as CommercePaymentRecord);
    } catch {
      setError(getDictText('notifications', 'networkError', locale));
    } finally {
      paymentInFlightRef.current = false;
      setPaymentBusy(false);
    }
  };

  const handleSimulateOutcome = async (outcome: 'success' | 'failed' | 'cancelled') => {
    if (!paymentRecord || paymentBusy || paymentInFlightRef.current) return;
    paymentInFlightRef.current = true;
    setError(null);
    setPaymentBusy(true);

    try {
      const action = outcome === 'cancelled' ? 'cancel' : 'verify';
      const res = await fetch('/api/commerce/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
        },
        body: JSON.stringify({
          action,
          payment_id: paymentRecord.payment_id,
          provider: paymentRecord.provider,
          outcome: action === 'verify' ? outcome : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.payment) {
        setError(localizeApiError(data.error, locale));
        return;
      }
      const next = data.payment as CommercePaymentRecord;
      setPaymentRecord(next);
      if (next.status === 'SIMULATED_SUCCESS' || next.status === 'VERIFIED_PAID') {
        showToast(
          t(
            locale,
            'সিমুলেটেড পেমেন্ট সম্পন্ন হয়েছে। এখন অর্ডার নিশ্চিত করুন।',
            'Simulated payment completed. You may now confirm your order.',
          ),
        );
      }
    } catch {
      setError(getDictText('notifications', 'networkError', locale));
    } finally {
      paymentInFlightRef.current = false;
      setPaymentBusy(false);
    }
  };

  const handleQrPaymentSubmit = async (
    submittedTxRef: string,
    outcome: 'success' | 'failed',
  ) => {
    if (!payload || !quote || hasEstimate || paymentBusy || paymentInFlightRef.current) return;
    paymentInFlightRef.current = true;
    setError(null);
    setPaymentBusy(true);

    try {
      const attemptKey =
        paymentRecord?.status === 'FAILED' || paymentRecord?.status === 'CANCELLED'
          ? `pay-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
          : paymentKeyRef.current;
      paymentKeyRef.current = attemptKey;

      const createRes = await fetch('/api/commerce/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
          'X-Idempotency-Key': attemptKey,
        },
        body: JSON.stringify({
          action: 'create',
          provider: selectedProvider,
          submitted_tx_ref: submittedTxRef,
          idempotency_key: attemptKey,
          delivery_method: deliveryMethod,
          discount_code: appliedCoupon || undefined,
          readymade_items: payload.readymade_items,
          custom_config: payload.custom_config,
        }),
      });
      const createData = await createRes.json();
      if (!createRes.ok || !createData.payment) {
        setError(localizeApiError(createData.error, locale));
        return;
      }

      const initRes = await fetch('/api/commerce/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
        },
        body: JSON.stringify({
          action: 'initiate',
          payment_id: createData.payment.payment_id,
          provider: selectedProvider,
        }),
      });
      const initData = await initRes.json();
      if (!initRes.ok || !initData.payment) {
        setError(localizeApiError(initData.error, locale));
        return;
      }

      const verifyRes = await fetch('/api/commerce/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
        },
        body: JSON.stringify({
          action: 'verify',
          payment_id: initData.payment.payment_id,
          provider: selectedProvider,
          outcome,
          submitted_tx_ref: submittedTxRef,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.payment) {
        setError(localizeApiError(verifyData.error, locale));
        return;
      }

      const next = verifyData.payment as CommercePaymentRecord;
      setPaymentRecord(next);
      if (next.status === 'SIMULATED_SUCCESS' || next.status === 'VERIFIED_PAID') {
        showToast(
          t(
            locale,
            'QR ডেমো পেমেন্ট সম্পন্ন হয়েছে। এখন অর্ডার নিশ্চিত করুন।',
            'Demo QR payment completed. You may now confirm your order.',
          ),
        );
      }
    } catch {
      setError(getDictText('notifications', 'networkError', locale));
    } finally {
      paymentInFlightRef.current = false;
      setPaymentBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!payload || !quote || submitting || submitInFlightRef.current) return;

    if (!hasEstimate && !paymentVerified) {
      setError(getDictText('payment', 'blockedHelper', locale));
      return;
    }

    submitInFlightRef.current = true;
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
          payment_intent_id: hasEstimate ? undefined : paymentRecord?.payment_id,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          customer_email: customerEmail.trim(),
          delivery_method: deliveryMethod,
          delivery_address: deliveryAddress.trim(),
          payment_method: paymentRecord?.provider ?? selectedProvider,
          discount_code: appliedCoupon || undefined,
          notes: notes.trim(),
          readymade_items: payload.readymade_items,
          custom_config: payload.custom_config,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(localizeApiError(data.error, locale));
        return;
      }

      setConfirmed({
        order: data.order,
        items: data.items,
        history: data.history,
        durableStorage: data.durable_storage,
        persistenceMode: data.persistence_mode,
      });

      // Mirror confirmed order into the 24-hour browser-local demo database (non-fatal).
      // Server-side validation & mandatory 402/409 payment gate remain authoritative.
      try {
        const orderObj = data.order as CommerceOrder;
        const itemList = (data.items ?? []) as CommerceOrderItem[];
        const isPendingQuote = Boolean(orderObj.measurement_pending);
        const mappedPaymentStatus = isPendingQuote
          ? 'unpaid'
          : orderObj.payment_status === 'SIMULATED_SUCCESS' ||
              orderObj.payment_status === 'VERIFIED_PAID'
            ? 'SIMULATED_SUCCESS'
            : orderObj.payment_status === 'FAILED'
              ? 'SIMULATED_FAILED'
              : orderObj.payment_status === 'CANCELLED'
                ? 'CANCELLED'
                : 'initiated';
        const normalizeProvider = (m: CommerceOrder['payment_method']): PaymentProviderId => {
          if (m === 'cash_on_delivery') return 'cash';
          if (m === 'bkash_sim') return 'bkash';
          if (m === 'nagad_sim') return 'nagad';
          if (m === 'bank_sim') return 'bank_transfer';
          return m;
        };
        await placeDemoOrderFromConfirmation({
          idempotency_key: idempotencyKeyRef.current,
          order_no: orderObj.order_no,
          customer_id: session.customerId || orderObj.customer_id || undefined,
          customer_name: customerName.trim() || orderObj.customer_name,
          customer_phone: customerPhone.trim() || orderObj.customer_phone,
          customer_email: customerEmail.trim() || orderObj.customer_email || '',
          delivery_method: deliveryMethod,
          delivery_address: deliveryAddress.trim() || orderObj.delivery_address || '',
          discount_code: orderObj.discount_code ?? null,
          discount_bdt: Number(orderObj.discount_bdt ?? 0),
          tax_bdt: 0,
          delivery_charge_bdt: Number(orderObj.delivery_fee_bdt ?? 0),
          payment_method: normalizeProvider(orderObj.payment_method),
          payment_ref: orderObj.transaction_ref ?? orderObj.payment_id ?? null,
          payment_status: mappedPaymentStatus,
          payment_amount_bdt: isPendingQuote ? 0 : Number(orderObj.total_bdt ?? 0),
          measurement_pending: isPendingQuote,
          notes: notes.trim(),
          items: itemList.map((it) => {
            if (it.item_type === 'CUSTOM' && it.custom_snapshot) {
              const cs = it.custom_snapshot;
              return {
                item_type: 'custom_tailoring' as const,
                fabric_id: cs.fabric_id,
                fabric_variant_id: cs.fabric_variant_id,
                garment_type_id: cs.garment_type_id,
                title_bn: `${cs.garment_name_bn} — ${cs.fabric_name_bn}`,
                title_en: `${cs.garment_name_en} — ${cs.fabric_name_en}`,
                color_label: cs.fabric_color_bn,
                qty: it.qty,
                unit_price_bdt: it.unit_price_bdt,
                fabric_cost_bdt: cs.fabric_cost_bdt,
                tailoring_charge_bdt: cs.tailoring_charge_bdt,
                customization_charge_bdt: cs.customization_cost_bdt,
                required_yards: cs.required_yards,
              };
            }
            const rm = it.readymade_snapshot;
            return {
              item_type: 'readymade' as const,
              product_id: rm?.product_id,
              variant_id: rm?.variant_id,
              sku: rm?.sku,
              color_label: rm?.color_name_bn,
              size_code: rm?.size_code,
              title_bn: rm?.product_name_bn ?? 'রেডিমেড পোশাক',
              title_en: rm?.product_name_en ?? 'Readymade Garment',
              qty: it.qty,
              unit_price_bdt: it.unit_price_bdt,
            };
          }),
        });
      } catch {
        // Non-fatal: never block confirmed server order response
      }

      clearDirectCheckout();
      if (payload.source === 'readymade_cart') {
        clearReadymadeCart();
      } else if (payload.source === 'custom_tailoring') {
        clearCustomTailoringDraft();
      }
      showToast(
        hasEstimate
          ? t(
              locale,
              'মাপ অনুরোধ সফলভাবে জমা হয়েছে।',
              'Your measurement request has been submitted.',
            )
          : t(
              locale,
              'আপনার অর্ডার সফলভাবে নিশ্চিত হয়েছে।',
              'Your order has been confirmed.',
            ),
      );
    } catch {
      setError(getDictText('notifications', 'networkError', locale));
    } finally {
      submitInFlightRef.current = false;
      setSubmitting(false);
    }
  };

  if (confirmed) {
    const isPendingQuotation = confirmed.order.measurement_pending;
    return (
      <div className="bg-ivory min-h-screen py-10 sm:py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="rounded-[16px] border border-gold-border bg-ivory-surface p-6 sm:p-8 shadow-[var(--shadow-card)] text-center space-y-3 invoice">
            <div className="w-14 h-14 rounded-full bg-forest-soft text-forest mx-auto inline-flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
              {isPendingQuotation
                ? t(locale, 'মাপ অনুরোধ গ্রহণ হয়েছে', 'Measurement Request Received')
                : t(locale, 'অর্ডার নিশ্চিত হয়েছে!', 'Order Confirmed!')}
            </h1>
            <p className="text-sm text-ink-muted">
              {t(locale, 'অর্ডার নম্বর:', 'Order Number:')}{' '}
              <strong className="font-mono text-forest text-base">{confirmed.order.order_no}</strong>
            </p>

            {/* Printable payment/receipt details */}
            <div className="mt-4 pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-2 gap-3 text-left text-xs sm:text-sm bg-ivory rounded-[12px] p-4">
              <div>
                <span className="block text-xs text-ink-muted">
                  {getDictText('payment', 'providerLabel', locale)}
                </span>
                <strong className="text-ink">
                  {formatProviderLabel(confirmed.order.payment_method, locale)}
                </strong>
              </div>
              <div>
                <span className="block text-xs text-ink-muted">
                  {t(locale, 'পেমেন্ট অবস্থা', 'Payment Status')}
                </span>
                <strong className={isPendingQuotation ? 'text-amber-800' : 'text-forest'}>
                  {isPendingQuotation
                    ? t(locale, 'অপরিশোধিত (মাপ অপেক্ষমাণ কোটেশন)', 'Unpaid (Pending Measurement Quotation)')
                    : confirmed.order.payment_status === 'VERIFIED_PAID'
                      ? getDictText('payment', 'statusVerifiedPaid', locale)
                      : getDictText('payment', 'statusSimulatedSuccess', locale)}
                </strong>
              </div>
              {confirmed.order.payment_id && (
                <div>
                  <span className="block text-xs text-ink-muted">
                    {getDictText('payment', 'paymentIdLabel', locale)}
                  </span>
                  <strong className="font-mono text-ink">{confirmed.order.payment_id}</strong>
                </div>
              )}
              {confirmed.order.transaction_ref && (
                <div>
                  <span className="block text-xs text-ink-muted">
                    {getDictText('payment', 'txRefLabel', locale)}
                  </span>
                  <strong className="font-mono text-ink">{confirmed.order.transaction_ref}</strong>
                </div>
              )}
            </div>

            {confirmed.order.is_payment_simulation && (
              <p className="text-xs text-ink-muted">
                {getDictText('payment', 'simulationBanner', locale)}
              </p>
            )}

            {confirmed.durableStorage === false && (
              <p className="text-xs text-warn bg-warn-soft border border-gold-border/60 rounded-[8px] px-3 py-2 inline-block">
                {getDictText('payment', 'ephemeralWarning', locale)}
              </p>
            )}
          </div>

          <CommerceOrderTimelineCard
            order={confirmed.order}
            items={confirmed.items}
            history={confirmed.history}
            locale={locale}
          />

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[46px] px-5 rounded-[10px] border border-gold-border bg-ivory-surface text-ink text-sm font-semibold inline-flex items-center gap-2 cursor-pointer hover:border-forest"
            >
              <Printer className="w-4 h-4 text-forest" aria-hidden="true" />
              {getDictText('payment', 'printReceipt', locale)}
            </button>
            <button
              type="button"
              onClick={() => navigate('/track-order')}
              className="min-h-[46px] px-6 rounded-[10px] bg-forest text-ivory text-sm font-semibold cursor-pointer hover:bg-forest-hover"
            >
              {t(locale, 'অর্ডার ট্র্যাক করুন', 'Track Order')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/readymade')}
              className="min-h-[46px] px-6 rounded-[10px] border border-forest text-forest text-sm font-semibold cursor-pointer hover:bg-forest-soft"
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
      <div className="bg-ivory min-h-screen flex flex-col items-center justify-center py-16 sm:py-24 text-center px-4">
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
    <div className="bg-ivory min-h-screen pb-28 lg:pb-16">
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 pt-5 pb-3">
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
        <h1 className="mt-1 font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold text-ink">
          {t(locale, 'চেকআউট ও পেমেন্ট', 'Checkout & Payment')}
        </h1>
        {payload?.source === 'buy_now' && (
          <p className="mt-1 text-xs font-medium text-forest">
            {t(
              locale,
              'সরাসরি ক্রয় (Buy Now) — আপনার বিদ্যমান রেডিমেড ব্যাগ অপরিবর্তিত থাকবে।',
              'Direct Buy Now — your existing readymade bag stays intact.',
            )}
          </p>
        )}
      </div>

      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 pt-3">
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-[12px] border border-danger/35 bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            {error}
          </div>
        )}

        <form id="bt-commerce-checkout-form" onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-8 items-start">
          {/* Customer, Delivery & Payment Details */}
          <div className="md:col-span-7 space-y-5">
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
                {t(locale, 'ডেলিভারি তথ্য', 'Delivery Details')}
              </h2>
              <CustomSelect
                label={t(locale, 'ডেলিভারি পদ্ধতি', 'Delivery Method')}
                value={deliveryMethod}
                onChange={(val) => {
                  setDeliveryMethod(val as DeliveryMethod);
                  resetPaymentIntent(true);
                }}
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

            {/* Mandatory Payment Selection Panel (skipped only for Showroom Pending Measurement Quotations) */}
            {hasEstimate ? (
              <div className="rounded-[16px] border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950 space-y-2">
                <p className="font-semibold">
                  {t(
                    locale,
                    'শোরুম মাপ অপেক্ষমাণ কোটেশন',
                    'Showroom Measurement Pending Quotation',
                  )}
                </p>
                <p className="text-xs leading-relaxed text-amber-900">
                  {getDictText('payment', 'showroomQuotationNotice', locale)}
                </p>
              </div>
            ) : (
              <PaymentSelectorPanel
                locale={locale}
                selectedProvider={selectedProvider}
                bankCode={bankCode}
                amountBdt={quote?.total_bdt ?? 0}
                paymentRecord={paymentRecord}
                busy={paymentBusy}
                disabled={loading || !quote}
                onSelectProvider={(prov) => {
                  setSelectedProvider(prov);
                  resetPaymentIntent(true);
                }}
                onChangeBankCode={(code) => {
                  setBankCode(code);
                  resetPaymentIntent(true);
                }}
                onStartPayment={() => void handleStartPayment()}
                onSimulateOutcome={(outcome) => void handleSimulateOutcome(outcome)}
                onSubmitQrPayment={(txRef) => void handleQrPaymentSubmit(txRef, 'success')}
                onSimulateQrFailure={(txRef) => void handleQrPaymentSubmit(txRef, 'failed')}
                onResetPayment={() => resetPaymentIntent(true)}
              />
            )}
          </div>

          {/* Verified Order Summary */}
          <aside className="md:col-span-5 md:sticky md:top-[84px] xl:top-[92px] rounded-[16px] border border-gold-border/70 bg-ivory-surface shadow-[var(--shadow-card)] overflow-hidden">
            <div className="bg-midnight text-ivory px-5 py-4">
              <p className="text-xs uppercase tracking-[0.12em] text-gold-light font-semibold">
                {t(locale, 'সার্ভার-যাচাইকৃত সারাংশ', 'VERIFIED ORDER SUMMARY')}
              </p>
            </div>
            <div className="p-5 space-y-4">
              {loading ? (
                <div className="space-y-3.5 py-2" aria-busy="true" data-testid="checkout-summary-skeleton">
                  <div className="flex justify-between gap-3 py-2 border-b border-line/60">
                    <div className="space-y-2 flex-1">
                      <div className="h-3.5 w-16 rounded bg-sand/50 animate-pulse" />
                      <div className="h-4 w-3/4 rounded bg-sand/60 animate-pulse" />
                    </div>
                    <div className="h-4 w-16 rounded bg-sand/55 animate-pulse" />
                  </div>
                  <div className="space-y-2 pt-1">
                    <div className="h-3.5 w-full rounded bg-sand/45 animate-pulse" />
                    <div className="h-3.5 w-5/6 rounded bg-sand/40 animate-pulse" />
                  </div>
                  <div className="h-11 w-full rounded-[10px] bg-sand/55 animate-pulse mt-3" />
                  <p className="text-xs text-ink-muted text-center pt-1">
                    {t(locale, 'মূল্য যাচাই হচ্ছে…', 'Verifying prices…')}
                  </p>
                </div>
              ) : quote ? (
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
                    </div>
                  )}

                  <ul className="divide-y divide-line">
                    {quote.items.map((it, idx) => (
                      <li key={idx} className="py-3 flex justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-forest-soft text-forest mb-1">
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
                  <div className="space-y-1.5 pt-2 border-t border-line">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                        <input
                          type="text"
                          value={discountCode}
                          onChange={(e) => setDiscountCode(e.target.value)}
                          placeholder={t(locale, 'কুপন কোড', 'Promo code')}
                          className="w-full min-h-[42px] pl-9 pr-3 rounded-[10px] border border-line bg-ivory text-xs uppercase"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedCoupon(discountCode.trim().toUpperCase());
                          resetPaymentIntent(true);
                        }}
                        className="min-h-[42px] px-4 rounded-[10px] border border-forest text-forest text-xs font-semibold cursor-pointer hover:bg-forest-soft"
                      >
                        {t(locale, 'প্রয়োগ', 'Apply')}
                      </button>
                    </div>
                    {appliedCoupon && !quote.discount_code && (
                      <p role="status" className="text-xs text-danger font-medium" data-testid="bt-coupon-error">
                        {t(
                          locale,
                          `“${appliedCoupon}” কুপন কোডটি অবৈধ বা ন্যূনতম অর্ডার পূরণ হয়নি।`,
                          `Promo code “${appliedCoupon}” is invalid or minimum spend is not met.`,
                        )}
                      </p>
                    )}
                    {quote.discount_code && (
                      <div className="flex items-center justify-between text-xs text-forest" data-testid="bt-coupon-applied">
                        <span>
                          {t(locale, `কুপন প্রয়োগ হয়েছে: ${quote.discount_code}`, `Coupon applied: ${quote.discount_code}`)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setDiscountCode('');
                            setAppliedCoupon('');
                            resetPaymentIntent(true);
                          }}
                          className="underline cursor-pointer"
                        >
                          {t(locale, 'সরান', 'Remove')}
                        </button>
                      </div>
                    )}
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

                  <button
                    type="submit"
                    disabled={!canSubmitOrder}
                    className="hidden md:inline-flex w-full min-h-[52px] rounded-[12px] bg-midnight hover:bg-forest text-ivory text-sm font-semibold items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-4 h-4 text-gold-light" aria-hidden="true" />
                    {submitting
                      ? t(locale, 'প্রক্রিয়াকরণ হচ্ছে…', 'Processing…')
                      : hasEstimate
                        ? getDictText('payment', 'submitQuotationBtn', locale)
                        : getDictText('payment', 'confirmOrderBtn', locale)}
                  </button>

                  {!hasEstimate && !paymentVerified && (
                    <p className="text-xs text-warn bg-warn-soft border border-gold-border/60 rounded-[8px] px-3 py-2 leading-snug">
                      {getDictText('payment', 'blockedHelper', locale)}
                    </p>
                  )}

                  <p className="text-xs text-ink-muted flex items-start gap-1.5 leading-snug">
                    <ShieldCheck className="w-4 h-4 text-forest shrink-0 mt-0.5" aria-hidden="true" />
                    {getDictText('payment', 'simulationBanner', locale)}
                  </p>
                </>
              ) : null}
            </div>
          </aside>
        </form>
      </div>

      {/* Single sticky mobile action bar (global bottom nav is hidden on /commerce-checkout) */}
      {quote && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-ivory-surface border-t border-gold-border/75 px-4 pt-3 pb-3 bt-safe-bottom shadow-[0_-6px_22px_-12px_rgba(11,34,26,0.22)] no-print">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-ink-muted leading-none">
                {hasEstimate
                  ? t(locale, 'আনুমানিক মোট', 'Est. Total')
                  : paymentVerified
                    ? t(locale, 'পেমেন্ট সম্পন্ন', 'Paid (Sim)')
                    : t(locale, 'প্রদেয় মোট', 'Total Due')}
              </p>
              <p className="text-lg font-bold text-forest tabular-nums leading-tight mt-0.5">
                {formatMoneyLocale(quote.total_bdt, locale)}
              </p>
            </div>
            <button
              type="submit"
              form="bt-commerce-checkout-form"
              disabled={!canSubmitOrder}
              className="min-h-[48px] px-5 rounded-[12px] bg-midnight hover:bg-forest text-ivory text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              <Sparkles className="w-4 h-4 text-gold-light" aria-hidden="true" />
              <span>
                {submitting
                  ? t(locale, 'অপেক্ষা করুন…', 'Saving…')
                  : hasEstimate
                    ? getDictText('payment', 'submitQuotationBtn', locale)
                    : getDictText('payment', 'confirmOrderBtn', locale)}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
