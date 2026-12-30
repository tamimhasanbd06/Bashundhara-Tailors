import { useState } from 'react';

/**
 * অনুমোদিত ভেক্টর SVG ব্র্যান্ড লোগো (`public/assets/brand/logo.svg`, aspect-ratio: 367.7 / 179.7)।
 * ছবি লোড না হলে নিরাপদ টেক্সট ফলব্যাক দেখাবে এবং ডার্ক ব্যাকগ্রাউন্ডে `tone="light"` সমর্থন করে।
 */
export function BrandLogo({
  width,
  brandName = 'বসুন্ধরা টেইলার্স',
  className = '',
  fluid = false,
  tone = 'dark',
}: {
  width: 130 | 112 | number;
  brandName?: string;
  className?: string;
  fluid?: boolean;
  tone?: 'dark' | 'light';
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className={`inline-block font-display font-bold leading-tight whitespace-nowrap truncate max-w-[140px] sm:max-w-none ${
          tone === 'light' ? 'text-ivory' : 'text-ink'
        } ${className}`}
        style={fluid ? undefined : { width }}
      >
        {brandName}
      </span>
    );
  }

  return (
    <span
      className={`relative block shrink-0 ${className}`}
      style={fluid ? { aspectRatio: '367.7 / 179.7' } : { width, aspectRatio: '367.7 / 179.7' }}
    >
      <img
        src="/assets/brand/logo.svg"
        alt={brandName}
        width={368}
        height={180}
        decoding="async"
        onError={() => setFailed(true)}
        className={`w-full h-full object-contain pointer-events-none select-none ${
          tone === 'light' ? 'brightness-0 invert' : ''
        }`}
      />
    </span>
  );
}
