'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface BaseOverlayProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  closeLabel?: string;
  children: ReactNode;
  testId?: string;
}

function useIsMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  return mounted;
}

function useOverlayLifecycle(open: boolean, onClose: () => void, containerRef: React.RefObject<HTMLElement | null>) {
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    const prevFullscreen = document.body.dataset.btFullscreen;
    document.body.style.overflow = 'hidden';
    document.body.dataset.btFullscreen = 'true';

    // Focus first interactive element inside dialog cleanly
    const timer = window.setTimeout(() => {
      const el = containerRef.current;
      if (!el) return;
      const focusable = el.querySelector<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusable) focusable.focus();
    }, 10);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && containerRef.current) {
        const nodes = containerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey && (active === first || !containerRef.current.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !containerRef.current.contains(active))) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      if (prevFullscreen) {
        document.body.dataset.btFullscreen = prevFullscreen;
      } else {
        delete document.body.dataset.btFullscreen;
      }
      window.removeEventListener('keydown', onKeyDown);
      prevFocusRef.current?.focus?.();
    };
  }, [open, containerRef]);
}

/**
 * Reusable Luxury Modal: centered card on tablet/desktop, optional bottom-sheet morph on mobile.
 */
export function LuxuryModal({
  open,
  onClose,
  title,
  subtitle,
  closeLabel = 'Close',
  children,
  size = 'md',
  mobileSheet = false,
  className = '',
  testId,
}: BaseOverlayProps & {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  mobileSheet?: boolean;
  className?: string;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const mounted = useIsMounted();
  const active = open && mounted;
  useOverlayLifecycle(active, onClose, panelRef);

  if (!active || typeof document === 'undefined') return null;

  const sizeClass =
    size === 'sm'
      ? 'md:max-w-md'
      : size === 'lg'
        ? 'md:max-w-3xl'
        : size === 'xl'
          ? 'md:max-w-4xl'
          : 'md:max-w-xl';

  return createPortal(
    <div
      className={`fixed inset-0 z-[70] flex ${
        mobileSheet ? 'items-end md:items-center md:p-6' : 'items-center p-4 sm:p-6'
      } justify-center bg-obsidian/55 backdrop-blur-[2px] bt-backdrop-in`}
      role="dialog"
      aria-modal="true"
      data-testid={testId}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full ${sizeClass} bg-ivory-surface border border-gold-border/80 shadow-[var(--shadow-elevated)] overflow-hidden flex flex-col max-h-[92dvh] ${
          mobileSheet
            ? 'rounded-t-[20px] md:rounded-[18px] bt-sheet-in md:bt-panel-in pb-[env(safe-area-inset-bottom,0px)] md:pb-0'
            : 'rounded-[18px] bt-panel-in'
        } ${className}`}
      >
        {mobileSheet && (
          <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0" aria-hidden="true">
            <span className="w-10 h-1 rounded-full bg-gold-border/80" />
          </div>
        )}
        {(title || subtitle) && (
          <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-line flex items-start justify-between gap-3 shrink-0">
            <div className="min-w-0">
              {title && (
                <h2 className="font-serif text-lg sm:text-xl font-bold text-ink leading-snug">
                  {title}
                </h2>
              )}
              {subtitle && <p className="text-xs sm:text-sm text-ink-muted mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="w-10 h-10 shrink-0 rounded-[10px] border border-line hover:border-gold-border bg-ivory text-ink inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Reusable Luxury Drawer: slides from right, left, or bottom with full keyboard accessibility.
 */
export function LuxuryDrawer({
  open,
  onClose,
  title,
  subtitle,
  closeLabel = 'Close',
  side = 'right',
  children,
  testId,
}: BaseOverlayProps & {
  side?: 'right' | 'left' | 'bottom';
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const mounted = useIsMounted();
  const active = open && mounted;
  useOverlayLifecycle(active, onClose, panelRef);

  if (!active || typeof document === 'undefined') return null;

  const posClass =
    side === 'left'
      ? 'justify-start items-stretch'
      : side === 'bottom'
        ? 'justify-center items-end'
        : 'justify-end items-stretch';

  const panelClass =
    side === 'left'
      ? 'w-[min(380px,92vw)] h-full rounded-r-[18px] bt-drawer-left-in'
      : side === 'bottom'
        ? 'w-full max-w-2xl max-h-[88dvh] rounded-t-[20px] bt-sheet-in pb-[env(safe-area-inset-bottom,0px)]'
        : 'w-[min(440px,94vw)] h-full rounded-l-[18px] bt-drawer-right-in';

  return createPortal(
    <div
      className={`fixed inset-0 z-[70] flex ${posClass} bg-obsidian/55 backdrop-blur-[2px] bt-backdrop-in`}
      role="dialog"
      aria-modal="true"
      data-testid={testId}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        className={`${panelClass} bg-ivory-surface border border-gold-border/75 shadow-[var(--shadow-elevated)] flex flex-col overflow-hidden`}
      >
        {side === 'bottom' && (
          <div className="pt-2.5 pb-1 flex justify-center shrink-0" aria-hidden="true">
            <span className="w-10 h-1 rounded-full bg-gold-border/80" />
          </div>
        )}
        <div className="px-5 py-3.5 border-b border-line flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            {title && (
              <h2 className="font-serif text-lg font-bold text-ink leading-snug">{title}</h2>
            )}
            {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="w-10 h-10 shrink-0 rounded-[10px] border border-line hover:border-gold-border bg-ivory text-ink inline-flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Reusable Luxury Popup Card for non-blocking floating menus (social widget, quick helpers).
 */
export function LuxuryPopupCard({
  open,
  title,
  onClose,
  closeLabel = 'Close',
  className = '',
  children,
  testId,
}: BaseOverlayProps & { className?: string }) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      data-testid={testId}
      className={`bg-ivory-surface/98 backdrop-blur-md border border-gold-border/80 rounded-[16px] shadow-[var(--shadow-elevated)] bt-panel-in overflow-hidden ${className}`}
    >
      {title && (
        <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-forest tracking-wide">{title}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="w-7 h-7 rounded-[8px] text-ink-muted hover:text-ink hover:bg-ivory inline-flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
      {children}
    </div>
  );
}
