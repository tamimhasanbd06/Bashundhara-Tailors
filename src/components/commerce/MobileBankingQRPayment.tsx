'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Loader2,
  Maximize2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  DEMO_QR_WARNING_BN,
  DEMO_QR_WARNING_EN,
  generateDemoQrTxRef,
  MOBILE_BANKING_QR_CONFIG,
  MobileBankingQrProviderId,
} from '../../config/mobileBankingQr';
import type { CommercePaymentRecord } from '../../domain/commerce';
import { AppLocale, formatMoneyLocale, t } from '../../services/i18n';

export function MobileBankingQRPayment({
  providerId,
  locale,
  amountBdt,
  paymentRecord,
  busy,
  disabled,
  onSubmitQrPayment,
  onSimulateFailure,
  onChangeMethod,
}: {
  providerId: MobileBankingQrProviderId;
  locale: AppLocale;
  amountBdt: number;
  paymentRecord: CommercePaymentRecord | null;
  busy: boolean;
  disabled?: boolean;
  onSubmitQrPayment: (submittedTxRef: string) => void;
  onSimulateFailure: (submittedTxRef: string) => void;
  onChangeMethod: () => void;
}) {
  const config = MOBILE_BANKING_QR_CONFIG[providerId];
  const [txRef, setTxRef] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [enlarged, setEnlarged] = useState(false);

  // Clear incompatible transaction reference immediately when switching providers
  useEffect(() => {
    setTxRef('');
    setInputError(null);
    setEnlarged(false);
  }, [providerId]);

  useEffect(() => {
    if (!enlarged) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEnlarged(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enlarged]);

  const isFailed = paymentRecord?.status === 'FAILED';
  const isCancelled = paymentRecord?.status === 'CANCELLED';
  const isProcessing = paymentRecord?.status === 'PROCESSING';
  const providerName = locale === 'en' ? config.nameEn : config.nameBn;
  const instructions = locale === 'en' ? config.instructionsEn : config.instructionsBn;
  const warningText = locale === 'en' ? DEMO_QR_WARNING_EN : DEMO_QR_WARNING_BN;

  const validateAndRun = (mode: 'submit' | 'fail') => {
    const cleaned = txRef.trim();
    if (cleaned.length < 4) {
      setInputError(
        t(
          locale,
          'অনুগ্রহ করে কমপক্ষে ৪ অক্ষরের একটি নমুনা ট্রানজেকশন আইডি লিখুন অথবা তৈরি করুন।',
          'Please enter or generate a sample transaction ID (at least 4 characters).',
        ),
      );
      return;
    }
    setInputError(null);
    if (mode === 'fail') {
      onSimulateFailure(cleaned);
    } else {
      onSubmitQrPayment(cleaned);
    }
  };

  return (
    <div
      className="rounded-[14px] border border-gold-border/80 bg-ivory-surface p-4 sm:p-5 space-y-4 shadow-[var(--shadow-card)]"
      data-qr-provider={providerId}
    >
      {/* Header row: provider mark, name, payable BDT amount */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="w-10 h-10 rounded-[10px] inline-flex items-center justify-center font-bold text-sm text-white shrink-0 tracking-tight"
            style={{ backgroundColor: config.accentHex }}
            aria-hidden="true"
          >
            {config.shortMark}
          </span>
          <div className="min-w-0">
            <h3 className="font-serif text-base sm:text-lg font-semibold text-ink leading-tight">
              {providerName} — {t(locale, 'ডেমো QR পেমেন্ট', 'Demo QR Payment')}
            </h3>
            {config.merchantDisplayName && (
              <p className="text-xs text-ink-muted truncate">{config.merchantDisplayName}</p>
            )}
          </div>
        </div>
        <div className="text-right shrink-0">
          <span className="block text-[11px] uppercase tracking-wider text-ink-muted">
            {t(locale, 'প্রদেয় পরিমাণ', 'Payable')}
          </span>
          <strong className="text-lg sm:text-xl font-bold text-forest tabular-nums">
            {formatMoneyLocale(amountBdt, locale)}
          </strong>
        </div>
      </div>

      {/* Prominent non-payable demo warning */}
      <div
        role="note"
        className="rounded-[10px] border border-amber-300 bg-amber-50 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-950 leading-relaxed"
      >
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{warningText}</span>
      </div>

      {/* QR Code display — clean white quiet zone, zero overlays */}
      <div className="flex flex-col items-center gap-3">
        <div className="rounded-[14px] border border-line bg-white p-3 sm:p-4 shadow-sm">
          <div className="w-[216px] sm:w-[256px] aspect-square bg-white flex items-center justify-center">
            <img
              key={config.qrImagePath}
              src={config.qrImagePath}
              alt={t(
                locale,
                `${config.nameBn} ডেমো QR কোড`,
                `${config.nameEn} demo QR code`,
              )}
              width={256}
              height={256}
              decoding="async"
              className="w-full h-full object-contain select-none"
            />
          </div>
          <p className="mt-1.5 text-center text-[11px] font-semibold tracking-wider text-midnight/80 uppercase">
            {config.mode === 'demo_qr'
              ? t(locale, 'DEMO QR • নমুনা কোড', 'DEMO QR • NON-PAYABLE')
              : t(locale, 'যাচাইযোগ্য QR', 'VERIFIED QR')}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setEnlarged(true)}
            className="min-h-[40px] px-3.5 rounded-[9px] border border-gold-border bg-ivory text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer hover:border-forest"
          >
            <Maximize2 className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
            {t(locale, 'বড় করে দেখুন', 'Enlarge QR')}
          </button>
          <a
            href={config.qrImagePath}
            download={`${config.id}-demo-qr.png`}
            className="min-h-[40px] px-3.5 rounded-[9px] border border-gold-border bg-ivory text-xs font-semibold text-ink inline-flex items-center gap-1.5 hover:border-forest"
          >
            <Download className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
            {t(locale, 'QR ডাউনলোড', 'Download QR')}
          </a>
        </div>
      </div>

      {/* Step-by-step instructions */}
      <ol className="space-y-1.5 text-xs text-ink-muted list-decimal list-inside bg-ivory rounded-[10px] border border-line p-3.5 leading-relaxed">
        {instructions.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ol>

      {/* Failure / cancelled feedback */}
      {(isFailed || isCancelled) && paymentRecord && (
        <div className="rounded-[10px] border border-danger/35 bg-danger-soft p-3 flex items-start gap-2.5 text-xs text-danger">
          {isFailed ? (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-semibold">
              {isFailed
                ? t(locale, 'সিমুলেটেড পেমেন্ট ব্যর্থ হয়েছে। আবার চেষ্টা করুন।', 'Simulated payment failed. Please retry.')
                : t(locale, 'পেমেন্ট বাতিল করা হয়েছে।', 'Payment was cancelled.')}
            </p>
            <p className="font-mono text-[11px] text-ink-muted break-all">
              {paymentRecord.payment_id} · {paymentRecord.transaction_ref}
            </p>
          </div>
        </div>
      )}

      {/* Synthetic Transaction ID input — NEVER requests PIN, OTP, password, or card details */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={`qr-tx-${providerId}`}
            className="text-xs font-semibold text-ink"
          >
            {t(
              locale,
              'নমুনা ট্রানজেকশন আইডি (Transaction ID) *',
              'Sample Transaction ID *',
            )}
          </label>
          <button
            type="button"
            disabled={busy || disabled}
            onClick={() => {
              setTxRef(generateDemoQrTxRef(providerId));
              setInputError(null);
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:text-forest-hover underline underline-offset-4 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {t(locale, 'নমুনা রেফারেন্স তৈরি করুন', 'Generate Sample Reference')}
          </button>
        </div>
        <input
          id={`qr-tx-${providerId}`}
          type="text"
          value={txRef}
          onChange={(e) => {
            setTxRef(e.target.value);
            if (inputError) setInputError(null);
          }}
          disabled={busy || disabled || isProcessing}
          placeholder={`${config.refPrefix}-XXXXXX`}
          autoComplete="off"
          maxLength={64}
          className="w-full min-h-[44px] px-3.5 rounded-[10px] border border-line bg-ivory text-sm font-mono text-ink placeholder:text-ink-muted/60 focus:border-forest focus:outline-none"
        />
        {inputError && (
          <p role="alert" className="text-xs text-danger font-medium">
            {inputError}
          </p>
        )}
        <p className="text-[11px] text-ink-muted">
          {t(
            locale,
            'কোনো PIN, OTP, পাসওয়ার্ড বা কার্ডের তথ্য দেবেন না। এটি শুধুমাত্র ডেমো সিমুলেশন।',
            'Never enter any PIN, OTP, password, or card details. Demo simulation only.',
          )}
        </p>
      </div>

      {/* Primary actions */}
      <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
        <button
          type="button"
          disabled={busy || disabled || amountBdt <= 0}
          onClick={() => validateAndRun('submit')}
          className="flex-1 min-h-[48px] px-4 rounded-[11px] bg-forest hover:bg-forest-hover text-ivory text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors"
        >
          {busy || isProcessing ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : isFailed || isCancelled ? (
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          ) : null}
          <span>
            {busy || isProcessing
              ? t(locale, 'যাচাই হচ্ছে…', 'Processing…')
              : t(locale, 'ডেমো পেমেন্ট জমা দিন', 'Submit Demo Payment')}
          </span>
        </button>

        <button
          type="button"
          disabled={busy || disabled || amountBdt <= 0}
          onClick={() => validateAndRun('fail')}
          className="min-h-[48px] px-4 rounded-[11px] border border-danger/45 text-danger hover:bg-danger-soft text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50"
        >
          {t(locale, 'ব্যর্থ সিমুলেট', 'Simulate Fail')}
        </button>
      </div>

      <div className="pt-1 flex justify-end">
        <button
          type="button"
          disabled={busy}
          onClick={onChangeMethod}
          className="text-xs font-semibold text-ink-muted hover:text-forest underline underline-offset-4 cursor-pointer min-h-[36px]"
        >
          {t(locale, 'পেমেন্ট মাধ্যম পরিবর্তন করুন', 'Change Payment Method')}
        </button>
      </div>

      {/* Accessible Enlarged QR Modal */}
      {enlarged && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(locale, `${config.nameBn} বড় QR কোড`, `${config.nameEn} enlarged QR code`)}
          className="fixed inset-0 z-50 bg-midnight/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEnlarged(false)}
        >
          <div
            className="w-full max-w-sm rounded-[18px] bg-ivory-surface border border-gold-border p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="font-serif text-lg text-ink">{providerName}</strong>
              <button
                type="button"
                aria-label={t(locale, 'বন্ধ করুন', 'Close')}
                onClick={() => setEnlarged(false)}
                className="w-9 h-9 rounded-full border border-line inline-flex items-center justify-center text-ink hover:border-forest cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="bg-white rounded-[12px] p-4 border border-line">
              <img
                src={config.qrImagePath}
                alt={t(locale, `${config.nameBn} ডেমো QR কোড`, `${config.nameEn} demo QR code`)}
                width={384}
                height={384}
                className="w-full aspect-square object-contain"
              />
            </div>
            <p className="text-center text-sm font-bold text-forest tabular-nums">
              {formatMoneyLocale(amountBdt, locale)}
            </p>
            <p className="text-center text-[11px] text-ink-muted">{warningText}</p>
          </div>
        </div>
      )}
    </div>
  );
}
