'use client';

import type { ReactNode } from 'react';

/**
 * Single centralized contextual bottom action bar for mobile (< 768px).
 * Matches Screen 02 (bag + Buy Now) and Screen 03 (live price + Next Step).
 * Automatically sits at viewport bottom on hidden-nav routes or cleanly above the bottom nav.
 */
export function MobileStickyActions({
  aboveNav = false,
  className = '',
  children,
}: {
  aboveNav?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`md:hidden fixed inset-x-0 z-30 bg-[#f8f5ee]/97 backdrop-blur-md border-t border-[#e4d8c5] shadow-[0_-6px_22px_-12px_rgba(11,34,26,0.22)] no-print ${
        aboveNav ? 'bt-sticky-above-nav' : 'bottom-0'
      } ${className}`}
      style={
        aboveNav
          ? undefined
          : { paddingBottom: 'calc(0.625rem + env(safe-area-inset-bottom, 0px))' }
      }
    >
      <div className="px-3.5 pt-2.5 pb-2.5 flex items-center gap-2.5">
        {children}
      </div>
    </div>
  );
}
