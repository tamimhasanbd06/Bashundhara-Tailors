'use client';

import { useEffect, useRef, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { getSocialChannels, SocialChannelId } from '../../config/socialLinks';
import { t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { LuxuryPopupCard } from '../ui/LuxuryOverlay';

function SocialIcon({ id }: { id: SocialChannelId }) {
  if (id === 'whatsapp') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
        <path d="M12.04 2a10 10 0 0 0-8.65 15l-1.35 4.94 5.06-1.33A10 10 0 1 0 12.04 2zm5.82 14.12c-.24.68-1.4 1.3-1.94 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.8-4.18-4.95-4.37-.14-.2-1.18-1.57-1.18-3s.75-2.12 1.01-2.4c.27-.29.58-.36.77-.36h.56c.18 0 .42-.07.66.5.24.58.82 2 .9 2.15.07.14.12.31.02.5-.1.2-.14.31-.29.48-.14.17-.3.38-.43.5-.14.14-.29.3-.12.58.17.3.75 1.24 1.61 2 1.1.98 2.04 1.29 2.33 1.43.29.15.46.12.63-.07.17-.2.72-.84.91-1.13.2-.29.39-.24.65-.14.27.1 1.7.8 1.99.94.29.15.48.22.55.34.08.12.08.7-.16 1.38z" />
      </svg>
    );
  }
  if (id === 'facebook') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
        <path d="M13.5 22v-8.2h2.76l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.12A22.8 22.8 0 0 0 14.32 4c-2.44 0-4.12 1.49-4.12 4.23v2.37H7.44v3.2h2.76V22h3.3z" />
      </svg>
    );
  }
  if (id === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
      <path d="M6.94 8.5H3.56V19.5h3.38V8.5zM5.25 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM20.44 13.02c0-3.23-1.72-4.74-4.02-4.74-1.85 0-2.68 1.02-3.14 1.73V8.5H9.9c.05 1 0 11 0 11h3.38v-6.14c0-.33.02-.66.12-.9.26-.66.86-1.34 1.87-1.34 1.32 0 1.85 1 1.85 2.47V19.5h3.32v-6.48z" />
    </svg>
  );
}

/**
 * Phase 15 — Floating Social Connect Widget (WhatsApp, Facebook, Instagram, LinkedIn).
 * - Anchored cleanly above MobileBottomNav on mobile (`bottom-[76px] md:bottom-6`).
 * - Hidden on checkout / custom-step / login screens to avoid obstructing purchase controls.
 * - Uses validated HTTPS links; missing URLs gracefully display pending notice without blocking.
 */
export function FloatingSocialWidget({ currentPath, hideOnMobile = false }: { currentPath: string; hideOnMobile?: boolean }) {
  const { locale } = useApp();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const channels = getSocialChannels();

  const isHiddenRoute =
    currentPath.startsWith('/login') ||
    currentPath.startsWith('/checkout') ||
    currentPath.startsWith('/commerce-checkout') ||
    currentPath.startsWith('/offline');

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (isHiddenRoute) return null;

  return (
    <div
      ref={wrapRef}
      data-testid="bt-social-widget"
      className={`fixed right-3.5 sm:right-6 z-40 no-print flex flex-col items-end gap-2.5 ${
        hideOnMobile ? 'hidden md:flex md:bottom-6' : 'bottom-[78px] md:bottom-6'
      }`}
    >
      <LuxuryPopupCard
        open={open}
        onClose={() => setOpen(false)}
        title={t(locale, 'আমাদের সাথে যুক্ত হন', 'Connect with Us')}
        closeLabel={t(locale, 'বন্ধ করুন', 'Close')}
        testId="bt-social-popover"
        className="w-[264px] max-w-[calc(100vw-2rem)]"
      >
        <div className="p-2.5 space-y-2">
          {channels.slice(0, 1).map((primary) => {
            const label = locale === 'en' ? primary.labelEn : primary.labelBn;
            const sub = locale === 'en' ? primary.subEn : primary.subBn;
            if (primary.url) {
              return (
                <a
                  key={primary.id}
                  href={primary.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="bt-social-primary-whatsapp"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 p-3 rounded-[12px] bg-[#1d7a47] hover:bg-[#166037] text-white transition-colors min-h-[52px] shadow-sm"
                >
                  <span className="w-9 h-9 rounded-[10px] bg-white/15 inline-flex items-center justify-center shrink-0">
                    <SocialIcon id={primary.id} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold truncate">
                      {label} · {t(locale, 'প্রধান', 'Primary')}
                    </span>
                    <span className="block text-[11px] text-white/85 truncate">{sub}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              );
            }
            return (
              <button
                key={primary.id}
                type="button"
                disabled
                data-testid="bt-social-primary-whatsapp"
                aria-disabled="true"
                className="w-full flex items-center gap-3 p-3 rounded-[12px] bg-forest-soft/80 border border-dashed border-forest/35 text-left min-h-[52px] opacity-85 cursor-not-allowed"
              >
                <span
                  className="w-9 h-9 rounded-[10px] text-white inline-flex items-center justify-center shrink-0 opacity-80"
                  style={{ backgroundColor: primary.accentHex }}
                >
                  <SocialIcon id={primary.id} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-ink truncate">
                    {label} · {t(locale, 'প্রধান', 'Primary')}
                  </span>
                  <span className="block text-[11px] text-ink-muted truncate">{sub}</span>
                </span>
              </button>
            );
          })}

          <div className="pt-1 border-t border-line/70 space-y-1.5">
            {channels.slice(1).map((ch) => {
              const label = locale === 'en' ? ch.labelEn : ch.labelBn;
              const sub = locale === 'en' ? ch.subEn : ch.subBn;
              if (ch.url) {
                return (
                  <a
                    key={ch.id}
                    href={ch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 p-2.5 rounded-[11px] hover:bg-ivory border border-transparent hover:border-line transition-colors min-h-[46px]"
                  >
                    <span
                      className="w-8 h-8 rounded-[9px] text-white inline-flex items-center justify-center shrink-0"
                      style={{ backgroundColor: ch.accentHex }}
                    >
                      <SocialIcon id={ch.id} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs sm:text-sm font-semibold text-ink truncate">{label}</span>
                      <span className="block text-[11px] text-ink-muted truncate">{sub}</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-ink-subtle shrink-0" aria-hidden="true" />
                  </a>
                );
              }
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="w-full flex items-center gap-3 p-2.5 rounded-[11px] bg-ivory/60 border border-dashed border-line text-left min-h-[46px] opacity-75 cursor-not-allowed"
                >
                  <span
                    className="w-8 h-8 rounded-[9px] text-white/90 inline-flex items-center justify-center shrink-0 opacity-75"
                    style={{ backgroundColor: ch.accentHex }}
                  >
                    <SocialIcon id={ch.id} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs sm:text-sm font-semibold text-ink-muted truncate">{label}</span>
                    <span className="block text-[11px] text-ink-subtle truncate">{sub}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </LuxuryPopupCard>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={t(locale, 'সোশ্যাল যোগাযোগ মেনু খুলুন', 'Toggle social connect menu')}
        className="bt-social-fab w-12 h-12 rounded-full bg-forest hover:bg-forest-hover text-ivory inline-flex items-center justify-center cursor-pointer"
      >
        {open ? (
          <X className="w-5 h-5" aria-hidden="true" />
        ) : (
          <SocialIcon id="whatsapp" />
        )}
      </button>
    </div>
  );
}
