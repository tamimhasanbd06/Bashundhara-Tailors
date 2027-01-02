'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Home,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Scissors,
  Shirt,
  ShoppingBag,
  User,
  Wrench,
} from 'lucide-react';
import { SessionUser } from '../../domain/types';
import { AppLocale, t } from '../../services/i18n';
import { readStorageJson, STORAGE_KEYS, writeStorageJson } from '../../services/localStorageStore';
import { isStaffRole } from '../../services/roleData';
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
 * Phase 14B + 15 — Dedicated expandable left sidebar for tablets (768px–1279px).
 * - Shown exclusively on `md`..`lg` (`hidden md:flex xl:hidden`).
 * - Smooth toggle between compact rail (`82px`) and expanded sidebar (`228px`), persisted via `localStorageStore`.
 * - Mobile `<768px` uses `MobileBottomNav`; Desktop `>=1280px` uses `SiteHeader` inline nav.
 * - Zero simultaneous duplicate navbars.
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
  const [pinnedExpanded, setPinnedExpanded] = useState(false);
  const [hoverExpanded, setHoverExpanded] = useState(false);

  useEffect(() => {
    const saved = readStorageJson<boolean>(STORAGE_KEYS.tabletRailExpanded, false);
    if (saved) setPinnedExpanded(true);
  }, []);

  if (mode === 'hidden') {
    return null;
  }

  const expanded = pinnedExpanded || hoverExpanded;

  const toggleExpanded = () => {
    setPinnedExpanded((prev) => {
      const next = !prev;
      writeStorageJson(STORAGE_KEYS.tabletRailExpanded, next);
      if (!next) setHoverExpanded(false);
      return next;
    });
  };

  const activeTab = resolveMobileNavActiveTab(currentPath);
  const items = buildMobileNavItems(session.role, cartCount, cartLoading, cartError);
  const badgeText = formatMobileBagBadge(cartCount, cartLoading, cartError, locale);

  const staffLinks = isStaffRole(session.role)
    ? [
        {
          href: '/admin',
          label: t(locale, 'অ্যাডমিন প্যানেল', 'Admin Panel'),
          Icon: LayoutDashboard,
        },
        {
          href: '/desk',
          label: t(locale, 'ওয়ার্কশপ ডেস্ক', 'Workshop Desk'),
          Icon: Wrench,
        },
      ]
    : [];

  return (
    <aside
      aria-label={t(locale, 'ট্যাবলেট দ্রুত নেভিগেশন', 'Tablet primary navigation')}
      data-testid="bt-tablet-nav-rail"
      data-expanded={expanded ? 'true' : 'false'}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHoverExpanded(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setHoverExpanded(false);
      }}
      className={`hidden md:flex xl:hidden flex-col shrink-0 bg-ivory-surface/98 border-r border-gold-border/60 sticky top-[61px] h-[calc(100dvh-61px)] pt-3 pb-6 gap-1.5 z-30 no-print transition-[width] duration-200 ${
        expanded ? 'w-[228px] px-2.5' : 'w-[82px] items-center px-1.5'
      }`}
      style={{ paddingLeft: 'max(0.375rem, env(safe-area-inset-left, 0px))' }}
    >
      <div className={`w-full flex ${expanded ? 'justify-between items-center px-1.5' : 'justify-center'} pb-2 border-b border-line/70 mb-1`}>
        {expanded && (
          <span className="text-[11px] font-semibold text-forest truncate">
            {t(locale, 'দ্রুত মেনু', 'Navigation')}
          </span>
        )}
        <button
          type="button"
          onClick={toggleExpanded}
          aria-expanded={expanded}
          aria-label={expanded ? t(locale, 'সাইডবার সংকুচিত করুন', 'Collapse sidebar') : t(locale, 'সাইডবার বড় করুন', 'Expand sidebar')}
          data-testid="bt-tablet-rail-toggle"
          className="w-10 h-10 rounded-[10px] border border-line hover:border-gold-border bg-ivory text-ink-muted hover:text-forest inline-flex items-center justify-center cursor-pointer transition-colors shrink-0"
        >
          {expanded ? (
            <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
          ) : (
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav className="flex flex-col w-full gap-1.5">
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
              className={`relative w-full rounded-[12px] flex transition-colors duration-150 ${
                expanded
                  ? 'min-h-[46px] px-3 py-2 flex-row items-center gap-3 text-sm text-left'
                  : 'min-h-[60px] px-1 py-2 flex-col items-center justify-center gap-1 text-[11px] leading-tight text-center'
              } ${
                active
                  ? 'bg-forest-soft text-forest font-semibold'
                  : 'text-ink-muted hover:bg-ivory hover:text-ink'
              }`}
            >
              {active && !expanded && (
                <span
                  aria-hidden="true"
                  className="w-6 h-[2.5px] rounded-full bg-gold absolute top-0 left-1/2 -translate-x-1/2"
                />
              )}
              <span className="relative inline-flex items-center justify-center shrink-0">
                <Icon
                  className={expanded ? 'w-[19px] h-[19px] shrink-0' : 'w-[22px] h-[22px] shrink-0'}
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
              <span className={expanded ? 'truncate flex-1' : 'w-full truncate'}>{label}</span>
            </Link>
          );
        })}
      </nav>

      {expanded && staffLinks.length > 0 && (
        <div className="mt-3 pt-3 border-t border-line/70 space-y-1">
          <p className="px-3 text-[11px] font-semibold text-ink-subtle">
            {t(locale, 'ওয়ার্কস্পেস', 'Workspace')}
          </p>
          {staffLinks.map(({ href, label, Icon }) => {
            const active = currentPath === href || currentPath.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[42px] px-3 rounded-[10px] flex items-center gap-2.5 text-xs font-medium transition-colors ${
                  active ? 'bg-forest text-ivory' : 'text-ink-muted hover:bg-ivory hover:text-ink'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </aside>
  );
}

