'use client';

import { useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import { t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';

export interface ShareButtonProps {
  title: string;
  text?: string;
  /** Clean canonical path (e.g. `/readymade/royal-forest-cotton-panjabi`). Query/session params stripped. */
  path: string;
  compact?: boolean;
  className?: string;
}

/**
 * Reusable accessible Share action for products, fabrics, modals, and public entry pages.
 * - Uses native Web Share API where supported.
 * - Falls back to an accessible modal with Copy Link, WhatsApp, and Facebook share links.
 * - Never includes private measurements, customer identities, payment info, or query secrets.
 */
export function ShareButton({
  title,
  text,
  path,
  compact = false,
  className = '',
}: ShareButtonProps) {
  const { locale, showToast } = useApp();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const buildCleanUrl = () => {
    const cleanPath = (path.split('?')[0].split('#')[0] || '/').trim();
    const normalized = cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
    if (typeof window !== 'undefined' && window.location?.origin) {
      return `${window.location.origin}${normalized}`;
    }
    return normalized;
  };

  const handleShare = async () => {
    const url = buildCleanUrl();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text: text || title, url });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    setOpen(true);
  };

  const handleCopy = async () => {
    const url = buildCleanUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast(t(locale, 'লিংক কপি হয়েছে।', 'Link copied to clipboard.'));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(t(locale, 'লিংক কপি করা যায়নি।', 'Unable to copy link.'));
    }
  };

  const shareUrl = open ? buildCleanUrl() : '';
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(`${title} — ${shareUrl}`);

  return (
    <>
      <button
        type="button"
        onClick={() => void handleShare()}
        aria-label={t(locale, `${title} শেয়ার করুন`, `Share ${title}`)}
        className={`inline-flex items-center justify-center gap-1.5 border border-gold-border bg-ivory-surface hover:bg-forest-soft/60 text-forest rounded-[10px] font-medium cursor-pointer transition-colors ${
          compact ? 'px-3 min-h-[38px] text-xs' : 'px-4 min-h-[44px] text-sm'
        } ${className}`}
      >
        <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        {!compact && <span>{t(locale, 'শেয়ার', 'Share')}</span>}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bt-share-dialog-title"
          className="fixed inset-0 z-[85] bg-obsidian/60 p-4 flex items-center justify-center"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[16px] border border-gold-border bg-ivory-surface p-5 space-y-4 shadow-[var(--shadow-elevated)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="bt-share-dialog-title" className="font-serif text-lg font-bold text-ink">
                  {t(locale, 'পণ্যটি শেয়ার করুন', 'Share this page')}
                </h2>
                <p className="text-xs text-ink-muted mt-0.5 line-clamp-1">{title}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t(locale, 'বন্ধ করুন', 'Close')}
                className="min-w-[36px] min-h-[36px] rounded-[8px] inline-flex items-center justify-center text-ink-muted hover:bg-sand/60 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-2 border border-line rounded-[10px] bg-ivory px-3 py-2">
              <span className="text-xs text-ink truncate flex-1 select-all">{shareUrl}</span>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1 bg-forest text-ivory text-xs font-semibold px-3 min-h-[34px] rounded-[8px] cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{copied ? t(locale, 'কপি হয়েছে', 'Copied') : t(locale, 'কপি', 'Copy')}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs font-semibold">
              <a
                href={`https://wa.me/?text=${encodedText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] rounded-[10px] border border-emerald-700/30 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 inline-flex items-center justify-center gap-1.5"
              >
                <span>{t(locale, 'হোয়াটসঅ্যাপ', 'WhatsApp')}</span>
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] rounded-[10px] border border-blue-700/30 bg-blue-50 text-blue-900 hover:bg-blue-100 inline-flex items-center justify-center gap-1.5"
              >
                <span>{t(locale, 'ফেসবুক', 'Facebook')}</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
