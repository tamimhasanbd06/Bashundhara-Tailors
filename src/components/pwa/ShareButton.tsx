'use client';

import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { t } from '../../services/i18n';
import { shareContent } from '../../services/pwaManager';
import { useApp } from '../../state/AppContext';

export function ShareButton({
  title,
  text,
  path,
  className = '',
  labelBn = 'শেয়ার',
  labelEn = 'Share',
}: {
  title: string;
  text: string;
  path?: string;
  className?: string;
  labelBn?: string;
  labelEn?: string;
}) {
  const { locale, showToast } = useApp();
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const url =
      typeof window !== 'undefined'
        ? path
          ? new URL(path, window.location.origin).href
          : window.location.href
        : '';

    const result = await shareContent({ title, text, url });
    if (result === 'copied') {
      setCopied(true);
      showToast(t(locale, 'লিংক কপি হয়েছে।', 'Link copied to clipboard.'));
      window.setTimeout(() => setCopied(false), 2200);
    } else if (result === 'failed') {
      showToast(t(locale, 'শেয়ার করা যায়নি।', 'Could not share this link.'));
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      aria-label={t(locale, `${labelBn}: ${title}`, `${labelEn}: ${title}`)}
      className={`inline-flex items-center justify-center gap-1.5 border border-line hover:border-forest bg-ivory-surface text-ink text-xs font-semibold px-3 min-h-[40px] rounded-[10px] hover:bg-forest-soft/50 cursor-pointer transition-colors ${className}`}
    >
      {copied ? (
        <Check className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
      ) : (
        <Share2 className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
      )}
      <span>{copied ? t(locale, 'কপি হয়েছে', 'Copied') : t(locale, labelBn, labelEn)}</span>
    </button>
  );
}
