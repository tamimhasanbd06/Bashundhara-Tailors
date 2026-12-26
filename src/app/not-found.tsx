'use client';

import { Home, LogIn, SearchX } from 'lucide-react';
import { t } from '../services/i18n';
import { useApp } from '../state/AppContext';

export default function NotFound() {
  const { navigate, locale } = useApp();

  return (
    <div className="max-w-[760px] mx-auto px-4 md:px-6 py-16 md:py-24">
      <div className="border border-line bg-ivory-surface rounded-[14px] p-8 md:p-10 text-center space-y-5">
        <SearchX className="w-10 h-10 text-forest mx-auto" aria-hidden="true" />
        <p className="text-xs font-medium text-forest">
          {t(locale, '৪০৪ · পাতা পাওয়া যায়নি', '404 · Page Not Found')}
        </p>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-ink">
          {t(locale, 'এই পাতাটি খুঁজে পাওয়া যায়নি', 'We could not find that page')}
        </h1>
        <p className="text-sm md:text-base text-ink-muted leading-relaxed max-w-[52ch] mx-auto">
          {t(
            locale,
            'ঠিকানাটি ভুল হতে পারে অথবা পাতাটি সরানো হয়েছে। হোমপেইজ, ক্যাটালগ অথবা লগইন পাতা থেকে আবার শুরু করুন।',
            'The URL may be misspelled or the page may have moved. Continue from Home, Garments, or Sign In.',
          )}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="bg-forest hover:bg-forest-hover text-white px-6 min-h-[46px] rounded-[10px] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t(locale, 'হোমপেইজে ফিরুন', 'Go Home')}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="border border-line-strong text-ink bg-ivory-surface hover:bg-forest-soft px-6 min-h-[46px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer transition-colors"
          >
            {t(locale, 'সকল পোশাক দেখুন', 'Browse Garments')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="border border-forest text-forest bg-ivory-surface hover:bg-forest-soft px-6 min-h-[46px] rounded-[10px] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
          >
            <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t(locale, 'লগইন করুন', 'Sign In')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
