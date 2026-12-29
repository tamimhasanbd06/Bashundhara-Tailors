'use client';

import { RefreshCw, Wifi, WifiOff, X } from 'lucide-react';
import { t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { usePwa } from './PwaProvider';

const CHECKOUT_PATHS = ['/checkout', '/commerce-checkout'];

/**
 * Compact status strip for offline state, server-verified reconnection, and
 * user-approved Service Worker updates (avoids disrupting active checkout/payment).
 */
export function PwaStatusBar() {
  const { locale, route } = useApp();
  const {
    isOnline,
    justReconnected,
    dismissReconnected,
    updateAvailable,
    applyUpdate,
  } = usePwa();

  const onCheckout = CHECKOUT_PATHS.some(
    (p) => route.path === p || route.path.startsWith(`${p}/`),
  );

  if (!isOnline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="bg-obsidian text-ivory border-b border-gold/40 px-4 py-2 text-xs sm:text-sm no-print"
      >
        <div className="max-w-[var(--container-max-width)] mx-auto flex items-center justify-center gap-2 text-center">
          <WifiOff className="w-4 h-4 text-gold-light shrink-0" aria-hidden="true" />
          <span>
            {t(
              locale,
              'আপনি অফলাইনে আছেন — লগইন, অর্ডার ও পেমেন্ট আপাতত বন্ধ থাকবে।',
              'You are offline — sign-in, orders, and payments are temporarily unavailable.',
            )}
          </span>
        </div>
      </div>
    );
  }

  if (updateAvailable && !onCheckout) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="bg-forest-deep text-ivory border-b border-gold/50 px-4 py-2 text-xs sm:text-sm no-print"
      >
        <div className="max-w-[var(--container-max-width)] mx-auto flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-gold-light shrink-0" aria-hidden="true" />
            {t(
              locale,
              'অ্যাপের একটি নতুন সংস্করণ প্রস্তুত রয়েছে।',
              'A new version of the app is ready.',
            )}
          </span>
          <button
            type="button"
            onClick={applyUpdate}
            className="bg-gold text-obsidian font-semibold px-3 py-1.5 min-h-[34px] rounded-[8px] text-xs hover:bg-gold-light cursor-pointer transition-colors"
          >
            {t(locale, 'এখনই আপডেট করুন', 'Update Now')}
          </button>
        </div>
      </div>
    );
  }

  if (justReconnected) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="bg-forest text-ivory border-b border-gold/30 px-4 py-2 text-xs sm:text-sm no-print"
      >
        <div className="max-w-[var(--container-max-width)] mx-auto flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <Wifi className="w-4 h-4 text-gold-light shrink-0" aria-hidden="true" />
            {t(
              locale,
              'ইন্টারনেট সংযোগ পুনরায় স্থাপিত হয়েছে।',
              'Connection restored and verified.',
            )}
          </span>
          <button
            type="button"
            onClick={dismissReconnected}
            aria-label={t(locale, 'বার্তা বন্ধ করুন', 'Dismiss')}
            className="text-ivory/80 hover:text-ivory p-1 cursor-pointer min-w-[32px] min-h-[32px] inline-flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return null;
}
