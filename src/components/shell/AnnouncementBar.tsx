import { AlertCircle, RotateCw } from 'lucide-react';
import { SiteInfo } from '../../domain/types';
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
  onRetry,
}: {
  site: SiteInfo | null;
  verifiedAnnouncement?: VerifiedAnnouncement | null;
  siteError?: string | null;
  retrying?: boolean;
  onRetry?: () => void;
}) {
  const state = resolveAnnouncementView(site, verifiedAnnouncement, Date.now(), siteError);

  return (
    <div
      role="region"
      aria-label="ঘোষণা"
      className="bg-obsidian text-ivory text-xs no-print border-b border-white/10"
    >
      <div className="max-w-[1200px] mx-auto px-4 md:px-6 min-h-[34px] py-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center">
        <span>{state.demoTextBn}</span>

        {state.verifiedNoticeBn && (
          <span className="text-gold-light border-l border-white/25 pl-3">
            {state.verifiedNoticeBn}
          </span>
        )}

        {state.hasError && (
          <span
            role="alert"
            className="inline-flex items-center gap-2 text-gold-light border-l border-white/25 pl-3"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{siteError}</span>
            {onRetry && (
              <button
                type="button"
                disabled={retrying}
                onClick={onRetry}
                className="inline-flex items-center gap-1 underline underline-offset-2 text-ivory hover:text-gold-light cursor-pointer disabled:opacity-60 min-h-[28px] whitespace-nowrap"
              >
                <RotateCw className="w-3 h-3" aria-hidden="true" />
                <span>{retrying ? 'লোড হচ্ছে…' : 'আবার চেষ্টা করুন'}</span>
              </button>
            )}
          </span>
        )}
      </div>
    </div>
  );
}
