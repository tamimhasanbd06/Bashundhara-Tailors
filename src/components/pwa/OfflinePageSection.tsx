'use client';

import { useState } from 'react';
import Link from 'next/link';
import { RefreshCw, ShieldAlert, ShoppingBag, Scissors, SwatchBook, WifiOff, Home } from 'lucide-react';
import { t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';

export function OfflinePageSection() {
  const { locale } = useApp();
  const [checking, setChecking] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleRetry = async () => {
    setChecking(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (res.ok) {
        window.location.href = '/';
        return;
      }
      setStatusMsg(
        t(
          locale,
          'এখনও সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি। অনুগ্রহ করে ইন্টারনেট পরীক্ষা করুন।',
          'Still unable to reach the server. Please check your internet connection.',
        ),
      );
    } catch {
      setStatusMsg(
        t(
          locale,
          'আপনি বর্তমানে অফলাইনে আছেন। সংযোগ ফিরে এলে আবার চেষ্টা করুন।',
          'You are currently offline. Please try again once your connection returns.',
        ),
      );
    } finally {
      setChecking(false);
    }
  };

  return (
    <section className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="bg-ivory-surface border border-gold-border/80 rounded-[18px] p-6 sm:p-10 shadow-[var(--shadow-soft)] text-center">
        <div className="w-16 h-16 mx-auto mb-5 rounded-[16px] bg-forest flex items-center justify-center border border-gold/50 shadow-sm">
          <WifiOff className="w-8 h-8 text-gold-light" aria-hidden="true" />
        </div>

        <p className="text-xs font-semibold tracking-wider text-gold-dark uppercase mb-2">
          {t(locale, 'সংযোগ বিচ্ছিন্ন', 'Connection Offline')}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink mb-3">
          {t(locale, 'আপনি বর্তমানে অফলাইনে আছেন', 'You are currently offline')}
        </h1>
        <p className="text-sm sm:text-base text-ink-muted leading-relaxed mb-6">
          {t(
            locale,
            'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্সের ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। আগে খোলা সাধারণ ক্যাটালগ পেজগুলো দেখা গেলেও নতুন তথ্য লোড করতে সংযোগ প্রয়োজন।',
            'Unable to connect to Bashundhara Fabrics & Tailors. Previously visited public catalog pages may still load, but live updates require an internet connection.',
          )}
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 mb-6">
          <button
            type="button"
            onClick={() => void handleRetry()}
            disabled={checking}
            className="inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-deep text-ivory font-semibold text-sm px-5 min-h-[48px] rounded-[12px] cursor-pointer disabled:opacity-60 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{checking ? t(locale, 'যাচাই হচ্ছে...', 'Checking...') : t(locale, 'আবার চেষ্টা করুন', 'Try Again')}</span>
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 border border-line hover:border-forest text-ink font-semibold text-sm px-5 min-h-[48px] rounded-[12px] hover:bg-forest-soft/50 transition-colors"
          >
            <Home className="w-4 h-4 text-forest" aria-hidden="true" />
            <span>{t(locale, 'হোম পেজে ফিরুন', 'Return Home')}</span>
          </Link>
        </div>

        {statusMsg && (
          <p
            role="status"
            aria-live="polite"
            className="text-xs sm:text-sm text-forest bg-forest-soft/70 border border-forest/20 rounded-[10px] px-4 py-2.5 mb-6"
          >
            {statusMsg}
          </p>
        )}

        <div className="text-left bg-ivory border border-gold-border/60 rounded-[12px] p-4 mb-6 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-gold-dark shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs sm:text-sm text-ink-muted leading-relaxed">
            <strong className="text-ink block mb-1">
              {t(locale, 'অফলাইনে সীমাবদ্ধ কার্যক্রম', 'Unavailable Offline')}
            </strong>
            {t(
              locale,
              'নিরাপত্তার স্বার্থে অফলাইনে লগইন, অর্ডার জমা দেওয়া, পেমেন্ট, মাপের তথ্য পরিবর্তন বা অ্যাডমিন কার্যক্রম বন্ধ থাকে। সংযোগ ফিরে এলে এসব কাজ সম্পন্ন করুন।',
              'For your security, sign-in, order submission, payments, measurement updates, and staff operations are disabled offline. Please reconnect to continue.',
            )}
          </div>
        </div>

        <div className="text-left">
          <p className="text-xs font-semibold text-ink-muted mb-3">
            {t(locale, 'আগে দেখা থাকলে খুলতে পারেন:', 'Cached public sections:')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Link
              href="/readymade"
              className="flex items-center gap-2.5 px-3.5 py-3 rounded-[10px] border border-line hover:border-forest bg-ivory text-sm font-medium text-ink min-h-[48px] transition-colors"
            >
              <ShoppingBag className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
              <span>{t(locale, 'রেডিমেড পোশাক', 'Readymade')}</span>
            </Link>
            <Link
              href="/custom-tailoring"
              className="flex items-center gap-2.5 px-3.5 py-3 rounded-[10px] border border-line hover:border-forest bg-ivory text-sm font-medium text-ink min-h-[48px] transition-colors"
            >
              <Scissors className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
              <span>{t(locale, 'কাস্টম টেইলারিং', 'Custom')}</span>
            </Link>
            <Link
              href="/fabrics"
              className="flex items-center gap-2.5 px-3.5 py-3 rounded-[10px] border border-line hover:border-forest bg-ivory text-sm font-medium text-ink min-h-[48px] transition-colors"
            >
              <SwatchBook className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
              <span>{t(locale, 'কাপড়ের সংগ্রহ', 'Fabrics')}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
