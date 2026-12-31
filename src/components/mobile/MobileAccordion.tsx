'use client';

import { ReactNode, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * Lightweight accessible accordion designed for mobile product details, FAQs, specs, and policies.
 */
export function MobileAccordion({
  title,
  defaultOpen = false,
  children,
  className = '',
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={`border-b border-[#e4d8c5] ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[48px] py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
      >
        <span className="text-[14px] font-semibold text-[#121c17]">{title}</span>
        <ChevronDown
          className={`w-4 h-4 text-[#5f625b] shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#103d30]' : ''
          }`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="pb-4 text-[13.5px] leading-relaxed text-[#5f625b]">
          {children}
        </div>
      )}
    </div>
  );
}
