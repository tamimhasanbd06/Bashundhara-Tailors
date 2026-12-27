import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getAssetById } from './assetManifest';

export interface TailorAssetImageProps {
  assetId?: string;
  src?: string;
  alt?: string;
  fallbackTitleBn?: string;
  categoryLabelBn?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  showSampleTag?: boolean;
}

/**
 * পুনঃব্যবহারযোগ্য, নিরাপদ ও টাইপযুক্ত অ্যাসেট ইমেজ কম্পোনেন্ট।
 * - সর্বদা referrerPolicy="no-referrer" ও বর্ণনামূলক alt টেক্সট।
 * - ত্রুটি বা অনুপস্থিত ছবিতে "ছবি আসছে" ফলব্যাক (ভাঙা ইমেজ ফ্রেম নয়)।
 */
export function TailorAssetImage({
  assetId,
  src,
  alt,
  fallbackTitleBn,
  categoryLabelBn,
  className = '',
  imgClassName = '',
  priority = false,
  showSampleTag = false,
}: TailorAssetImageProps) {
  const [failed, setFailed] = useState(false);
  const entry = assetId ? getAssetById(assetId) : undefined;

  const resolvedSrc = src ?? entry?.src ?? '';
  const resolvedAlt = alt ?? entry?.altBn ?? 'বসুন্ধরা টেইলার্সের নমুনা চিত্র';
  const resolvedTitle = fallbackTitleBn ?? entry?.titleBn ?? 'ছবি আসছে';
  const resolvedCategory = categoryLabelBn ?? entry?.categoryLabelBn;
  const shouldShowSample = showSampleTag || Boolean(entry?.isSample && showSampleTag);

  if (!resolvedSrc || failed) {
    return (
      <div
        role="img"
        aria-label={`${resolvedAlt} — ছবি আসছে`}
        className={`relative flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-forest-soft via-ivory-surface to-sand text-ink-muted p-4 text-center ${className}`}
      >
        <ImageOff className="w-6 h-6 text-forest/70" aria-hidden="true" />
        <span className="text-xs font-medium text-ink">ছবি আসছে</span>
        <span className="text-[11px] text-ink-muted line-clamp-1">{resolvedTitle}</span>
        {resolvedCategory && (
          <span className="text-[11px] text-ink-subtle">{resolvedCategory}</span>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-sand/60 ${className}`}>
      <img
        src={resolvedSrc}
        alt={resolvedAlt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`bt-img-zoom w-full h-full object-cover ${imgClassName}`}
      />
      {shouldShowSample && (
        <span className="absolute bottom-2.5 right-2.5 bg-obsidian/80 text-ivory text-[11px] font-medium px-2.5 py-1 rounded-[6px] tracking-wide">
          নমুনা
        </span>
      )}
    </div>
  );
}
