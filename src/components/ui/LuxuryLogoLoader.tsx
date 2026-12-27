'use client';

import { BrandLogo } from '../shell/BrandLogo';

export interface LuxuryLogoLoaderProps {
  labelBn?: string;
  labelEn?: string;
  fullScreen?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * High-class atelier logo loader with a slow champagne-gold orbital ring,
 * subtle warm shimmer pulse, and bilingual status copy.
 * Automatically honors @media (prefers-reduced-motion: reduce).
 */
export function LuxuryLogoLoader({
  labelBn = 'লোড হচ্ছে…',
  labelEn = 'Preparing Atelier…',
  fullScreen = false,
  compact = false,
  className = '',
}: LuxuryLogoLoaderProps) {
  const sizeClass = compact ? 'w-20 h-20' : 'w-28 h-28 sm:w-32 sm:h-32';
  const logoClass = compact ? 'w-12' : 'w-[76px] sm:w-[88px]';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`flex flex-col items-center justify-center gap-4 text-center ${
        fullScreen ? 'min-h-[65vh] bg-ivory px-4 py-12' : 'py-8 px-4'
      } ${className}`}
    >
      <div className={`relative ${sizeClass} flex items-center justify-center`}>
        {/* Hairline static gold halo */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-gold-border/45 bg-ivory-surface/90 shadow-[0_10px_30px_-14px_rgba(15,61,46,0.22)]"
        />
        {/* Slow rotating champagne-gold orbital arc */}
        <span
          aria-hidden="true"
          className="bt-luxury-ring absolute -inset-1 rounded-full border-2 border-transparent border-t-gold border-r-forest/70"
        />
        {/* Brand logo medallion */}
        <div className="bt-luxury-shimmer relative z-10 flex items-center justify-center">
          <BrandLogo
            width={compact ? 48 : 88}
            brandName="বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স"
            fluid
            className={logoClass}
          />
        </div>
      </div>

      <div className="space-y-1">
        <p className="font-display text-sm sm:text-base font-semibold text-forest tracking-wide">
          {labelBn}
        </p>
        <p className="text-xs font-medium text-ink-muted tracking-[0.06em] uppercase">
          {labelEn}
        </p>
      </div>
    </div>
  );
}
