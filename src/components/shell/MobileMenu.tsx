import { RefObject, useEffect, useRef } from 'react';
import { Globe, Home, Scissors, Shirt, ShoppingBag, User, X } from 'lucide-react';
import { toBnDigits } from '../../domain/format';
import { SessionUser } from '../../domain/types';
import { AppLocale, getDictText, t } from '../../services/i18n';
import { BrandLogo } from './BrandLogo';
import { isRouteActive, PRIMARY_NAV_ITEMS } from './shellHelpers';

const MOBILE_NAV_EN: Record<string, string> = {
  '/': 'Home',
  '/products': 'Garments',
  '/fabrics': 'Fabrics',
  '/custom-order': 'Custom Order',
  '/pricing': 'Pricing',
  '/contact': 'Contact',
};

/**
 * উপাদান ০৩ • মোবাইল-মেনু
 * বাঁয়ের বোতামে ড্রয়ার (স্ক্রল লক + overscroll-contain + ফোকাস ট্র্যাপ + Esc দিয়ে ফোকাস ফেরত)।
 * ডেস্কটপ "আরও / More" ড্রপডাউনের সাথে ১০০% রাউট প্যারিটি।
 */
export function MobileMenu({
  open,
  brandName,
  currentPath,
  session,
  cartCount,
  cartLoading,
  cartError,
  menuBtnRef,
  locale = 'bn',
  hideBottomNav = false,
  onToggleLocale,
  onClose,
  onNavigate,
  onAccountClick,
}: {
  open: boolean;
  brandName: string;
  currentPath: string;
  session: SessionUser;
  cartCount: number;
  cartLoading: boolean;
  cartError: string | null;
  menuBtnRef: RefObject<HTMLButtonElement | null>;
  locale?: AppLocale;
  hideBottomNav?: boolean;
  onToggleLocale?: () => void;
  onClose: () => void;
  onNavigate: (to: string) => void;
  onAccountClick: () => void;
}) {
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        menuBtnRef.current?.focus();
        return;
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey && (active === first || !drawerRef.current.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !drawerRef.current.contains(active))) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, menuBtnRef]);

  const primaryLinks = PRIMARY_NAV_ITEMS.map((item) => ({
    path: item.path,
    label: locale === 'en' ? MOBILE_NAV_EN[item.path] ?? item.label : item.label,
  }));

  const featuredCommerceLinks = [
    {
      label: t(locale, 'রেডিমেড পোশাক', 'Readymade Dress'),
      sub: t(locale, '২৮টি ইউনিক ডিজাইন • M–XXXL', '28 unique designs · M–XXXL'),
      path: '/readymade',
    },
    {
      label: t(locale, 'কাস্টম টেইলারিং', 'Custom Tailoring'),
      sub: t(locale, '৭ ধাপে নিজ মাপে সেলাই', '7-step bespoke configurator'),
      path: '/custom-tailoring',
    },
  ];

  const secondaryLinks = [
    { label: getDictText('nav', 'measurementGuide', locale), path: '/measurement-guide' },
    { label: getDictText('nav', 'trackOrder', locale), path: '/track-order' },
    { label: getDictText('nav', 'faq', locale), path: '/faq' },
    { label: getDictText('nav', 'about', locale), path: '/about' },
  ];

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

  const handleCloseWithFocus = () => {
    onClose();
    menuBtnRef.current?.focus();
  };

  const bottomBagText =
    locale === 'en'
      ? cartError
        ? 'Bag (!)'
        : cartLoading
          ? 'Bag (…)'
          : `Bag (${cartCount})`
      : cartError
        ? 'ব্যাগ (!)'
        : cartLoading
          ? 'ব্যাগ (…)'
          : `ব্যাগ (${toBnDigits(cartCount)})`;

  return (
    <>
      {open && (
        <div
          id="bt-mobile-drawer"
          className="fixed inset-0 z-50 lg:hidden flex no-print"
          role="dialog"
          aria-modal="true"
          aria-label={t(locale, 'মোবাইল মেনু', 'Mobile menu')}
        >
          <div
            className="fixed inset-0 bg-obsidian/55 backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={handleCloseWithFocus}
          />
          <div
            ref={drawerRef}
            className="bt-fade-in relative z-10 w-80 max-w-[85vw] bg-ivory-surface h-full max-h-[100dvh] flex flex-col border-r border-gold-border/70 shadow-[var(--shadow-elevated)]"
          >
            <div className="flex items-center justify-between px-4 min-h-[var(--header-height)] border-b border-line shrink-0">
              <BrandLogo width={112} brandName={brandName} fluid className="w-[100px] sm:w-[116px]" />
              <button
                ref={closeBtnRef}
                type="button"
                aria-label={t(locale, 'মেনু বন্ধ করুন', 'Close menu')}
                onClick={handleCloseWithFocus}
                className="w-11 h-11 inline-flex items-center justify-center text-ink border border-line rounded-[10px] hover:bg-forest-soft cursor-pointer transition-colors shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <nav
              aria-label={t(locale, 'মোবাইল তালিকা', 'Mobile navigation')}
              className="p-4 flex flex-col gap-1 flex-1 overflow-y-auto overscroll-contain max-h-[calc(100dvh-var(--header-height))]"
            >
              <div className="mb-2 pb-3 border-b border-line space-y-2">
                {featuredCommerceLinks.map((link) => {
                  const active = isRouteActive(currentPath, link.path);
                  return (
                    <button
                      key={link.path}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => {
                        onClose();
                        onNavigate(link.path);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 min-h-[52px] rounded-[10px] border transition-colors cursor-pointer ${
                        active
                          ? 'bg-forest text-ivory border-forest'
                          : 'bg-forest-soft/55 text-ink border-gold-border/60 hover:border-forest'
                      }`}
                    >
                      <span className="block text-sm font-semibold leading-tight">{link.label}</span>
                      <span
                        className={`block text-xs mt-0.5 ${
                          active ? 'text-gold-light' : 'text-ink-muted'
                        }`}
                      >
                        {link.sub}
                      </span>
                    </button>
                  );
                })}
              </div>

              {primaryLinks.map((link) => {
                const active = isRouteActive(currentPath, link.path);
                return (
                  <button
                    key={link.path}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      onClose();
                      onNavigate(link.path);
                    }}
                    className={`text-left px-3 min-h-[44px] rounded-[10px] text-base cursor-pointer transition-colors ${
                      active
                        ? 'bg-forest-soft text-forest font-semibold'
                        : 'text-ink hover:bg-ivory'
                    }`}
                  >
                    {link.label}
                  </button>
                );
              })}

              <div className="my-2 border-t border-line pt-2 flex flex-col gap-1">
                {secondaryLinks.map((link) => {
                  const active = isRouteActive(currentPath, link.path);
                  return (
                    <button
                      key={link.path}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => {
                        onClose();
                        onNavigate(link.path);
                      }}
                      className={`text-left px-3 min-h-[44px] rounded-[10px] text-sm cursor-pointer transition-colors ${
                        active
                          ? 'bg-forest-soft text-forest font-semibold'
                          : 'text-ink-muted hover:text-ink hover:bg-ivory'
                      }`}
                    >
                      {link.label}
                    </button>
                  );
                })}
              </div>

              <div className="my-2 border-t border-line pt-2 flex flex-col gap-1">
                <p className="px-3 pb-1 text-xs font-semibold text-ink-muted">
                  {t(locale, 'অ্যাকাউন্ট ও ড্যাশবোর্ড', 'Portals & Dashboards')}
                </p>
                {portalLinks.map((link) => {
                  const active = isRouteActive(currentPath, link.path);
                  return (
                    <button
                      key={link.path}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => {
                        onClose();
                        onNavigate(link.path);
                      }}
                      className={`text-left px-3 min-h-[44px] rounded-[10px] text-sm cursor-pointer transition-colors ${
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

              {onToggleLocale && (
                <div className="pt-3 mt-2 border-t border-line">
                  <button
                    type="button"
                    onClick={onToggleLocale}
                    className="w-full inline-flex items-center justify-center gap-2 border border-line hover:border-forest text-ink text-sm font-semibold px-3 min-h-[44px] rounded-[10px] hover:bg-forest-soft/60 cursor-pointer transition-colors"
                  >
                    <Globe className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                    <span>{locale === 'bn' ? 'Switch to English (EN)' : 'বাংলায় দেখুন (BN)'}</span>
                  </button>
                </div>
              )}
            </nav>
          </div>
        </div>
      )}

      {/* মোবাইল নিচের স্থির ৫-ট্যাব নেভিগেশন বার: হোম · রেডিমেড · পোশাক বানান · ব্যাগ · অ্যাকাউন্ট */}
      {!hideBottomNav && (
        <nav
          aria-label={t(locale, 'মোবাইল দ্রুত মেনু', 'Mobile quick navigation')}
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-ivory-surface/98 backdrop-blur-md border-t border-gold-border/70 shadow-[0_-4px_18px_-10px_rgba(11,34,26,0.18)] grid grid-cols-5 pt-1 bt-safe-bottom no-print"
        >
          <button
            type="button"
            aria-current={currentPath === '/' ? 'page' : undefined}
            onClick={() => onNavigate('/')}
            className={`relative flex flex-col items-center justify-center text-[11px] leading-tight gap-1 cursor-pointer min-h-[52px] px-1 transition-colors active:scale-95 ${
              currentPath === '/' ? 'text-forest font-semibold' : 'text-ink-muted'
            }`}
          >
            {currentPath === '/' && (
              <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-gold" aria-hidden="true" />
            )}
            <Home className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-full">{getDictText('mobileNav', 'home', locale)}</span>
          </button>

          <button
            type="button"
            aria-current={isRouteActive(currentPath, '/readymade') ? 'page' : undefined}
            onClick={() => onNavigate('/readymade')}
            className={`relative flex flex-col items-center justify-center text-[11px] leading-tight gap-1 cursor-pointer min-h-[52px] px-1 transition-colors active:scale-95 ${
              isRouteActive(currentPath, '/readymade') ? 'text-forest font-semibold' : 'text-ink-muted'
            }`}
          >
            {isRouteActive(currentPath, '/readymade') && (
              <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-gold" aria-hidden="true" />
            )}
            <Shirt className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-full">{getDictText('mobileNav', 'readymade', locale)}</span>
          </button>

          <button
            type="button"
            aria-current={
              isRouteActive(currentPath, '/custom-tailoring') ||
              isRouteActive(currentPath, '/custom-order')
                ? 'page'
                : undefined
            }
            onClick={() => onNavigate('/custom-tailoring')}
            className={`relative flex flex-col items-center justify-center text-[11px] leading-tight gap-1 cursor-pointer min-h-[52px] px-1 transition-colors active:scale-95 ${
              isRouteActive(currentPath, '/custom-tailoring') ||
              isRouteActive(currentPath, '/custom-order')
                ? 'text-forest font-semibold'
                : 'text-ink-muted'
            }`}
          >
            {(isRouteActive(currentPath, '/custom-tailoring') ||
              isRouteActive(currentPath, '/custom-order')) && (
              <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-gold" aria-hidden="true" />
            )}
            <Scissors className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-full">{getDictText('mobileNav', 'tailoring', locale)}</span>
          </button>

          <button
            type="button"
            aria-current={isRouteActive(currentPath, '/cart') ? 'page' : undefined}
            aria-label={bottomBagText}
            onClick={() => onNavigate('/cart')}
            className={`relative flex flex-col items-center justify-center text-[11px] leading-tight gap-1 cursor-pointer min-h-[52px] px-1 transition-colors active:scale-95 ${
              isRouteActive(currentPath, '/cart') ? 'text-forest font-semibold' : 'text-ink-muted'
            }`}
          >
            {isRouteActive(currentPath, '/cart') && (
              <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-gold" aria-hidden="true" />
            )}
            <span className="relative inline-flex">
              <ShoppingBag className="w-5 h-5 shrink-0" aria-hidden="true" />
              {cartCount > 0 && !cartError && !cartLoading && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-forest text-ivory text-[10px] font-bold inline-flex items-center justify-center tabular-nums leading-none">
                  {locale === 'en' ? (cartCount > 99 ? '99+' : cartCount) : toBnDigits(cartCount > 99 ? 99 : cartCount)}
                </span>
              )}
              {cartError && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-danger text-ivory text-[10px] font-bold inline-flex items-center justify-center leading-none">
                  !
                </span>
              )}
            </span>
            <span className="truncate max-w-full">{getDictText('mobileNav', 'bag', locale)}</span>
          </button>

          <button
            type="button"
            aria-current={
              isRouteActive(currentPath, '/account') ||
              isRouteActive(currentPath, '/admin') ||
              isRouteActive(currentPath, '/employee') ||
              isRouteActive(currentPath, '/desk') ||
              isRouteActive(currentPath, '/login')
                ? 'page'
                : undefined
            }
            onClick={onAccountClick}
            className={`relative flex flex-col items-center justify-center text-[11px] leading-tight gap-1 cursor-pointer min-h-[52px] px-1 transition-colors active:scale-95 ${
              isRouteActive(currentPath, '/account') ||
              isRouteActive(currentPath, '/admin') ||
              isRouteActive(currentPath, '/employee') ||
              isRouteActive(currentPath, '/desk') ||
              isRouteActive(currentPath, '/login')
                ? 'text-forest font-semibold'
                : 'text-ink-muted'
            }`}
          >
            {(isRouteActive(currentPath, '/account') ||
              isRouteActive(currentPath, '/admin') ||
              isRouteActive(currentPath, '/employee') ||
              isRouteActive(currentPath, '/desk') ||
              isRouteActive(currentPath, '/login')) && (
              <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-gold" aria-hidden="true" />
            )}
            <User className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-full">{getDictText('mobileNav', 'account', locale)}</span>
          </button>
        </nav>
      )}
    </>
  );
}
