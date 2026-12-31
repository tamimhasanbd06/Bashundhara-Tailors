'use client';

import { ChevronRight } from 'lucide-react';

/**
 * Compact mobile section header matching approved Screen 01 ("নতুন সংগ্রহ →").
 */
export function MobileSectionHeader({
  title,
  actionLabel,
  onAction,
  className = '',
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      <h2 className="font-serif text-[20px] font-bold text-[#121c17] leading-tight">
        {title}
      </h2>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-[#103d30] min-h-[44px] px-1 -mr-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{actionLabel}</span>
          <ChevronRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
