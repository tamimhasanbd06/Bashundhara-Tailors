'use client';

import { AlertTriangle, Home, LogIn, RotateCw, SearchX, ShieldAlert } from 'lucide-react';
import { t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';

export type GlobalErrorKind = '403' | '404' | '500' | 'unexpected';

export function GlobalErrorView({
  kind = 'unexpected',
  digest,
  message,
  onRetry,
}: {
  kind?: GlobalErrorKind;
  digest?: string;
  message?: string;
  onRetry?: () => void;
}) {
  const { navigate, locale } = useApp();

  const meta: Record<
    GlobalErrorKind,
    { codeBn: string; codeEn: string; titleBn: string; titleEn: string; descBn: string; descEn: string; tone: string }
  > = {
    '403': {
      codeBn: '৪০৩ · অনুমতি নেই',
      codeEn: '403 · Access Denied',
      titleBn: 'এই পাতাটি দেখার অনুমতি আপনার নেই',
      titleEn: 'You do not have permission to view this page',
      descBn: 'এই বিভাগটি আপনার ভূমিকার (Admin / Employee / Customer) জন্য সংরক্ষিত। সঠিক অ্যাকাউন্ট দিয়ে প্রবেশ করুন।',
      descEn: 'This section is restricted by role-based access control. Sign in with an authorized account.',
      tone: 'text-danger border-danger/40',
    },
    '404': {
      codeBn: '৪০৪ · পাতা পাওয়া যায়নি',
      codeEn: '404 · Page Not Found',
      titleBn: 'এই পাতাটি খুঁজে পাওয়া যায়নি',
      titleEn: 'We could not find that page',
      descBn: 'ঠিকানাটি ভুল হতে পারে অথবা পাতাটি সরানো হয়েছে। হোমপেইজ, ক্যাটালগ অথবা লগইন থেকে শুরু করুন।',
      descEn: 'The URL may be misspelled or the page may have moved. Continue from Home, Catalog, or Sign In.',
      tone: 'text-forest border-line',
    },
    '500': {
      codeBn: '৫০০ · সার্ভার ত্রুটি',
      codeEn: '500 · Server Failure',
      titleBn: 'সার্ভারে সাময়িক সমস্যা হয়েছে',
      titleEn: 'A server error occurred',
      descBn: 'আপনার অনুরোধটি এই মুহূর্তে প্রক্রিয়াকরণ করা যায়নি। একটু পরে আবার চেষ্টা করুন।',
      descEn: 'Your request could not be completed right now. Please try again in a moment.',
      tone: 'text-danger border-danger/40',
    },
    unexpected: {
      codeBn: 'ত্রুটি · রিকভারি ভিউ',
      codeEn: 'Error · Recovery View',
      titleBn: 'অপ্রত্যাশিত ত্রুটি ঘটেছে',
      titleEn: 'An unexpected error occurred',
      descBn: 'অ্যাপটি নিরাপদে রিকভারি মোডে আছে। পুনরায় চেষ্টা করুন অথবা হোম বা লগইন পাতায় যান।',
      descEn: 'The application entered a safe recovery state. Please retry or return to Home or Sign In.',
      tone: 'text-danger border-danger/40',
    },
  };

  const info = meta[kind];
  const Icon = kind === '403' ? ShieldAlert : kind === '404' ? SearchX : AlertTriangle;

  return (
    <div className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-10 py-16 md:py-24">
      <div className={`border bg-ivory-surface rounded-[14px] p-8 md:p-10 text-center space-y-5 ${info.tone.split(' ')[1]}`}>
        <Icon className={`w-10 h-10 mx-auto ${info.tone.split(' ')[0]}`} aria-hidden="true" />
        <p className={`text-xs font-semibold ${info.tone.split(' ')[0]}`}>
          {t(locale, info.codeBn, info.codeEn)}
        </p>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-ink">
          {t(locale, info.titleBn, info.titleEn)}
        </h1>
        <p className="text-sm md:text-base text-ink-muted leading-relaxed max-w-[54ch] mx-auto">
          {message || t(locale, info.descBn, info.descEn)}
        </p>
        {digest && (
          <p className="text-xs text-ink-muted font-mono tabular-nums">
            {t(locale, 'ত্রুটি কোড (Digest):', 'Error Digest:')} {digest}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[46px] rounded-[10px] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
            >
              <RotateCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t(locale, 'আবার চেষ্টা করুন', 'Try Again')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="bg-ivory-surface border border-line-strong text-ink hover:bg-forest-soft px-5 min-h-[46px] rounded-[10px] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t(locale, 'হোমপেইজে ফিরুন', 'Go Home')}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="border border-forest text-forest bg-ivory-surface hover:bg-forest-soft px-5 min-h-[46px] rounded-[10px] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
          >
            <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t(locale, 'লগইন করুন', 'Sign In')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
