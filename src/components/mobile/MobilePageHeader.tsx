'use client';

import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

/**
 * Mobile-only compact native app-style internal page header (Screen 02 / Screen 03).
 * Strictly hidden at >= 768px (`md:hidden`) so desktop/tablet headers remain untouched.
 */
export function MobilePageHeader({
  title,
  subtitle,
  onBack,
  backLabel = 'Back',
  rightSlot,
  progressPercent,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  rightSlot?: ReactNode;
  progressPercent?: number;
}) {
  return (
    <div
      className="md:hidden sticky top-[56px] z-30 bg-[#f8f5ee]/96 backdrop-blur-md border-b border-[#e4d8c5]/80 no-print"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <div className="min-h-[52px] px-2 flex items-center justify-between gap-2">
        <div className="w-11 shrink-0 flex items-center justify-start">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={backLabel}
              className="w-11 h-11 rounded-[10px] inline-flex items-center justify-center text-[#121c17] hover:bg-[#e6eee9]/70 active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.9} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex-1 min-w-0 text-center">
          <p className="text-[15px] font-semibold text-[#121c17] leading-tight truncate">
            {title}
          </p>
          {subtitle && (
            <p className="text-[11px] font-medium text-[#5f625b] leading-tight truncate mt-0.5 tabular-nums">
              {subtitle}
            </p>
          )}
        </div>

        <div className="min-w-[44px] shrink-0 flex items-center justify-end gap-1">
          {rightSlot}
        </div>
      </div>

      {typeof progressPercent === 'number' && (
        <div className="h-[3px] w-full bg-[#e4d8c5]/60 overflow-hidden" aria-hidden="true">
          <div
            className="h-full bg-[#b8924a] transition-all duration-300"
            style={{ width: `${Math.max(4, Math.min(100, progressPercent))}%` }}
          />
        </div>
      )}
    </div>
  );
}
