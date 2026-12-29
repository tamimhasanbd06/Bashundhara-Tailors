'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  BellOff,
  Globe,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { t } from '../../services/i18n';
import { triggerLocalDemoNotification } from '../../services/pwaManager';
import { useApp } from '../../state/AppContext';
import { InstallAppButton } from './PwaInstallPrompt';
import { usePwa } from './PwaProvider';

export function AppSettingsPanel() {
  const { locale, toggleLocale, showToast } = useApp();
  const {
    swVersion,
    swRegistered,
    isOnline,
    isInstalled,
    updateAvailable,
    applyUpdate,
    checkForUpdates,
    notificationPermission,
    vapidReady,
    notifPrefs,
    updateNotifPrefs,
    requestNotificationPermission,
    cacheSummary,
    clearSafeCaches,
  } = usePwa();

  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    const result = await checkForUpdates();
    setCheckingUpdate(false);
    if (result === 'updated') {
      showToast(t(locale, 'নতুন সংস্করণ পাওয়া গেছে।', 'A new update is ready to install.'));
    } else if (result === 'up-to-date') {
      showToast(t(locale, 'আপনি সর্বশেষ সংস্করণে আছেন।', 'You are on the latest version.'));
    } else {
      showToast(
        t(
          locale,
          'ডেভেলপমেন্ট মোড বা এই ব্রাউজারে আপডেট যাচাই উপলব্ধ নয়।',
          'Update check requires an active production service worker.',
        ),
      );
    }
  };

  const handleEnableNotifications = async () => {
    const result = await requestNotificationPermission();
    if (result === 'granted') {
      showToast(
        t(
          locale,
          'নোটিফিকেশন অনুমতি পাওয়া গেছে (ডেমো মোড)।',
          'Notifications enabled (local demo mode).',
        ),
      );
    } else if (result === 'denied') {
      showToast(
        t(
          locale,
          'ব্রাউজার সেটিংস থেকে নোটিফিকেশন বন্ধ করা রয়েছে।',
          'Notifications are blocked in your browser settings.',
        ),
      );
    } else {
      showToast(
        t(
          locale,
          'এই ব্রাউজারে নোটিফিকেশন সমর্থিত নয়।',
          'Notifications are not supported in this browser.',
        ),
      );
    }
  };

  const handleSendDemoNotif = async () => {
    const sent = await triggerLocalDemoNotification(
      t(locale, 'বসুন্ধরা টেইলার্স', 'Bashundhara Tailors'),
      t(
        locale,
        'এটি একটি স্থানীয় পরীক্ষামূলক নোটিফিকেশন।',
        'This is a local preview notification from your device.',
      ),
      '/account',
    );
    if (sent) {
      showToast(t(locale, 'পরীক্ষামূলক নোটিফিকেশন পাঠানো হয়েছে।', 'Local test notification shown.'));
    }
  };

  const handleClearCaches = async () => {
    setClearing(true);
    const removed = await clearSafeCaches();
    setClearing(false);
    setConfirmClear(false);
    showToast(
      t(
        locale,
        `${removed}টি পাবলিক ক্যাশ পরিষ্কার হয়েছে।`,
        `Cleared ${removed} public cache store(s).`,
      ),
    );
  };

  return (
    <section
      aria-labelledby="bt-app-settings-title"
      className="border border-gold-border/70 rounded-[16px] bg-ivory-surface p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <h2 id="bt-app-settings-title" className="font-display text-xl font-semibold text-ink">
            {t(locale, 'অ্যাপ সেটিংস ও ইনস্টল তথ্য', 'App Settings & PWA Info')}
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            {t(
              locale,
              'ইনস্টলেশন, ভাষা, নোটিফিকেশন পছন্দ, আপডেট ও নিরাপদ ক্যাশ ব্যবস্থাপনা।',
              'Manage app installation, language, notification preferences, updates, and public cache.',
            )}
          </p>
        </div>
        <span className="text-xs font-mono text-forest bg-forest-soft px-2.5 py-1 rounded-[8px]">
          v{swVersion}
        </span>
      </div>

      {/* Status summary grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
        <div className="border border-line rounded-[12px] bg-ivory p-3.5 flex items-center gap-3">
          <Smartphone className="w-5 h-5 text-forest shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs text-ink-muted">{t(locale, 'ইনস্টল অবস্থা', 'Install Status')}</p>
            <p className="font-semibold text-ink">
              {isInstalled
                ? t(locale, 'ইনস্টল করা আছে', 'Installed')
                : t(locale, 'ব্রাউজারে চলছে', 'Browser mode')}
            </p>
          </div>
        </div>
        <div className="border border-line rounded-[12px] bg-ivory p-3.5 flex items-center gap-3">
          {isOnline ? (
            <Wifi className="w-5 h-5 text-forest shrink-0" aria-hidden="true" />
          ) : (
            <WifiOff className="w-5 h-5 text-gold-dark shrink-0" aria-hidden="true" />
          )}
          <div>
            <p className="text-xs text-ink-muted">{t(locale, 'নেটওয়ার্ক', 'Connection')}</p>
            <p className="font-semibold text-ink">
              {isOnline ? t(locale, 'অনলাইন', 'Online') : t(locale, 'অফলাইন', 'Offline')}
            </p>
          </div>
        </div>
        <div className="border border-line rounded-[12px] bg-ivory p-3.5 flex items-center gap-3">
          <RefreshCw className="w-5 h-5 text-forest shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs text-ink-muted">{t(locale, 'সার্ভিস ওয়ার্কার', 'Offline Engine')}</p>
            <p className="font-semibold text-ink">
              {swRegistered
                ? t(locale, 'সক্রিয়', 'Active')
                : t(locale, 'প্রোডাকশনে সক্রিয় হয়', 'Production only')}
            </p>
          </div>
        </div>
      </div>

      {/* Install & Language actions */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <InstallAppButton />
        <Link
          href="/install"
          className="inline-flex items-center justify-center border border-line hover:border-forest text-ink text-sm font-medium px-4 min-h-[44px] rounded-[10px] hover:bg-forest-soft/40 transition-colors"
        >
          {t(locale, 'ইনস্টল নির্দেশিকা', 'Install Guide')}
        </Link>
        <button
          type="button"
          onClick={toggleLocale}
          className="inline-flex items-center justify-center gap-2 border border-line hover:border-forest text-ink text-sm font-medium px-4 min-h-[44px] rounded-[10px] hover:bg-forest-soft/40 cursor-pointer transition-colors"
        >
          <Globe className="w-4 h-4 text-forest" aria-hidden="true" />
          <span>{locale === 'bn' ? 'English (EN)' : 'বাংলা (BN)'}</span>
        </button>
      </div>

      {/* Notifications preferences */}
      <div className="border-t border-line pt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {notificationPermission === 'granted' ? (
              <Bell className="w-4 h-4 text-forest" aria-hidden="true" />
            ) : (
              <BellOff className="w-4 h-4 text-ink-muted" aria-hidden="true" />
            )}
            <h3 className="text-sm font-semibold text-ink">
              {t(locale, 'নোটিফিকেশন পছন্দ', 'Notification Preferences')}
            </h3>
          </div>
          <span className="text-xs text-ink-muted">
            {notificationPermission === 'granted'
              ? t(locale, 'অনুমতি দেওয়া আছে', 'Allowed')
              : notificationPermission === 'denied'
                ? t(locale, 'বন্ধ করা আছে', 'Blocked')
                : notificationPermission === 'unsupported'
                  ? t(locale, 'অসমর্থিত', 'Unsupported')
                  : t(locale, 'অনুমতি নেওয়া হয়নি', 'Not requested')}
          </span>
        </div>

        <p className="text-xs text-ink-muted leading-relaxed">
          {vapidReady
            ? t(
                locale,
                'পুশ কী কনফিগার করা আছে। চূড়ান্ত ডেলিভারির জন্য সার্ভার ডাটাবেস যুক্ত থাকা প্রয়োজন।',
                'Public VAPID key detected. Durable server storage is required for background delivery.',
              )
            : t(
                locale,
                'নোটিফিকেশন আর্কিটেকচার প্রস্তুত রয়েছে। বর্তমানে VAPID কী ও সার্ভার ডাটাবেস না থাকায় কেবল স্থানীয় ডেমো প্রিভিউ সমর্থিত।',
                'Notification architecture is ready. Because VAPID keys and a durable database are not configured yet, only local preview notifications are available.',
              )}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-sm">
          {(
            [
              ['orderUpdates', t(locale, 'অর্ডার আপডেট', 'Order updates')],
              ['fittingReminders', t(locale, 'ফিটিং রিমাইন্ডার', 'Fitting reminders')],
              ['promotions', t(locale, 'নতুন সংগ্রহ', 'New collections')],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between gap-2 border border-line rounded-[10px] bg-ivory px-3 py-2.5 min-h-[44px] cursor-pointer"
            >
              <span className="text-xs sm:text-sm text-ink">{label}</span>
              <input
                type="checkbox"
                checked={notifPrefs[key]}
                onChange={(e) => updateNotifPrefs({ [key]: e.target.checked })}
                className="w-4 h-4 accent-[#0f3d2e] cursor-pointer"
              />
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
            <button
              type="button"
              onClick={() => void handleEnableNotifications()}
              className="border border-forest text-forest hover:bg-forest-soft text-xs font-semibold px-3.5 min-h-[40px] rounded-[10px] cursor-pointer transition-colors"
            >
              {t(locale, 'নোটিফিকেশন চালু করুন', 'Enable Notifications')}
            </button>
          )}
          {notificationPermission === 'granted' && (
            <button
              type="button"
              onClick={() => void handleSendDemoNotif()}
              className="border border-forest text-forest hover:bg-forest-soft text-xs font-semibold px-3.5 min-h-[40px] rounded-[10px] cursor-pointer transition-colors"
            >
              {t(locale, 'স্থানীয় ডেমো পরীক্ষা করুন', 'Send Local Test')}
            </button>
          )}
        </div>
      </div>

      {/* Updates & Public Cache management */}
      <div className="border-t border-line pt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-ink-muted">
          {t(
            locale,
            `অ্যাপের পাবলিক ক্যাশ: ${cacheSummary.cacheCount}টি স্টোর (${cacheSummary.entryCount}টি ফাইল)`,
            `App public cache: ${cacheSummary.cacheCount} store(s) (${cacheSummary.entryCount} item(s))`,
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {updateAvailable ? (
            <button
              type="button"
              onClick={applyUpdate}
              className="bg-gold text-obsidian text-xs font-semibold px-3.5 min-h-[40px] rounded-[10px] cursor-pointer"
            >
              {t(locale, 'নতুন আপডেট চালু করুন', 'Apply Update')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleCheckUpdate()}
              disabled={checkingUpdate}
              className="inline-flex items-center gap-1.5 border border-line hover:border-forest text-ink text-xs font-semibold px-3.5 min-h-[40px] rounded-[10px] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{t(locale, 'আপডেট যাচাই করুন', 'Check Updates')}</span>
            </button>
          )}

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 border border-line hover:border-red-700 text-ink-muted hover:text-red-800 text-xs font-semibold px-3.5 min-h-[40px] rounded-[10px] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t(locale, 'পাবলিক ক্যাশ মুছুন', 'Clear Cache')}</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleClearCaches()}
                disabled={clearing}
                className="bg-red-800 text-white text-xs font-semibold px-3 min-h-[40px] rounded-[10px] cursor-pointer disabled:opacity-60"
              >
                {clearing ? t(locale, 'মুছছে...', 'Clearing...') : t(locale, 'নিশ্চিত করুন', 'Confirm')}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="border border-line text-ink text-xs font-medium px-3 min-h-[40px] rounded-[10px] cursor-pointer"
              >
                {t(locale, 'বাতিল', 'Cancel')}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Privacy & security note */}
      <div className="bg-ivory border border-gold-border/50 rounded-[12px] p-3.5 flex items-start gap-2.5 text-xs text-ink-muted leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-forest shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          {t(
            locale,
            'নিরাপত্তা নীতি: লগইন সেশন, পেমেন্ট তথ্য, অর্ডার ইতিহাস, মাপের খাতা বা অ্যাডমিন ডাটা কখনোই ব্রাউজার ক্যাশে সংরক্ষিত হয় না। ক্যাশ মুছলে আপনার সার্ভার অ্যাকাউন্টে কোনো প্রভাব পড়ে না।',
            'Privacy note: Login sessions, payments, order records, measurements, and staff data are never stored in browser caches. Clearing cache never removes your server account data.',
          )}
        </span>
      </div>
    </section>
  );
}
