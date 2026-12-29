/**
 * Centralized Phase 10A Mobile Bottom Navigation visibility & routing policy.
 * Pure, framework-agnostic functions so unit tests and layout components share one source of truth.
 */

import { toBnDigits } from '../../domain/format';
import { UserRole } from '../../domain/types';
import type { AppLocale } from '../../services/i18n';

export type MobileNavTabId = 'home' | 'readymade' | 'tailoring' | 'bag' | 'account';
export type BottomNavMode = 'standard' | 'custom_steps' | 'hidden';

const HIDDEN_PREFIXES = [
  '/login',
  '/checkout',
  '/commerce-checkout',
  '/admin',
  '/employee',
  '/desk',
  '/offline',
] as const;

export function getBottomNavMode(pathname: string): BottomNavMode {
  const path = (pathname || '/').split('?')[0].split('#')[0] || '/';
  if (
    HIDDEN_PREFIXES.some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`),
    )
  ) {
    return 'hidden';
  }
  if (path === '/custom-tailoring' || path.startsWith('/custom-tailoring/')) {
    return 'custom_steps';
  }
  return 'standard';
}

export function resolveMobileNavActiveTab(pathname: string): MobileNavTabId | null {
  const path = (pathname || '/').split('?')[0].split('#')[0] || '/';
  if (path === '/') return 'home';
  if (path === '/readymade' || path.startsWith('/readymade/')) return 'readymade';
  if (
    path === '/custom-tailoring' ||
    path.startsWith('/custom-tailoring/') ||
    path === '/custom-order' ||
    path.startsWith('/custom-order/')
  ) {
    return 'tailoring';
  }
  if (path === '/cart' || path.startsWith('/cart/')) return 'bag';
  if (
    path === '/account' ||
    path.startsWith('/account/') ||
    path === '/login' ||
    path.startsWith('/login/')
  ) {
    return 'account';
  }
  return null;
}

export function resolveAccountHref(role: UserRole): string {
  if (role === 'guest') return '/login';
  if (role === 'customer') return '/account';
  if (role === 'owner' || role === 'manager') return '/admin';
  return '/employee';
}

export function formatMobileBagBadge(
  count: number,
  loading: boolean,
  error: string | null,
  locale: AppLocale,
): string | null {
  if (error) return '!';
  if (loading) return null;
  const safe = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  if (safe === 0) return null;
  if (safe > 99) return locale === 'en' ? '99+' : '৯৯+';
  return locale === 'en' ? String(safe) : toBnDigits(safe);
}

export interface MobileNavItemDef {
  id: MobileNavTabId;
  href: string;
  labelBn: string;
  compactLabelBn: string;
  labelEn: string;
  ariaLabelBn: string;
  ariaLabelEn: string;
}

export function buildMobileNavItems(
  role: UserRole,
  bagCount: number,
  bagLoading: boolean,
  bagError: string | null,
): MobileNavItemDef[] {
  const safeCount = Number.isFinite(bagCount) && bagCount > 0 ? Math.floor(bagCount) : 0;
  const bagAriaBn = bagError
    ? 'ব্যাগ — সংখ্যা লোড হয়নি'
    : bagLoading
      ? 'ব্যাগ — লোড হচ্ছে'
      : `ব্যাগ (${toBnDigits(safeCount)} টি পণ্য)`;
  const bagAriaEn = bagError
    ? 'Bag — failed to load count'
    : bagLoading
      ? 'Bag — loading'
      : `Bag (${safeCount} items)`;

  return [
    {
      id: 'home',
      href: '/',
      labelBn: 'হোম',
      compactLabelBn: 'হোম',
      labelEn: 'Home',
      ariaLabelBn: 'হোমপেইজ',
      ariaLabelEn: 'Home',
    },
    {
      id: 'readymade',
      href: '/readymade',
      labelBn: 'রেডিমেড',
      compactLabelBn: 'রেডিমেড',
      labelEn: 'Readymade',
      ariaLabelBn: 'রেডিমেড পোশাক',
      ariaLabelEn: 'Readymade Dress',
    },
    {
      id: 'tailoring',
      href: '/custom-tailoring',
      labelBn: 'পোশাক বানান',
      compactLabelBn: 'কাস্টম',
      labelEn: 'Tailoring',
      ariaLabelBn: 'পোশাক বানান (কাস্টম টেইলারিং)',
      ariaLabelEn: 'Custom Tailoring',
    },
    {
      id: 'bag',
      href: '/cart',
      labelBn: 'ব্যাগ',
      compactLabelBn: 'ব্যাগ',
      labelEn: 'Bag',
      ariaLabelBn: bagAriaBn,
      ariaLabelEn: bagAriaEn,
    },
    {
      id: 'account',
      href: resolveAccountHref(role),
      labelBn: 'অ্যাকাউন্ট',
      compactLabelBn: 'অ্যাকাউন্ট',
      labelEn: 'Account',
      ariaLabelBn: role === 'guest' ? 'অ্যাকাউন্ট ও লগইন' : 'আমার অ্যাকাউন্ট',
      ariaLabelEn: role === 'guest' ? 'Account and Sign In' : 'My Account',
    },
  ];
}
