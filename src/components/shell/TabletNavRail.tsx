'use client';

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
 * Phase 14B — Dedicated left-side vertical navigation rail for tablets (768px–1279px).
 * - Shown exclusively on `md`..`lg` (`hidden md:flex xl:hidden`).
 * - Mobile `<768px` uses `MobileBottomNav`; Desktop `>=1280px` uses `SiteHeader` inline nav.
 * - Zero simultaneous duplicate navbars.
 * - Maintains the five core customer destinations: Home, Readymade, Tailoring, Bag, Profile.
 */
export function TabletNavRail({
  currentPath,
  session,
  cartCount,
  cartLoading,
  cartError,
  locale,
  mode,
}: {
  currentPath: string;
  session: SessionUser;
  cartCount: number;
  cartLoading: boolean;
  cartError: string | null;
  locale: AppLocale;
  mode: BottomNavMode;
}) {
  if (mode === 'hidden') {
    return null;
  }

  const activeTab = resolveMobileNavActiveTab(currentPath);
  const items = buildMobileNavItems(session.role, cartCount, cartLoading, cartError);
  const badgeText = formatMobileBagBadge(cartCount, cartLoading, cartError, locale);

  return (
    <aside
      aria-label={t(locale, 'ট্যাবলেট দ্রুত নেভিগেশন', 'Tablet primary navigation')}
      data-testid="bt-tablet-nav-rail"
      className="hidden md:flex xl:hidden flex-col items-center shrink-0 w-[82px] bg-ivory-surface/98 border-r border-gold-border/60 sticky top-[61px] h-[calc(100dvh-61px)] pt-4 pb-6 gap-1.5 z-30 no-print"
      style={{ paddingLeft: 'env(safe-area-inset-left, 0px)' }}
    >
      <nav className="flex flex-col items-center w-full gap-1.5 px-1.5">
        {items.map((item) => {
          const Icon = NAV_ICONS[item.id];
          const active = activeTab === item.id;
          const label =
            item.id === 'account'
              ? t(locale, 'প্রোফাইল', 'Profile')
              : item.id === 'tailoring'
                ? t(locale, 'টেইলারিং', 'Tailoring')
                : locale === 'en'
                  ? item.labelEn
                  : item.compactLabelBn;
          const ariaLabel = locale === 'en' ? item.ariaLabelEn : item.ariaLabelBn;

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-label={ariaLabel}
              aria-current={active ? 'page' : undefined}
              className={`relative w-full min-h-[60px] px-1 py-2 rounded-[12px] flex flex-col items-center justify-center gap-1 text-[11px] leading-tight text-center transition-colors duration-150 ${
                active
                  ? 'bg-forest-soft text-forest font-semibold'
                  : 'text-ink-muted hover:bg-ivory hover:text-ink'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="w-6 h-[2.5px] rounded-full bg-gold absolute top-0 left-1/2 -translate-x-1/2"
                />
              )}
              <span className="relative inline-flex items-center justify-center shrink-0">
                <Icon
                  className="w-[22px] h-[22px] shrink-0"
                  strokeWidth={active ? 2.2 : 1.75}
                  aria-hidden="true"
                />
                {item.id === 'bag' && badgeText && (
                  <span
                    aria-hidden="true"
                    className={`absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full text-ivory text-[10px] font-bold inline-flex items-center justify-center tabular-nums leading-none ${
                      cartError ? 'bg-danger' : 'bg-forest'
                    }`}
                  >
                    {badgeText}
                  </span>
                )}
              </span>
              <span className="w-full truncate">{label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
