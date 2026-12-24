import { RefObject } from 'react';
import { Menu, ShoppingBag, User } from 'lucide-react';
import { SessionUser, SiteInfo } from '../../domain/types';
import { BrandLogo } from './BrandLogo';
import { formatCartBadgeText, isRouteActive, PRIMARY_NAV_ITEMS } from './shellHelpers';

/**
 * উপাদান ০২ • নেভিগেশন
 * বাঁয়ে হোম লিংক (লোগো ১৩০ পিক্সেল), মাঝে মেনু, ডানে ‘প্রবেশ করুন’ ও ‘ব্যাগ’।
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
  onOpenDrawer: () => void;
  onNavigate: (to: string) => void;
  onAccountClick: () => void;
}) {
  const brandName = site?.brandName ?? 'বসুন্ধরা টেইলার্স';
  const badgeText = formatCartBadgeText(cartCount, cartLoading, cartError);
  const accountLabel =
    session.role === 'guest'
      ? 'প্রবেশ করুন'
      : session.role === 'customer'
        ? 'আমার অর্ডার'
        : session.roleLabelBn;

  return (
    <header className="sticky top-0 z-30 bg-ivory-surface border-b border-line no-print">
      <div className="max-w-[1200px] mx-auto px-4 md:px-6 min-h-[72px] py-2 flex items-center justify-between gap-4">
        {/* বাঁয়ে: মোবাইল মেনু বোতাম + ১৩০ পিক্সেল মূল লোগো */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            ref={menuBtnRef}
            type="button"
            onClick={onOpenDrawer}
            aria-label="মেনু খুলুন"
            aria-expanded={drawerOpen}
            aria-controls="bt-mobile-drawer"
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-ink border border-line rounded-[10px] hover:bg-forest-soft cursor-pointer transition-colors"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            aria-label={`${brandName} — হোমপেইজ`}
            className="inline-flex items-center min-h-[44px] py-1 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <BrandLogo width={130} brandName={brandName} />
          </button>
        </div>

        {/* মাঝে: প্রধান ৬টি নেভিগেশন লিংক (ডেস্কটপে এক লাইনে) */}
        <nav aria-label="প্রধান মেনু" className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-medium">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const active = isRouteActive(currentPath, item.path);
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
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* ডানে: প্রবেশ করুন ও ব্যাগ */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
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
            aria-label={cartError ? 'ব্যাগের সংখ্যা লোড হয়নি, ব্যাগ খুলুন' : badgeText}
            className="inline-flex items-center gap-2 bg-forest hover:bg-forest-hover text-white text-sm font-medium px-4 min-h-[44px] rounded-[10px] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{badgeText}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
