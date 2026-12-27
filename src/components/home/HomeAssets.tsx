import { useState } from 'react';
import { HERO_BANNER_SRC, PRODUCT_SPRITE_SRC, SpriteCell } from './homeHelpers';

const SPRITE_POSITION: Record<SpriteCell, { left: string; top: string }> = {
  panjabi: { left: '0%', top: '0%' },
  jubba: { left: '-100%', top: '0%' },
  pajama: { left: '0%', top: '-100%' },
  fabric: { left: '-100%', top: '-100%' },
};

/**
 * ০১-ব্যানার: অনুমোদিত প্রচ্ছদ.png (ডানে মডেল, বাঁয়ে খালি অংশ)।
 * ছবি লোড ব্যর্থ হলে পরিষ্কার CSS ফলব্যাক থাকবে।
 */
export function HeroBannerImage({
  alt = 'গাঢ় সবুজ পাঞ্জাবির নকশা',
  className = '',
}: {
  alt?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-forest-soft flex items-center justify-center p-6 text-center text-sm text-ink-muted ${className}`}
      >
        <span>{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={HERO_BANNER_SRC}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover object-right select-none ${className}`}
    />
  );
}

/**
 * ০২, ০৩, ০৫, ০৭: অনুমোদিত পণ্যের-ছবি.png (২x২ গ্রিড) থেকে নির্দিষ্ট ঘর।
 * ঘর অনুপস্থিত হলে বা ছবি ব্যর্থ হলে পরিষ্কার ‘ছবি আসছে’ ফলব্যাক দেখাবে।
 */
export function ProductSpriteTile({
  cell,
  alt,
  swatchHex,
  showSampleTag = false,
  className = '',
}: {
  cell: SpriteCell | null;
  alt: string;
  swatchHex?: string;
  showSampleTag?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!cell || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative overflow-hidden flex items-center justify-center border-b border-line ${className}`}
        style={{ backgroundColor: swatchHex ?? '#eef2ec' }}
      >
        <span
          className={`text-xs font-medium px-3 py-1.5 rounded-[10px] ${
            swatchHex &&
            (swatchHex.startsWith('#1') || swatchHex.startsWith('#2') || swatchHex.startsWith('#0'))
              ? 'bg-obsidian/70 text-ivory'
              : 'bg-ivory-surface/90 text-ink-muted border border-line'
          }`}
        >
          ছবি আসছে
        </span>
      </div>
    );
  }

  const pos = SPRITE_POSITION[cell];

  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative overflow-hidden bg-sand/60 ${className}`}
    >
      <img
        src={PRODUCT_SPRITE_SRC}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="bt-img-zoom absolute max-w-none pointer-events-none select-none"
        style={{
          width: '200%',
          height: '200%',
          left: pos.left,
          top: pos.top,
          objectFit: 'cover',
        }}
      />
      {showSampleTag && (
        <span className="absolute bottom-3 right-3 bg-obsidian/75 text-ivory text-xs px-2.5 py-0.5 rounded-sm">
          নমুনা
        </span>
      )}
    </div>
  );
}
