'use client';

import Link from 'next/link';
import {
  Bell,
  CheckCircle2,
  Chrome,
  Download,
  Monitor,
  PlusSquare,
  RefreshCw,
  Share,
  ShieldCheck,
  Smartphone,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { InstallAppButton } from './PwaInstallPrompt';
import { usePwa } from './PwaProvider';
import { ShareButton } from './ShareButton';

export function InstallPageSection() {
  const { locale } = useApp();
  const { isInstalled, isIos, isAndroid, swVersion } = usePwa();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* Hero intro */}
      <section className="bg-ivory-surface border border-gold-border/80 rounded-[20px] p-6 sm:p-10 shadow-[var(--shadow-soft)] flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
        <img
          src="/icons/icon-192x192.png"
          alt={t(locale, 'বসুন্ধরা টেইলার্স অ্যাপ আইকন', 'Bashundhara Tailors App Icon')}
          width={96}
          height={96}
          className="w-24 h-24 rounded-[22px] border border-gold/50 shadow-md shrink-0"
        />
        <div className="text-center sm:text-left space-y-3 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark">
            {t(locale, 'প্রগ্রেসিভ ওয়েব অ্যাপ • v' + swVersion, 'Progressive Web App · v' + swVersion)}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            {t(
              locale,
              'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স অ্যাপ ইনস্টল করুন',
              'Install Bashundhara Fabrics & Tailors',
            )}
          </h1>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
            {t(
              locale,
              'অ্যাপ স্টোর ছাড়াই আপনার ফোন বা কম্পিউটারের হোম স্ক্রিনে বসুন্ধরা টেইলার্স যুক্ত করুন — দ্রুত লোডিং, নিরাপদ ব্রাউজিং ও সহজ অর্ডার ট্র্যাকিংয়ের জন্য।',
              'Add Bashundhara Tailors directly to your home screen or desktop — fast launch, standalone feel, and safe offline fallback for public catalogs.',
            )}
          </p>

          {isInstalled ? (
            <div className="inline-flex items-center gap-2 bg-forest-soft text-forest font-semibold text-sm px-4 py-2.5 rounded-[10px]">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                {t(
                  locale,
                  'আপনার ডিভাইসে অ্যাপটি ইতিমধ্যে ইনস্টল করা আছে।',
                  'This app is already installed on your device.',
                )}
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
              <InstallAppButton />
              <ShareButton
                title="Bashundhara Fabrics & Tailors"
                text={t(
                  locale,
                  'বসুন্ধরা টেইলার্স অ্যাপ ইনস্টল লিংক',
                  'Install link for Bashundhara Fabrics & Tailors',
                )}
                path="/install"
              />
            </div>
          )}
        </div>
      </section>

      {/* Platform guides */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <article
          className={`border rounded-[16px] bg-ivory-surface p-5 space-y-3 ${
            isAndroid && !isInstalled ? 'border-forest ring-1 ring-forest/30' : 'border-line'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-[10px] bg-forest-soft text-forest flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-semibold text-ink text-sm">Android (Chrome / Edge)</h2>
              {isAndroid && (
                <p className="text-[11px] font-semibold text-forest">
                  {t(locale, 'আপনার ডিভাইস', 'Recommended for you')}
                </p>
              )}
            </div>
          </div>
          <ol className="text-xs sm:text-sm text-ink-muted space-y-2 list-decimal list-inside leading-relaxed">
            <li>{t(locale, 'Chrome ব্রাউজারে এই পেজটি খুলুন।', 'Open this site in Chrome or Edge.')}</li>
            <li>
              {t(
                locale,
                'উপরের “অ্যাপ ইনস্টল করুন” বোতামে চাপুন অথবা মেনু (⋮) → “Install app” নির্বাচন করুন।',
                'Tap “Install App” above, or open Menu (⋮) → “Install app”.',
              )}
            </li>
            <li>{t(locale, 'নিশ্চিত করলেই হোম স্ক্রিনে আইকন যুক্ত হবে।', 'Confirm to add the icon to your home screen.')}</li>
          </ol>
        </article>

        <article
          className={`border rounded-[16px] bg-ivory-surface p-5 space-y-3 ${
            isIos && !isInstalled ? 'border-forest ring-1 ring-forest/30' : 'border-line'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-[10px] bg-forest-soft text-forest flex items-center justify-center shrink-0">
              <Share className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-semibold text-ink text-sm">iPhone / iPad (Safari)</h2>
              {isIos && (
                <p className="text-[11px] font-semibold text-forest">
                  {t(locale, 'আপনার ডিভাইস', 'Recommended for you')}
                </p>
              )}
            </div>
          </div>
          <ol className="text-xs sm:text-sm text-ink-muted space-y-2 list-decimal list-inside leading-relaxed">
            <li>{t(locale, 'Safari ব্রাউজার ব্যবহার করুন।', 'Open this page in Safari.')}</li>
            <li>
              {t(locale, 'নিচের টুলবারে Share আইকনে ট্যাপ করুন।', 'Tap the Share button in the toolbar.')}
            </li>
            <li>
              {t(locale, '“Add to Home Screen” বেছে নিয়ে “Add” চাপুন।', 'Tap “Add to Home Screen”, then “Add”.')}{' '}
              <PlusSquare className="w-3.5 h-3.5 inline text-forest" aria-hidden="true" />
            </li>
          </ol>
        </article>

        <article className="border border-line rounded-[16px] bg-ivory-surface p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-[10px] bg-forest-soft text-forest flex items-center justify-center shrink-0">
              <Monitor className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-semibold text-ink text-sm">Desktop (Chrome / Edge)</h2>
            </div>
          </div>
          <ol className="text-xs sm:text-sm text-ink-muted space-y-2 list-decimal list-inside leading-relaxed">
            <li>
              {t(
                locale,
                'অ্যাড্রেস বারের ডানপাশে ইনস্টল আইকন (⊕ / কম্পিউটার) দেখুন।',
                'Look for the install icon in the right side of the address bar.',
              )}{' '}
              <Chrome className="w-3.5 h-3.5 inline text-forest" aria-hidden="true" />
            </li>
            <li>{t(locale, '“Install Bashundhara” নির্বাচন করুন।', 'Click “Install Bashundhara”.')}</li>
            <li>{t(locale, 'অ্যাপটি আলাদা উইন্ডোতে ওপেন হবে।', 'It will launch in its own standalone window.')}</li>
          </ol>
        </article>
      </section>

      {/* Capabilities & Transparency */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="border border-line rounded-[14px] bg-ivory-surface p-5 flex items-start gap-3">
          <WifiOff className="w-5 h-5 text-forest shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-ink mb-1">
              {t(locale, 'অফলাইন সহায়তা', 'Safe Offline Support')}
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t(
                locale,
                'আগে দেখা সাধারণ পোশাক ও কাপড়ের ক্যাটালগ অফলাইনে দেখা যায়। নিরাপত্তার জন্য অর্ডার, পেমেন্ট ও লগইন সবসময় ইন্টারনেট ছাড়া বন্ধ থাকে।',
                'Previously visited public catalogs and images remain viewable offline. Orders, payments, and sign-in always require a live connection.',
              )}
            </p>
          </div>
        </div>

        <div className="border border-line rounded-[14px] bg-ivory-surface p-5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-forest shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-ink mb-1">
              {t(locale, 'গোপনীয়তা ও নিরাপত্তা', 'Privacy & Isolation')}
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t(
                locale,
                'আপনার ব্যক্তিগত মাপের খাতা, লগইন টোকেন, অর্ডার ও পেমেন্ট রেকর্ড কখনোই ডিভাইস ক্যাশে জমা রাখা হয় না।',
                'Private measurements, login sessions, order histories, and payment details are never stored inside offline browser caches.',
              )}
            </p>
          </div>
        </div>

        <div className="border border-line rounded-[14px] bg-ivory-surface p-5 flex items-start gap-3">
          <Bell className="w-5 h-5 text-forest shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-ink mb-1">
              {t(locale, 'নোটিফিকেশন তথ্য', 'Notifications')}
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t(
                locale,
                'আপনার স্পষ্ট অনুমতি ছাড়া কোনো নোটিফিকেশন চাওয়া হয় না। সার্ভার পুশ ডেলিভারি পরবর্তীতে VAPID কী ও ডাটাবেস যুক্ত হলে চালু হবে।',
                'Permission is only requested when you opt in from App Settings. Live background push requires server VAPID keys and durable storage.',
              )}
            </p>
          </div>
        </div>

        <div className="border border-line rounded-[14px] bg-ivory-surface p-5 flex items-start gap-3">
          <RefreshCw className="w-5 h-5 text-forest shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-ink mb-1">
              {t(locale, 'আপডেট ও আনইনস্টল', 'Updates & Uninstall')}
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t(
                locale,
                'নতুন সংস্করণ এলে আপনার সম্মতিতেই আপডেট হয়। যেকোনো সময় হোম স্ক্রিন আইকনে চেপে ধরে “Uninstall / Remove” করলেই মুছে যাবে।',
                'Updates activate only when you approve them (never mid-checkout). Long-press the home-screen icon anytime to remove or uninstall.',
              )}
            </p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/readymade"
          className="inline-flex items-center gap-2 border border-line hover:border-forest bg-ivory-surface text-ink text-sm font-semibold px-5 min-h-[44px] rounded-[10px]"
        >
          <Download className="w-4 h-4 text-forest" aria-hidden="true" />
          <span>{t(locale, 'রেডিমেড সংগ্রহ দেখুন', 'Explore Readymade')}</span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 bg-forest hover:bg-forest-deep text-ivory text-sm font-semibold px-5 min-h-[44px] rounded-[10px]"
        >
          <span>{t(locale, 'হোম পেজে যান', 'Go to Home')}</span>
        </Link>
      </div>

      {/* Tiny uninstall note icon reference */}
      <p className="text-center text-xs text-ink-muted flex items-center justify-center gap-1.5">
        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>
          {t(
            locale,
            'অ্যাপ আনইনস্টল করলে আপনার সার্ভার অ্যাকাউন্ট বা অর্ডার মুছে যায় না।',
            'Uninstalling the app never deletes your account or order history.',
          )}
        </span>
      </p>
    </div>
  );
}
