'use client';

import { useEffect } from 'react';
import { AlertTriangle, Home, LogIn, RotateCw } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { t } from '../services/i18n';

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { navigate, locale } = useApp();

  useEffect(() => {
    console.error('Route error boundary caught:', error);
  }, [error]);

  return (
    <div className="max-w-[760px] mx-auto px-4 md:px-6 py-16 md:py-24">
      <div className="border border-danger/40 bg-ivory-surface rounded-[14px] p-8 md:p-10 text-center space-y-5">
        <AlertTriangle className="w-10 h-10 text-danger mx-auto" aria-hidden="true" />
        <p className="text-xs font-medium text-danger">
          {t(locale, 'সিস্টেম ত্রুটি · রিকভারি ভিউ', 'System Error · Recovery View')}
        </p>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-ink">
          {t(locale, 'দুঃখিত, এই পাতাটি লোড করা যায়নি', 'Sorry, this page could not load')}
        </h1>
        <p className="text-sm md:text-base text-ink-muted leading-relaxed max-w-[54ch] mx-auto">
          {t(
            locale,
            'সাময়িক ত্রুটির কারণে অনুরোধটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন অথবা হোমপেইজ বা লগইন পাতায় ফিরে যান।',
            'A temporary issue prevented this view from rendering. Please try again or return to the home or login page.',
          )}
        </p>
        {error.digest && (
          <p className="text-xs text-ink-muted font-mono tabular-nums">
            {t(locale, 'ত্রুটি কোড (Digest):', 'Error Digest:')} {error.digest}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[46px] rounded-[10px] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
          >
            <RotateCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t(locale, 'আবার চেষ্টা করুন', 'Try Again')}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="border border-line-strong text-ink bg-ivory-surface hover:bg-forest-soft px-5 min-h-[46px] rounded-[10px] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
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
