'use client';

import { ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Reusable mobile-native slide-up bottom sheet (becomes centered modal on sm+/md+ automatically).
 * Manages background scroll lock, Escape closing, grab handle affordance, and safe-area insets.
 */
export function MobileBottomSheet({
  open,
  title,
  onClose,
  closeLabel = 'Close',
  footer,
  maxWidthClass = 'sm:max-w-lg',
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  closeLabel?: string;
  footer?: ReactNode;
  maxWidthClass?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.dataset.btFullscreen = 'true';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      delete document.body.dataset.btFullscreen;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b221a]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`bt-sheet-in w-full ${maxWidthClass} max-h-[88dvh] flex flex-col bg-[#fffcf7] rounded-t-[20px] sm:rounded-[16px] border border-[#e4d8c5] shadow-[0_-8px_36px_-10px_rgba(11,34,26,0.28)] overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle affordance */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-[#c8b89a]" />
        </div>

        <div className="px-4 sm:px-5 py-3 border-b border-[#e4d8c5] flex items-center justify-between gap-3 shrink-0">
          <h2 className="font-serif text-lg font-semibold text-[#121c17] truncate">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="w-10 h-10 rounded-[10px] border border-[#e4d8c5] inline-flex items-center justify-center text-[#121c17] hover:bg-[#f8f5ee] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5 py-4">
          {children}
        </div>

        {footer && (
          <div
            className="border-t border-[#e4d8c5] bg-[#f8f5ee] px-4 sm:px-5 py-3 shrink-0"
            style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
