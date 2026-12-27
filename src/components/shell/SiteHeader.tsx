import { RefObject } from 'react';
import { Globe, Menu, ShoppingBag, User } from 'lucide-react';
import { SessionUser, SiteInfo } from '../../domain/types';
import { AppLocale, t } from '../../services/i18n';
import { BrandLogo } from './BrandLogo';
import { formatCartBadgeText, isRouteActive, PRIMARY_NAV_ITEMS } from './shellHelpers';

const NAV_LABELS_EN: Record<string, string> = {
  '/': 'Home',
  '/products': 'Garments',
  '/fabrics': 'Fabrics',
  '/custom-order': 'Custom Order',
  '/pricing': 'Pricing',
  '/contact': 'Contact',
};

/**
 * উপাদান ০২ • নেভিগেশন
 * বাঁয়ে হোম লিংক (লোগো ১৩০ পিক্সেল), মাঝে মেনু, ডানে ভাষা টগল, ‘প্রবেশ করুন’ ও ‘ব্যাগ’।
 * নির্বাচিত পথে সবুজ দাগ (border-forest)।
 */
export function SiteHeader({
  currentPath,
  site,
  session,
  cartCount,
  cartLoading,
  cartError,
  drawerOpen,
  menuBtnRef,
  locale = 'bn',
  onToggleLocale,
  onOpenDrawer,
  onNavigate,
  onAccountClick,
}: {
  currentPath: string;
  site: SiteInfo | null;
  session: SessionUser;
  cartCount: number;
  cartLoading: boolean;
  cartError: string | null;
  drawerOpen: boolean;
  menuBtnRef: RefObject<HTMLButtonElement | null>;
  locale?: AppLocale;
  onToggleLocale?: () => void;
  onOpenDrawer: () => void;
  onNavigate: (to: string) => void;
  onAccountClick: () => void;
}) {
  const brandName =
    locale === 'en'
      ? 'Bashundhara Fabrics & Tailors'
      : site?.brandName ?? 'বসুন্ধরা টেইলার্স';
  const badgeText =
    locale === 'en'
      ? cartError
        ? 'Bag (!)'
        : cartLoading
          ? 'Bag (…)'
          : `Bag (${Math.max(0, Math.floor(cartCount))})`
      : formatCartBadgeText(cartCount, cartLoading, cartError);
  const accountLabel =
    session.role === 'guest'
      ? t(locale, 'প্রবেশ করুন', 'Sign In')
      : session.role === 'customer'
        ? t(locale, 'আমার অর্ডার', 'My Orders')
        : session.role === 'owner' || session.role === 'manager'
          ? t(locale, session.roleLabelBn, 'Admin')
          : t(locale, session.roleLabelBn, 'Dashboard');

  return (
    <header className="sticky top-0 z-30 bg-ivory-surface border-b border-line no-print overflow-x-clip">
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 md:px-6 min-h-[72px] py-2 flex items-center justify-between gap-2 sm:gap-4">
        {/* বাঁয়ে: মোবাইল মেনু বোতাম + ১৩০ পিক্সেল মূল লোগো */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            ref={menuBtnRef}
            type="button"
            onClick={onOpenDrawer}
            aria-label={t(locale, 'মেনু খুলুন', 'Open menu')}
            aria-expanded={drawerOpen}
            aria-controls="bt-mobile-drawer"
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-ink border border-line rounded-[10px] hover:bg-forest-soft cursor-pointer transition-colors"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            aria-label={`${brandName} — ${t(locale, 'হোমপেইজ', 'Homepage')}`}
            className="inline-flex items-center min-h-[44px] py-1 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <BrandLogo width={130} brandName={brandName} />
          </button>
        </div>

        {/* মাঝে: প্রধান ৬টি নেভিগেশন লিংক (ডেস্কটপে এক লাইনে) */}
        <nav aria-label={t(locale, 'প্রধান মেনু', 'Main navigation')} className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-medium">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const active = isRouteActive(currentPath, item.path);
            const label = locale === 'en' ? NAV_LABELS_EN[item.path] ?? item.label : item.label;
            return (
              <button
                key={item.path}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(item.path)}
                className={`min-h-[44px] px-1 py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-2 ${
                  active
                    ? 'text-forest border-forest font-semibold'
                    : 'text-ink-muted border-transparent hover:text-ink hover:border-line-strong'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* ডানে: ভাষা টগল, প্রবেশ করুন ও ব্যাগ */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {onToggleLocale && (
            <button
              type="button"
              onClick={onToggleLocale}
              aria-label={t(locale, 'ইংরেজি ভাষায় দেখুন', 'Switch to Bengali')}
              className="inline-flex items-center justify-center gap-1.5 border border-line hover:border-forest text-ink text-xs font-semibold px-2.5 sm:px-3 min-h-[44px] min-w-[44px] rounded-[10px] hover:bg-forest-soft/60 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
              <span>{locale === 'bn' ? 'EN' : 'বাংলা'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onAccountClick}
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink min-h-[44px] px-2.5 rounded-[10px] hover:bg-forest-soft/60 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <User className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{accountLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/cart')}
            aria-label={cartError ? t(locale, 'ব্যাগের সংখ্যা লোড হয়নি, ব্যাগ খুলুন', 'Open bag') : badgeText}
            className="bt-btn-lift inline-flex items-center gap-2 bg-forest hover:bg-forest-hover text-white text-sm font-medium px-3.5 sm:px-4 min-h-[44px] rounded-[10px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{badgeText}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
