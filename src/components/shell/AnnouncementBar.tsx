import { AlertCircle, RotateCw } from 'lucide-react';
import { SiteInfo } from '../../domain/types';
import { AppLocale, getDictText, t } from '../../services/i18n';
import { resolveAnnouncementView, VerifiedAnnouncement } from './shellHelpers';

/**
 * উপাদান ০১ • ঘোষণা
 * উপরে সরু কালো বার। ডেমো সতর্কতা লুকানো যাবে না।
 * যাচাইকৃত ঘোষণার মেয়াদ পেরোলে কেবল সেটিই সরবে।
 */
export function AnnouncementBar({
  site,
  verifiedAnnouncement = null,
  siteError = null,
  retrying = false,
  locale = 'bn',
  onRetry,
}: {
  site: SiteInfo | null;
  verifiedAnnouncement?: VerifiedAnnouncement | null;
  siteError?: string | null;
  retrying?: boolean;
  locale?: AppLocale;
  onRetry?: () => void;
}) {
  const state = resolveAnnouncementView(site, verifiedAnnouncement, Date.now(), siteError);
  const demoNotice =
    locale === 'en' ? getDictText('notifications', 'demoBanner', 'en') : state.demoTextBn;

  return (
    <div
      role="region"
      aria-label={t(locale, 'ঘোষণা', 'Announcement')}
      className="bg-midnight-forest text-ivory text-xs no-print border-b border-gold/25 overflow-x-clip"
    >
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 min-h-[36px] py-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center">
        <span>{demoNotice}</span>

        {state.verifiedNoticeBn && (
          <span className="text-gold-light sm:border-l sm:border-white/25 sm:pl-3">
            {state.verifiedNoticeBn}
          </span>
        )}

        {state.hasError && (
          <span
            role="alert"
            className="inline-flex flex-wrap items-center justify-center gap-2 text-gold-light sm:border-l sm:border-white/25 sm:pl-3"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{siteError}</span>
            {onRetry && (
              <button
                type="button"
                disabled={retrying}
                onClick={onRetry}
                className="inline-flex items-center gap-1 underline underline-offset-2 text-ivory hover:text-gold-light cursor-pointer disabled:opacity-60 min-h-[44px] sm:min-h-[28px] px-1 whitespace-nowrap"
              >
                <RotateCw className="w-3 h-3" aria-hidden="true" />
                <span>
                  {retrying
                    ? getDictText('notifications', 'loading', locale)
                    : getDictText('actions', 'retry', locale)}
                </span>
              </button>
            )}
          </span>
        )}
      </div>
    </div>
  );
}
