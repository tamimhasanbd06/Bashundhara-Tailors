'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Home, Scissors, Shirt, ShoppingBag, User } from 'lucide-react';
import { SessionUser } from '../../domain/types';
import { AppLocale, t } from '../../services/i18n';
import {
  BottomNavMode,
  buildMobileNavItems,
  formatMobileBagBadge,
  MobileNavTabId,
  resolveMobileNavActiveTab,
} from './bottomNavPolicy';

const NAV_ICONS: Record<MobileNavTabId, typeof Home> = {
  home: Home,
  readymade: Shirt,
  tailoring: Scissors,
  bag: ShoppingBag,
  account: User,
};

/**
 * Phase 10A — Production-grade semantic 5-column mobile bottom navigation bar.
 * - Uses CSS Grid repeat(5, minmax(0, 1fr)) defined in @layer components (.bt-bottom-nav)
 *   so columns remain equal-width regardless of Tailwind utility regeneration.
 * - Uses semantic <Link> elements for all destinations (aria-current="page").
 * - Automatically hides when virtual keyboard is open (VisualViewport) or fullscreen overlay is active.
 */
export function MobileBottomNav({
  currentPath,
  session,
  cartCount,
  cartLoading,
  cartError,
  locale,
  mode,
  drawerOpen,
}: {
  currentPath: string;
  session: SessionUser;
  cartCount: number;
  cartLoading: boolean;
  cartError: string | null;
  locale: AppLocale;
  mode: BottomNavMode;
  drawerOpen: boolean;
}) {
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [fullscreenActive, setFullscreenActive] = useState(false);
  const [isWideMobile, setIsWideMobile] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 400px)');
    const sync = () => setIsWideMobile(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Detect virtual keyboard opening via VisualViewport so the bar never covers focused inputs
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    let baselineHeight = Math.max(window.innerHeight, vv.height);

    const checkKeyboard = () => {
      const currentH = vv.height;
      if (currentH > baselineHeight) baselineHeight = currentH;
      const active = document.activeElement as HTMLElement | null;
      const isEditable =
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.isContentEditable);
      setKeyboardOpen(Boolean(isEditable && currentH < baselineHeight * 0.78));
    };

    const onResize = () => checkKeyboard();
    const onFocusChange = () => window.setTimeout(checkKeyboard, 120);
    const onOrientationChange = () => {
      baselineHeight = window.innerHeight;
      setKeyboardOpen(false);
    };

    vv.addEventListener('resize', onResize);
    window.addEventListener('focusin', onFocusChange);
    window.addEventListener('focusout', onFocusChange);
    window.addEventListener('orientationchange', onOrientationChange);
    return () => {
      vv.removeEventListener('resize', onResize);
      window.removeEventListener('focusin', onFocusChange);
      window.removeEventListener('focusout', onFocusChange);
      window.removeEventListener('orientationchange', onOrientationChange);
    };
  }, []);

  // Watch optional fullscreen gallery flag on <body> so bottom nav never overlaps lightboxes
  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const sync = () => setFullscreenActive(document.body.dataset.btFullscreen === 'true');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-bt-fullscreen'] });
    return () => observer.disconnect();
  }, []);

  if (mode === 'hidden' || keyboardOpen || fullscreenActive) {
    return null;
  }

  const activeTab = resolveMobileNavActiveTab(currentPath);
  const items = buildMobileNavItems(session.role, cartCount, cartLoading, cartError);
  const badgeText = formatMobileBagBadge(cartCount, cartLoading, cartError, locale);

  // On custom tailoring steps, <640px prioritizes Back/Next action bar; hide global bar below sm
  const visibilityClass = mode === 'custom_steps' ? 'hidden sm:grid md:hidden' : 'md:hidden';

  return (
    <nav
      aria-label={t(locale, 'মোবাইল দ্রুত নেভিগেশন', 'Mobile primary navigation')}
      aria-hidden={drawerOpen || undefined}
      data-testid="bt-mobile-bottom-nav"
      className={`bt-bottom-nav ${visibilityClass} no-print ${
        drawerOpen ? 'pointer-events-none opacity-60' : ''
      }`}
    >
      {items.map((item) => {
        const Icon = NAV_ICONS[item.id];
        const active = activeTab === item.id;
        const ariaLabel = locale === 'en' ? item.ariaLabelEn : item.ariaLabelBn;

        return (
          <Link
            key={item.id}
            href={item.href}
            aria-label={ariaLabel}
            aria-current={active ? 'page' : undefined}
            className={`bt-bottom-nav-item ${
              active ? 'text-forest font-semibold' : 'text-ink-muted hover:text-ink'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute top-0 inset-x-3 h-[2.5px] rounded-full transition-all duration-200 ${
                active ? 'bg-gold opacity-100 scale-x-100' : 'bg-transparent opacity-0 scale-x-50'
              }`}
            />
            <span className="relative inline-flex items-center justify-center shrink-0">
              <Icon
                className="w-[22px] h-[22px] shrink-0 transition-transform duration-150"
                strokeWidth={active ? 2.2 : 1.8}
                aria-hidden="true"
              />
              {item.id === 'bag' && badgeText && (
                <span
                  aria-hidden="true"
                  className={`absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full text-ivory text-[10px] font-bold inline-flex items-center justify-center tabular-nums leading-none shadow-xs ${
                    cartError ? 'bg-danger' : 'bg-forest'
                  }`}
                >
                  {badgeText}
                </span>
              )}
              {item.id === 'bag' && cartLoading && !cartError && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-gold animate-pulse"
                />
              )}
            </span>

            <span className="block w-full text-center truncate px-0.5">
              {locale === 'en'
                ? item.labelEn
                : item.compactLabelBn !== item.labelBn && !isWideMobile
                  ? item.compactLabelBn
                  : item.labelBn}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
