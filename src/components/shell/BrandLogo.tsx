import { useState } from 'react';

/**
 * ০৫-অ্যাসেট/লোগোর-দৃশ্য.html অনুযায়ী অনুমোদিত ক্রপ (aspect-ratio: 408/206)।
 * ছবি লোড না হলে নিরাপদ টেক্সট ফলব্যাক দেখাবে (কোনো ভাঙা ছবির ফ্রেম থাকবে না)।
 */
export function BrandLogo({
  width,
  brandName = 'বসুন্ধরা টেইলার্স',
  className = '',
  fluid = false,
}: {
  width: 130 | 112 | number;
  brandName?: string;
  className?: string;
  fluid?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className={`inline-block font-display font-bold leading-tight text-ink whitespace-nowrap truncate max-w-[140px] sm:max-w-none ${className}`}
        style={fluid ? undefined : { width }}
      >
        {brandName}
      </span>
    );
  }

  return (
    <span
      className={`relative block overflow-hidden shrink-0 ${className}`}
      style={fluid ? { aspectRatio: '408 / 206' } : { width, aspectRatio: '408 / 206' }}
    >
      <img
        src="/assets/brand-logo.webp"
        alt={brandName}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="absolute max-w-none pointer-events-none select-none"
        style={{
          width: '176.470588%',
          left: '-39.215686%',
          top: '-264.07767%',
        }}
      />
    </span>
  );
}
