'use client';

import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import Link from 'next/link';
import { t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { usePwa } from './PwaProvider';

const HIDDEN_BANNER_PREFIXES = ['/login', '/checkout', '/commerce-checkout', '/admin', '/employee', '/desk', '/offline', '/install'];

export function InstallAppButton({
  className = '',
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { locale, navigate, showToast } = useApp();
  const { isInstalled, canPromptInstall, isIos, promptInstall, openIosGuide } = usePwa();

  if (isInstalled) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-semibold text-forest bg-forest-soft px-3 py-2 rounded-[10px] ${className}`}
      >
        <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{t(locale, 'অ্যাপ ইনস্টল করা আছে', 'App Installed')}</span>
      </span>
    );
  }

  const handleClick = async () => {
    if (canPromptInstall) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        showToast(t(locale, 'অ্যাপ ইনস্টল সম্পন্ন হয়েছে।', 'App installed successfully.'));
      }
      return;
    }
    if (isIos) {
      openIosGuide();
      return;
    }
    navigate('/install');
  };

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      className={`inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-deep text-ivory font-semibold rounded-[10px] cursor-pointer transition-colors ${
        compact ? 'text-xs px-3 min-h-[40px]' : 'text-sm px-4 min-h-[44px]'
      } ${className}`}
    >
      <Download className="w-4 h-4 shrink-0 text-gold-light" aria-hidden="true" />
      <span>{t(locale, 'অ্যাপ ইনস্টল করুন', 'Install App')}</span>
    </button>
  );
}

export function PwaInstallBanner() {
  const { locale, route, showToast } = useApp();
  const {
    isInstalled,
    canPromptInstall,
    isIos,
    installPromptDismissed,
    dismissInstallPrompt,
    promptInstall,
    openIosGuide,
  } = usePwa();

  const hiddenRoute = HIDDEN_BANNER_PREFIXES.some(
    (p) => route.path === p || route.path.startsWith(`${p}/`),
  );

  if (isInstalled || installPromptDismissed || hiddenRoute) return null;
  if (!canPromptInstall && !isIos) return null;

  const handleAction = async () => {
    if (canPromptInstall) {
      const result = await promptInstall();
      if (result === 'accepted') {
        showToast(t(locale, 'বসুন্ধরা টেইলার্স অ্যাপ ইনস্টল হয়েছে।', 'App installed successfully.'));
      }
    } else if (isIos) {
      openIosGuide();
    }
  };

  return (
    <div className="bg-ivory-surface border-b border-gold-border/70 px-4 py-2.5 no-print">
      <div className="max-w-[var(--container-max-width)] mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icons/icon-72x72.png"
            alt=""
            width={36}
            height={36}
            className="w-9 h-9 rounded-[8px] shrink-0 border border-gold/40"
          />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-ink truncate">
              {t(locale, 'বসুন্ধরা টেইলার্স অ্যাপ', 'Bashundhara Tailors App')}
            </p>
            <p className="text-[11px] sm:text-xs text-ink-muted truncate">
              {t(
                locale,
                'হোম স্ক্রিনে যোগ করুন দ্রুত ব্রাউজিং ও অর্ডার ট্র্যাকিংয়ের জন্য',
                'Add to Home Screen for fast access & order tracking',
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleAction()}
            className="bg-forest hover:bg-forest-deep text-ivory text-xs font-semibold px-3 min-h-[36px] rounded-[8px] whitespace-nowrap cursor-pointer transition-colors"
          >
            {t(locale, 'ইনস্টল', 'Install')}
          </button>
          <button
            type="button"
            onClick={() => dismissInstallPrompt(7)}
            aria-label={t(locale, 'ইনস্টল বার্তা বন্ধ করুন', 'Dismiss install prompt')}
            className="text-ink-muted hover:text-ink w-9 h-9 inline-flex items-center justify-center rounded-[8px] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function IosInstallGuideModal() {
  const { locale } = useApp();
  const { iosGuideOpen, closeIosGuide } = usePwa();

  if (!iosGuideOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-obsidian/60 p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={t(locale, 'আইফোনে অ্যাপ ইনস্টল নির্দেশিকা', 'iPhone Install Guide')}
      onClick={closeIosGuide}
    >
      <div
        className="w-full max-w-md bg-ivory-surface border border-gold-border rounded-[16px] p-5 sm:p-6 shadow-[var(--shadow-elevated)] space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/icons/icon-96x96.png"
              alt=""
              width={44}
              height={44}
              className="w-11 h-11 rounded-[10px] border border-gold/40"
            />
            <div>
              <h2 className="text-base font-bold text-ink">
                {t(locale, 'iPhone / iPad-এ ইনস্টল করুন', 'Install on iPhone / iPad')}
              </h2>
              <p className="text-xs text-ink-muted">
                {t(locale, 'Safari ব্রাউজার থেকে ৩টি সহজ ধাপ', '3 simple steps in Safari')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeIosGuide}
            aria-label={t(locale, 'বন্ধ করুন', 'Close')}
            className="w-10 h-10 inline-flex items-center justify-center rounded-[8px] border border-line hover:bg-forest-soft cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <ol className="space-y-3 text-sm text-ink">
          <li className="flex items-start gap-3 p-3 rounded-[10px] bg-ivory border border-line">
            <span className="w-6 h-6 rounded-full bg-forest text-ivory text-xs font-bold inline-flex items-center justify-center shrink-0">
              1
            </span>
            <span>
              {t(
                locale,
                'Safari-এর নিচের বার থেকে Share আইকনে ট্যাপ করুন।',
                'Tap the Share icon in the Safari toolbar.',
              )}{' '}
              <Share className="w-4 h-4 inline-block text-forest ml-1" aria-hidden="true" />
            </span>
          </li>
          <li className="flex items-start gap-3 p-3 rounded-[10px] bg-ivory border border-line">
            <span className="w-6 h-6 rounded-full bg-forest text-ivory text-xs font-bold inline-flex items-center justify-center shrink-0">
              2
            </span>
            <span>
              {t(
                locale,
                'তালিকা থেকে “Add to Home Screen” নির্বাচন করুন।',
                'Scroll and tap “Add to Home Screen”.',
              )}{' '}
              <PlusSquare className="w-4 h-4 inline-block text-forest ml-1" aria-hidden="true" />
            </span>
          </li>
          <li className="flex items-start gap-3 p-3 rounded-[10px] bg-ivory border border-line">
            <span className="w-6 h-6 rounded-full bg-forest text-ivory text-xs font-bold inline-flex items-center justify-center shrink-0">
              3
            </span>
            <span>
              {t(
                locale,
                'উপরের ডানপাশে “Add” চাপলে অ্যাপটি হোম স্ক্রিনে যুক্ত হবে।',
                'Tap “Add” in the top-right corner to finish.',
              )}
            </span>
          </li>
        </ol>

        <div className="flex items-center justify-between gap-3 pt-1">
          <Link
            href="/install"
            onClick={closeIosGuide}
            className="text-xs font-semibold text-forest hover:underline"
          >
            {t(locale, 'বিস্তারিত নির্দেশিকা দেখুন', 'View full install guide')}
          </Link>
          <button
            type="button"
            onClick={closeIosGuide}
            className="bg-forest text-ivory text-sm font-semibold px-4 min-h-[42px] rounded-[10px] cursor-pointer"
          >
            {t(locale, 'বুঝেছি', 'Got it')}
          </button>
        </div>
      </div>
    </div>
  );
}
