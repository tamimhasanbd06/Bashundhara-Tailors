import { useState } from 'react';
import { Scissors } from 'lucide-react';
import {
  HERO_BANNER_SRC,
  HERO_BANNER_WEBP_DESKTOP,
  HERO_BANNER_WEBP_MOBILE,
  PRODUCT_SPRITE_SRC,
  PRODUCT_SPRITE_WEBP_DESKTOP,
  PRODUCT_SPRITE_WEBP_MOBILE,
  SpriteCell,
} from './homeHelpers';

const SPRITE_POSITION: Record<SpriteCell, { left: string; top: string }> = {
  panjabi: { left: '0%', top: '0%' },
  jubba: { left: '-100%', top: '0%' },
  pajama: { left: '0%', top: '-100%' },
  fabric: { left: '-100%', top: '-100%' },
};

function isDarkHex(hex?: string): boolean {
  if (!hex) return false;
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return clean.startsWith('1') || clean.startsWith('2') || clean.startsWith('0');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return false;
  return r * 0.299 + g * 0.587 + b * 0.114 < 140;
}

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
    <picture className="contents">
      <source
        type="image/webp"
        srcSet={`${HERO_BANNER_WEBP_MOBILE} 640w, ${HERO_BANNER_WEBP_DESKTOP} 1200w`}
        sizes="100vw"
      />
      <img
        src={HERO_BANNER_SRC}
        alt={alt}
        width={1200}
        height={640}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover object-right select-none ${className}`}
      />
    </picture>
  );
}

/**
 * ০২, ০৩, ০৫, ০৭: অনুমোদিত পণ্যের-ছবি.png (২x২ গ্রিড) থেকে নির্দিষ্ট ঘর।
 * ঘর অনুপস্থিত হলে বা ছবি ব্যর্থ হলে পরিশীলিত টেক্সটাইল সোয়াচ কার্ড দেখাবে।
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
    const dark = isDarkHex(swatchHex);
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative overflow-hidden bt-swatch-fallback flex flex-col items-center justify-center p-6 border-b border-line ${className}`}
        style={{ backgroundColor: swatchHex ?? '#ede3d2' }}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-3 rounded-[10px] border ${
            dark ? 'border-gold-light/30' : 'border-gold-border/75'
          }`}
        />
        <div className="relative z-10 flex flex-col items-center text-center gap-2.5 px-3">
          <span
            className={`inline-flex items-center justify-center w-11 h-11 rounded-full border ${
              dark
                ? 'border-gold-light/45 bg-white/[0.06] text-gold-light'
                : 'border-gold-border bg-ivory-surface/85 text-forest'
            }`}
          >
            <Scissors className="w-4 h-4" aria-hidden="true" />
          </span>
          <span
            className={`font-display text-sm font-medium leading-snug line-clamp-2 ${
              dark ? 'text-ivory' : 'text-ink'
            }`}
          >
            {alt}
          </span>
          <span
            className={`text-xs font-medium ${
              dark ? 'text-gold-light' : 'text-ink-muted'
            }`}
          >
            রঙের নমুনা · ছবি আসছে
          </span>
        </div>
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
      <picture className="contents">
        <source
          type="image/webp"
          srcSet={`${PRODUCT_SPRITE_WEBP_MOBILE} 480w, ${PRODUCT_SPRITE_WEBP_DESKTOP} 800w`}
          sizes="(max-width: 767px) 50vw, 400px"
        />
        <img
          src={PRODUCT_SPRITE_SRC}
          alt={alt}
          width={800}
          height={800}
          loading="lazy"
          decoding="async"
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
      </picture>
      {showSampleTag && (
        <span className="absolute bottom-3 right-3 bg-obsidian/75 text-ivory text-xs px-2.5 py-0.5 rounded-sm">
          নমুনা
        </span>
      )}
    </div>
  );
}
