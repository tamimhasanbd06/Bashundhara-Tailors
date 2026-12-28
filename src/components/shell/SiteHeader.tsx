import { RefObject, useEffect, useRef, useState } from 'react';
import { ChevronDown, Globe, Menu, ShoppingBag, User } from 'lucide-react';
import { toBnDigits } from '../../domain/format';
import { SessionUser, SiteInfo } from '../../domain/types';
import { AppLocale, getDictText, t } from '../../services/i18n';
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
 * ১৪০০px বক্স-উইডথ (px-4 sm:px-6 lg:px-10), মোবাইল-বান্ধব লোগো স্কেলিং এবং
 * ডেস্কটপ-মোবাইল রাউট প্যারিটির জন্য overflow-safe "আরও / More" ড্রপডাউনসহ।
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
  const [moreOpen, setMoreOpen] = useState(false);
  const moreWrapRef = useRef<HTMLDivElement | null>(null);
  const moreBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (moreWrapRef.current && !moreWrapRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMoreOpen(false);
        moreBtnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen]);

  const brandName =
    locale === 'en'
      ? 'Bashundhara Fabrics & Tailors'
      : site?.brandName ?? 'বসুন্ধরা টেইলার্স';
  const safeCount = Number.isFinite(cartCount) && cartCount > 0 ? Math.floor(cartCount) : 0;
  const badgeText =
    locale === 'en'
      ? cartError
        ? 'Bag (!)'
        : cartLoading
          ? 'Bag (…)'
          : `Bag (${safeCount})`
      : formatCartBadgeText(cartCount, cartLoading, cartError);
  const compactCount =
    cartError ? '!' : cartLoading ? '…' : locale === 'en' ? String(safeCount) : toBnDigits(safeCount);

  const accountLabel =
    session.role === 'guest'
      ? t(locale, 'প্রবেশ করুন', 'Sign In')
      : session.role === 'customer'
        ? t(locale, 'আমার অর্ডার', 'My Orders')
        : session.role === 'owner' || session.role === 'manager'
          ? t(locale, session.roleLabelBn, 'Admin')
          : t(locale, session.roleLabelBn, 'Dashboard');

  const primaryDesktopLinks = [
    { path: '/', label: t(locale, 'হোম', 'Home'), xlOnly: false },
    { path: '/readymade', label: t(locale, 'রেডিমেড', 'Readymade'), xlOnly: false },
    { path: '/custom-tailoring', label: t(locale, 'কাস্টম টেইলারিং', 'Custom Tailoring'), xlOnly: false },
    { path: '/fabrics', label: t(locale, 'কাপড়', 'Fabrics'), xlOnly: false },
    { path: '/pricing', label: t(locale, 'মজুরি', 'Pricing'), xlOnly: false },
    { path: '/products', label: t(locale, 'পোশাক', 'Garments'), xlOnly: true },
    { path: '/contact', label: t(locale, 'যোগাযোগ', 'Contact'), xlOnly: true },
  ];

  // Keep reference to PRIMARY_NAV_ITEMS for full route parity in More dropdown on compact desktop
  const secondaryLinks = [
    { path: '/products', label: t(locale, 'পোশাক ক্যাটালগ', 'Garments Catalog') },
    { path: '/custom-order', label: t(locale, 'নিজের মাপে বানান (ক্লাসিক)', 'Classic Custom Order') },
    { path: '/contact', label: t(locale, 'যোগাযোগ', 'Contact') },
    { path: '/measurement-guide', label: getDictText('nav', 'measurementGuide', locale) },
    { path: '/track-order', label: getDictText('nav', 'trackOrder', locale) },
    { path: '/faq', label: getDictText('nav', 'faq', locale) },
    { path: '/about', label: getDictText('nav', 'about', locale) },
  ];
  void PRIMARY_NAV_ITEMS;
  void NAV_LABELS_EN;

  const portalLinks =
    session.role === 'guest'
      ? [
          { path: '/login', label: t(locale, 'লগইন (সব ভূমিকা)', 'Sign In (All Roles)') },
          { path: '/login/admin', label: t(locale, 'অ্যাডমিন লগইন', 'Admin Login') },
          { path: '/login/employee', label: t(locale, 'এমপ্লয়ী লগইন', 'Employee Login') },
          { path: '/login/customer', label: t(locale, 'কাস্টমার লগইন', 'Customer Login') },
        ]
      : session.role === 'customer'
        ? [{ path: '/account', label: getDictText('nav', 'myOrders', locale) }]
        : [
            { path: '/admin', label: t(locale, 'অ্যাডমিন ড্যাশবোর্ড', 'Admin Dashboard') },
            { path: '/employee', label: t(locale, 'এমপ্লয়ী ড্যাশবোর্ড', 'Employee Dashboard') },
            { path: '/desk', label: t(locale, 'ওয়ার্কশপ ডেস্ক', 'Workshop Desk') },
          ];

  const moreActive = [...secondaryLinks, ...portalLinks].some((l) => isRouteActive(currentPath, l.path));

  return (
    <header className="sticky top-0 z-40 bg-ivory-surface/96 backdrop-blur-md border-b border-gold-border/55 shadow-[0_1px_12px_-6px_rgba(11,34,26,0.14)] no-print">
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 min-h-[60px] lg:min-h-[var(--header-height)] py-1.5 flex items-center justify-between gap-2 sm:gap-3 lg:gap-4">
        {/* বাঁয়ে: মোবাইল মেনু বোতাম + রেসপন্সিভ লোগো */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
          <button
            ref={menuBtnRef}
            type="button"
            onClick={onOpenDrawer}
            aria-label={t(locale, 'মেনু খুলুন', 'Open menu')}
            aria-expanded={drawerOpen}
            aria-controls="bt-mobile-drawer"
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-ink border border-line rounded-[10px] hover:bg-forest-soft cursor-pointer transition-colors shrink-0"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            aria-label={`${brandName} — ${t(locale, 'হোমপেইজ', 'Homepage')}`}
            className="inline-flex items-center min-h-[44px] py-0.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <BrandLogo
              width={118}
              brandName={brandName}
              fluid
              className="w-[86px] sm:w-[104px] md:w-[112px] lg:w-[118px]"
            />
          </button>
        </div>

        {/* মাঝে: প্রধান নেভিগেশন লিংক (Readymade ও Custom Tailoring প্রোমোটেড) + overflow-safe "আরও / More" ড্রপডাউন */}
        <nav
          aria-label={t(locale, 'প্রধান মেনু', 'Main navigation')}
          className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-[13px] xl:text-sm font-medium min-w-0"
        >
          {primaryDesktopLinks.map((item) => {
            const active = isRouteActive(currentPath, item.path);
            return (
              <button
                key={item.path}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(item.path)}
                className={`bt-nav-link min-h-[44px] px-1 py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  item.xlOnly ? 'hidden xl:inline-flex xl:items-center' : 'inline-flex items-center'
                } ${
                  active
                    ? 'text-forest font-semibold'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <div ref={moreWrapRef} className="relative shrink-0">
            <button
              ref={moreBtnRef}
              type="button"
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              aria-controls="bt-desktop-more-menu"
              onClick={() => setMoreOpen((prev) => !prev)}
              className={`bt-nav-link min-h-[44px] px-2 py-2 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                moreOpen || moreActive
                  ? 'text-forest font-semibold'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <span>{t(locale, 'আরও', 'More')}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${moreOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {moreOpen && (
              <div
                id="bt-desktop-more-menu"
                role="menu"
                aria-label={t(locale, 'অতিরিক্ত লিংক ও পোর্টাল', 'More links and portals')}
                className="bt-panel-in absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-var(--header-height)-16px)] overflow-y-auto overscroll-contain bg-ivory-surface/98 backdrop-blur-md border border-gold-border/70 rounded-[14px] shadow-[var(--shadow-elevated)] p-2 z-50"
              >
                <div className="space-y-0.5">
                  {secondaryLinks.map((link) => {
                    const active = isRouteActive(currentPath, link.path);
                    return (
                      <button
                        key={link.path}
                        type="button"
                        role="menuitem"
                        aria-current={active ? 'page' : undefined}
                        onClick={() => {
                          setMoreOpen(false);
                          onNavigate(link.path);
                        }}
                        className={`w-full text-left px-3 min-h-[44px] rounded-[8px] text-sm cursor-pointer transition-colors ${
                          active
                            ? 'bg-forest-soft text-forest font-semibold'
                            : 'text-ink hover:bg-ivory'
                        }`}
                      >
                        {link.label}
                      </button>
                    );
                  })}
                </div>

                <div className="my-2 border-t border-line pt-2 space-y-0.5">
                  <p className="px-3 pb-1 text-[11px] font-semibold text-ink-muted">
                    {t(locale, 'অ্যাকাউন্ট ও ড্যাশবোর্ড', 'Portals & Dashboards')}
                  </p>
                  {portalLinks.map((link) => {
                    const active = isRouteActive(currentPath, link.path);
                    return (
                      <button
                        key={link.path}
                        type="button"
                        role="menuitem"
                        aria-current={active ? 'page' : undefined}
                        onClick={() => {
                          setMoreOpen(false);
                          onNavigate(link.path);
                        }}
                        className={`w-full text-left px-3 min-h-[44px] rounded-[8px] text-sm cursor-pointer transition-colors ${
                          active
                            ? 'bg-forest-soft text-forest font-semibold'
                            : 'text-ink hover:bg-ivory'
                        }`}
                      >
                        {link.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* ডানে: ভাষা টগল, প্রবেশ করুন ও ব্যাগ */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {onToggleLocale && (
            <button
              type="button"
              onClick={onToggleLocale}
              aria-label={t(locale, 'ইংরেজি ভাষায় দেখুন', 'Switch to Bengali')}
              className="inline-flex items-center justify-center gap-1 border border-line hover:border-forest text-ink text-xs font-semibold px-2 sm:px-3 min-h-[44px] min-w-[44px] rounded-[10px] hover:bg-forest-soft/60 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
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
            className="bt-btn-lift inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-forest hover:bg-forest-hover text-white text-sm font-medium px-2.5 sm:px-4 min-h-[44px] min-w-[44px] rounded-[10px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums hidden sm:inline">{badgeText}</span>
            <span className="tabular-nums sm:hidden text-xs font-semibold">{compactCount}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
