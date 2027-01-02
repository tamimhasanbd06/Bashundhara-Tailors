'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Scissors, Shirt, X } from 'lucide-react';
import { t } from '../../services/i18n';
import { readStorageJson, STORAGE_KEYS, writeStorageJson } from '../../services/localStorageStore';
import { useApp } from '../../state/AppContext';
import { BrandLogo } from './BrandLogo';

/**
 * Computes YYYY-MM-DD key strictly in Asia/Dhaka timezone so the branded welcome screen
 * resets cleanly at midnight Bangladesh Standard Time and appears at most once per day.
 */
export function getLocalDateKey(now = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback if Intl timezone data is unavailable
  }
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shouldShowDailyWelcome(savedDate: string | null, todayKey: string): boolean {
  return savedDate !== todayKey;
}

/**
 * Phase 15 — Once-per-day branded welcome screen with Islamic greeting & official SVG logo.
 * - Strict `localStorageStore` date persistence (`bt.welcome.dismissed.date.v1`).
 * - Never blocks login, checkout, or offline routes.
 * - Keyboard accessible (ESC closes immediately) with gentle reduced-motion-safe entrance.
 */
export function DailyWelcomeModal({ currentPath }: { currentPath: string }) {
  const { locale, navigate } = useApp();
  const [open, setOpen] = useState(false);

  const isExcludedRoute =
    currentPath.startsWith('/login') ||
    currentPath.startsWith('/checkout') ||
    currentPath.startsWith('/commerce-checkout') ||
    currentPath.startsWith('/offline');

  useEffect(() => {
    if (isExcludedRoute) return;
    const today = getLocalDateKey();
    const lastShown = readStorageJson<string | null>(STORAGE_KEYS.dailyWelcomeDismissedDate, null);
    if (!shouldShowDailyWelcome(lastShown, today)) return;

    // Slight gentle delay after mount so primary page paints first with zero hydration flash
    const timer = window.setTimeout(() => {
      setOpen(true);
      writeStorageJson(STORAGE_KEYS.dailyWelcomeDismissedDate, today);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [isExcludedRoute]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open || isExcludedRoute) return null;

  const handleGo = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bt-welcome-title"
      data-testid="bt-daily-welcome"
      onClick={() => setOpen(false)}
      className="fixed inset-0 z-[80] bg-obsidian/62 backdrop-blur-[3px] bt-backdrop-in p-4 flex items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-ivory-surface border border-gold/75 rounded-[22px] shadow-[var(--shadow-elevated)] bt-welcome-rise overflow-hidden"
      >
        {/* Top midnight-forest luxury header crest */}
        <div className="bt-forest-editorial px-6 pt-7 pb-6 text-center relative">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t(locale, 'স্বাগতম বার্তা বন্ধ করুন', 'Close welcome message')}
            className="absolute top-3.5 right-3.5 w-10 h-10 rounded-[10px] border border-ivory/20 text-ivory/85 hover:text-ivory hover:bg-ivory/10 inline-flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="flex justify-center mb-3.5">
            <BrandLogo
              width={126}
              tone="light"
              brandName={t(locale, 'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স', 'Bashundhara Fabrics & Tailors')}
              className="w-[116px] sm:w-[126px]"
            />
          </div>

          <div className="w-16 h-[1px] bg-gradient-to-r from-transparent via-gold-light to-transparent mx-auto mb-3.5" aria-hidden="true" />

          <p className="text-gold-light text-sm sm:text-base font-medium leading-relaxed">
            {t(
              locale,
              'আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ',
              'Assalamu Alaikum wa Rahmatullahi',
            )}
          </p>
          <h2
            id="bt-welcome-title"
            className="font-serif text-xl sm:text-2xl font-bold text-ivory mt-1.5"
          >
            {t(
              locale,
              'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্সে স্বাগতম',
              'Welcome to Bashundhara Atelier',
            )}
          </h2>
        </div>

        {/* Content body */}
        <div className="px-6 py-5 text-center space-y-4">
          <p className="text-sm text-ink-muted leading-relaxed">
            {t(
              locale,
              'মাদানী নগর, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ — আপনার নিজ মাপে প্রিমিয়াম কাস্টম টেইলারিং ও রেডিমেড কালেকশন এখন এক ঠিকানায়।',
              'Madani Nagar, Siddhirganj, Narayanganj — refined bespoke tailoring and ready-to-wear craft under one roof.',
            )}
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleGo('/readymade')}
              className="min-h-[46px] px-3 rounded-[11px] border border-gold-border bg-ivory hover:bg-forest-soft text-ink text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Shirt className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
              <span className="truncate">{t(locale, 'রেডিমেড', 'Readymade')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleGo('/custom-tailoring')}
              className="min-h-[46px] px-3 rounded-[11px] border border-gold-border bg-ivory hover:bg-forest-soft text-ink text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Scissors className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
              <span className="truncate">{t(locale, 'টেইলারিং', 'Tailoring')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="bt-btn-lift w-full min-h-[48px] px-5 rounded-[12px] bg-forest hover:bg-forest-hover text-ivory text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{t(locale, 'প্রবেশ করুন', 'Explore Atelier')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <p className="text-[11px] text-ink-subtle">
            {t(
              locale,
              'এই স্বাগতম বার্তাটি দিনে একবারই দেখানো হয়।',
              'Shown once per day on this device.',
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
