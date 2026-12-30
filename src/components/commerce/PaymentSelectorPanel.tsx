'use client';

import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  XCircle,
} from 'lucide-react';
import {
  isMobileBankingQrProvider,
  MOBILE_BANKING_QR_LIST,
} from '../../config/mobileBankingQr';
import type {
  CommercePaymentRecord,
  PaymentProviderId,
} from '../../domain/commerce';
import {
  AppLocale,
  formatMoneyLocale,
  getDictText,
  t,
} from '../../services/i18n';
import { CustomSelect } from '../forms';

// Lazy-load QR UI so zero QR code logic or PNG assets load until a user selects bKash/Nagad/Rocket/Upay
const MobileBankingQRPayment = dynamic(
  () => import('./MobileBankingQRPayment').then((m) => m.MobileBankingQRPayment),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-[14px] border border-line bg-ivory-surface p-6 text-center text-xs text-ink-muted">
        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-forest" aria-hidden="true" />
        <span>Loading QR payment panel…</span>
      </div>
    ),
  },
);

const DEMO_BANK_OPTIONS = [
  {
    value: 'dutch_bangla_demo',
    labelBn: 'ডাচ-বাংলা ব্যাংক (ডেমো রেফারেন্স)',
    labelEn: 'Dutch-Bangla Bank (Demo Ref)',
  },
  {
    value: 'city_bank_demo',
    labelBn: 'দি সিটি ব্যাংক (ডেমো রেফারেন্স)',
    labelEn: 'The City Bank (Demo Ref)',
  },
  {
    value: 'brac_bank_demo',
    labelBn: 'ব্র্যাক ব্যাংক (ডেমো রেফারেন্স)',
    labelEn: 'BRAC Bank (Demo Ref)',
  },
  {
    value: 'islami_bank_demo',
    labelBn: 'ইসলামী ব্যাংক (ডেমো রেফারেন্স)',
    labelEn: 'Islami Bank (Demo Ref)',
  },
];

export function formatProviderLabel(provider: string, locale: AppLocale): string {
  switch (provider) {
    case 'sslcommerz':
      return 'SSLCOMMERZ';
    case 'bank_transfer':
      return t(locale, 'সরাসরি ব্যাংক ট্রান্সফার', 'Direct Bank Transfer');
    case 'bkash':
      return t(locale, 'বিকাশ (bKash)', 'bKash');
    case 'nagad':
      return t(locale, 'নগদ (Nagad)', 'Nagad');
    case 'rocket':
      return t(locale, 'রকেট (Rocket)', 'Rocket');
    case 'upay':
      return t(locale, 'উপায় (Upay)', 'Upay');
    case 'cash':
      return t(locale, 'নগদ অর্থ (সরাসরি)', 'Cash Payment (Direct)');
    default:
      return provider;
  }
}

export function PaymentSelectorPanel({
  locale,
  selectedProvider,
  bankCode,
  amountBdt,
  paymentRecord,
  busy,
  disabled,
  onSelectProvider,
  onChangeBankCode,
  onStartPayment,
  onSimulateOutcome,
  onSubmitQrPayment,
  onSimulateQrFailure,
  onResetPayment,
}: {
  locale: AppLocale;
  selectedProvider: PaymentProviderId;
  bankCode: string;
  amountBdt: number;
  paymentRecord: CommercePaymentRecord | null;
  busy: boolean;
  disabled?: boolean;
  onSelectProvider: (provider: PaymentProviderId) => void;
  onChangeBankCode: (code: string) => void;
  onStartPayment: () => void;
  onSimulateOutcome: (outcome: 'success' | 'failed' | 'cancelled') => void;
  onSubmitQrPayment: (submittedTxRef: string) => void;
  onSimulateQrFailure: (submittedTxRef: string) => void;
  onResetPayment: () => void;
}) {
  const isCompleted =
    paymentRecord?.status === 'SIMULATED_SUCCESS' ||
    paymentRecord?.status === 'VERIFIED_PAID';
  const isProcessing = paymentRecord?.status === 'PROCESSING';
  const isFailed = paymentRecord?.status === 'FAILED';
  const isCancelled = paymentRecord?.status === 'CANCELLED';
  const isQrSelected = isMobileBankingQrProvider(selectedProvider);

  const groupLocked = Boolean(busy || disabled || isCompleted || isProcessing);

  return (
    <section className="rounded-[16px] border border-gold-border/70 bg-ivory-surface p-5 sm:p-6 space-y-5 shadow-[var(--shadow-card)]">
      <div className="space-y-1">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {getDictText('payment', 'sectionTitle', locale)}
        </h2>
        <p className="text-xs sm:text-sm text-ink-muted">
          {getDictText('payment', 'sectionSubtitle', locale)}
        </p>
      </div>

      {/* Explicit simulation notice */}
      <div className="rounded-[12px] border border-gold-border bg-forest-soft/60 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-ink leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-forest shrink-0 mt-0.5" aria-hidden="true" />
        <span>{getDictText('payment', 'simulationBanner', locale)}</span>
      </div>

      {/* Completed payment banner */}
      {isCompleted && paymentRecord && (
        <div className="rounded-[14px] border border-forest/40 bg-forest-soft p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-forest font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                {paymentRecord.status === 'VERIFIED_PAID'
                  ? getDictText('payment', 'statusVerifiedPaid', locale)
                  : getDictText('payment', 'statusSimulatedSuccess', locale)}
              </span>
            </div>
            <span className="font-mono text-xs font-semibold text-forest bg-ivory px-2.5 py-1 rounded-[6px] border border-forest/20">
              {paymentRecord.transaction_ref}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-ink-muted">
            <div>
              <span className="block">{getDictText('payment', 'providerLabel', locale)}</span>
              <strong className="text-ink">{formatProviderLabel(paymentRecord.provider, locale)}</strong>
            </div>
            <div>
              <span className="block">{getDictText('payment', 'paymentIdLabel', locale)}</span>
              <strong className="font-mono text-ink">{paymentRecord.payment_id}</strong>
            </div>
            <div>
              <span className="block">{t(locale, 'পরিশোধিত পরিমাণ', 'Amount')}</span>
              <strong className="text-forest tabular-nums">
                {formatMoneyLocale(paymentRecord.amount_bdt, locale)}
              </strong>
            </div>
          </div>
          {paymentRecord.submitted_tx_ref && (
            <p className="text-xs text-ink-muted">
              {t(locale, 'নমুনা রেফারেন্স:', 'Sample Ref:')}{' '}
              <strong className="font-mono text-ink">{paymentRecord.submitted_tx_ref}</strong>
            </p>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={onResetPayment}
            className="text-xs font-semibold text-forest underline underline-offset-4 hover:text-forest-hover cursor-pointer min-h-[36px]"
          >
            {getDictText('payment', 'changeMethod', locale)}
          </button>
        </div>
      )}

      {/* Provider selector groups */}
      {!isCompleted && (
        <div className="space-y-4">
          {/* 1. SSLCOMMERZ */}
          <button
            type="button"
            disabled={groupLocked}
            onClick={() => onSelectProvider('sslcommerz')}
            className={`w-full text-left rounded-[12px] border p-4 min-h-[60px] flex items-start gap-3 transition-all cursor-pointer disabled:opacity-70 active:scale-[0.99] ${
              selectedProvider === 'sslcommerz'
                ? 'border-forest bg-forest-soft/80 ring-1 ring-forest/30'
                : 'border-line bg-ivory hover:border-gold-border'
            }`}
          >
            <CreditCard className="w-5 h-5 text-forest shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm text-ink">
                  {getDictText('payment', 'groupGateway', locale)} — SSLCOMMERZ
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-ivory-surface border border-line text-ink-muted shrink-0">
                  {t(locale, 'সিমুলেশন', 'SIM')}
                </span>
              </div>
              <p className="text-xs text-ink-muted mt-0.5">
                {getDictText('payment', 'sslcommerzDesc', locale)}
              </p>
            </div>
          </button>

          {/* 2. Mobile Banking — Simplified Demo QR System */}
          <div className="rounded-[12px] border border-line bg-ivory p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Smartphone className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-sm text-ink leading-tight">
                    {getDictText('payment', 'groupMfs', locale)}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {t(
                      locale,
                      'সহজ QR কোড পেমেন্ট (ডেমো মোড — কোনো গেটওয়ে রিডাইরেক্ট নেই)',
                      'Simple QR code payment (demo mode — no gateway redirects)',
                    )}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-forest-soft text-forest shrink-0">
                QR
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {MOBILE_BANKING_QR_LIST.map((mfs) => {
                const active = selectedProvider === mfs.id;
                return (
                  <button
                    key={mfs.id}
                    type="button"
                    disabled={groupLocked}
                    onClick={() => onSelectProvider(mfs.id)}
                    aria-pressed={active}
                    className={`min-h-[48px] px-3 py-2 rounded-[10px] border text-xs sm:text-sm font-semibold transition-all cursor-pointer disabled:opacity-70 active:scale-[0.98] ${
                      active
                        ? 'border-forest bg-forest text-ivory shadow-sm'
                        : `bg-ivory-surface hover:border-forest ${mfs.softBorderClass} ${mfs.badgeTextClass}`
                    }`}
                  >
                    {locale === 'en' ? mfs.nameEn : mfs.nameBn}
                  </button>
                );
              })}
            </div>

            {/* Render ONLY the selected provider QR payment component */}
            {isQrSelected && (
              <div className="pt-1">
                <MobileBankingQRPayment
                  providerId={selectedProvider}
                  locale={locale}
                  amountBdt={amountBdt}
                  paymentRecord={paymentRecord}
                  busy={busy}
                  disabled={disabled}
                  onSubmitQrPayment={onSubmitQrPayment}
                  onSimulateFailure={onSimulateQrFailure}
                  onChangeMethod={() => onSelectProvider('sslcommerz')}
                />
              </div>
            )}
          </div>

          {/* 3. Direct Bank Transfer */}
          <div
            className={`rounded-[12px] border p-4 space-y-3 transition-all ${
              selectedProvider === 'bank_transfer'
                ? 'border-forest bg-forest-soft/80 ring-1 ring-forest/30'
                : 'border-line bg-ivory'
            }`}
          >
            <button
              type="button"
              disabled={groupLocked}
              onClick={() => onSelectProvider('bank_transfer')}
              className="w-full text-left flex items-start gap-3 cursor-pointer disabled:opacity-70"
            >
              <Building2 className="w-5 h-5 text-forest shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm text-ink">
                  {getDictText('payment', 'groupBank', locale)}
                </p>
                <p className="text-xs text-ink-muted mt-0.5">
                  {getDictText('payment', 'bankDesc', locale)}
                </p>
              </div>
            </button>
            {selectedProvider === 'bank_transfer' && (
              <div className="pt-1">
                <CustomSelect
                  label={getDictText('payment', 'bankSelectLabel', locale)}
                  value={bankCode}
                  disabled={groupLocked}
                  onChange={onChangeBankCode}
                  options={DEMO_BANK_OPTIONS.map((o) => ({
                    value: o.value,
                    labelBn: locale === 'en' ? o.labelEn : o.labelBn,
                  }))}
                />
              </div>
            )}
          </div>

          {/* 4. Direct Cash Payment */}
          <button
            type="button"
            disabled={groupLocked}
            onClick={() => onSelectProvider('cash')}
            className={`w-full text-left rounded-[12px] border p-4 min-h-[60px] flex items-start gap-3 transition-all cursor-pointer disabled:opacity-70 active:scale-[0.99] ${
              selectedProvider === 'cash'
                ? 'border-forest bg-forest-soft/80 ring-1 ring-forest/30'
                : 'border-line bg-ivory hover:border-gold-border'
            }`}
          >
            <Banknote className="w-5 h-5 text-forest shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-sm text-ink">
                {getDictText('payment', 'groupCash', locale)}
              </p>
              <p className="text-xs text-ink-muted mt-0.5 leading-snug">
                {getDictText('payment', 'cashNotice', locale)}
              </p>
            </div>
          </button>

          {/* Standard Simulation Controls (ONLY for SSLCOMMERZ, Bank Transfer, and Cash) */}
          {!isQrSelected && (
            <>
              {(isFailed || isCancelled) && paymentRecord && (
                <div className="rounded-[12px] border border-danger/35 bg-danger-soft p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-danger">
                  {isFailed ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="flex-1 space-y-2">
                    <p className="font-semibold">
                      {isFailed
                        ? getDictText('payment', 'statusFailed', locale)
                        : getDictText('payment', 'statusCancelled', locale)}
                    </p>
                    <p className="text-xs text-ink-muted font-mono">
                      {paymentRecord.payment_id} · {paymentRecord.transaction_ref}
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onStartPayment}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-[10px] bg-forest text-ivory text-xs font-semibold cursor-pointer hover:bg-forest-hover"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      {getDictText('payment', 'retryPayment', locale)}
                    </button>
                  </div>
                </div>
              )}

              {isProcessing && paymentRecord && (
                <div className="rounded-[14px] border border-gold-border bg-ivory p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                      <Loader2 className="w-4 h-4 text-forest animate-spin" aria-hidden="true" />
                      <span>
                        {formatProviderLabel(paymentRecord.provider, locale)} ·{' '}
                        {getDictText('payment', 'statusProcessing', locale)}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-ink-muted">
                      {paymentRecord.transaction_ref}
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {t(
                      locale,
                      `যাচাইকৃত পরিমাণ: ${formatMoneyLocale(paymentRecord.amount_bdt, locale)}। কোনো আসল PIN/OTP লাগবে না — নিচের যেকোনো ফলাফল নির্বাচন করুন।`,
                      `Verified amount: ${formatMoneyLocale(paymentRecord.amount_bdt, locale)}. No real PIN/OTP needed — choose a simulated outcome below.`,
                    )}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onSimulateOutcome('success')}
                      className="min-h-[46px] px-3 rounded-[10px] bg-forest hover:bg-forest-hover text-ivory text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {getDictText('payment', 'simulateSuccess', locale)}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onSimulateOutcome('failed')}
                      className="min-h-[46px] px-3 rounded-[10px] border border-danger/45 text-danger hover:bg-danger-soft text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {getDictText('payment', 'simulateFailure', locale)}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onSimulateOutcome('cancelled')}
                      className="min-h-[46px] px-3 rounded-[10px] border border-line-strong text-ink-muted hover:text-ink hover:bg-ivory-surface text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {getDictText('payment', 'simulateCancel', locale)}
                    </button>
                  </div>
                </div>
              )}

              {!isProcessing && !isFailed && !isCancelled && (
                <button
                  type="button"
                  disabled={busy || disabled || amountBdt <= 0}
                  onClick={onStartPayment}
                  className="w-full min-h-[48px] rounded-[12px] bg-forest hover:bg-forest-hover text-ivory text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors active:scale-[0.99]"
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-gold-light" aria-hidden="true" />
                  )}
                  <span>
                    {getDictText('payment', 'startPayment', locale)} ·{' '}
                    {formatMoneyLocale(amountBdt, locale)}
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
