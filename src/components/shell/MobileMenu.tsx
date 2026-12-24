import { RefObject, useEffect, useRef } from 'react';
import { Home, Package, Shirt, User, X } from 'lucide-react';
import { toBnDigits } from '../../domain/format';
import { SessionUser } from '../../domain/types';
import { BrandLogo } from './BrandLogo';
import { isRouteActive, PRIMARY_NAV_ITEMS } from './shellHelpers';

/**
 * উপাদান ০৩ • মোবাইল-মেনু
 * বাঁয়ের বোতামে ড্রয়ার (স্ক্রল লক + ফোকাস ট্র্যাপ + Esc দিয়ে ফোকাস ফেরত)।
 * নিচে স্থির নেভিগেশন বার: হোম · পোশাক · ব্যাগ · অ্যাকাউন্ট।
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

  const drawerLinks = [
    ...PRIMARY_NAV_ITEMS,
    { label: 'মাপের নিয়ম', path: '/measurement-guide' },
    { label: 'অর্ডার অনুসন্ধান', path: '/track-order' },
    { label: 'সহায়তা ও প্রশ্নোত্তর', path: '/faq' },
    {
      label:
        session.role === 'guest'
          ? 'প্রবেশ করুন'
          : session.role === 'customer'
            ? 'আমার অর্ডার'
            : 'ড্যাশবোর্ড',
      path: session.role === 'guest' ? '/login' : session.role === 'customer' ? '/account' : '/desk',
    },
  ];

  const handleCloseWithFocus = () => {
    onClose();
    menuBtnRef.current?.focus();
  };

  const bottomBagText = cartError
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
          aria-label="মোবাইল মেনু"
        >
          <div
            className="fixed inset-0 bg-obsidian/60"
            aria-hidden="true"
            onClick={handleCloseWithFocus}
          />
          <div
            ref={drawerRef}
            className="relative z-10 w-80 max-w-[85vw] bg-ivory-surface h-full flex flex-col border-r border-line"
          >
            <div className="flex items-center justify-between px-4 min-h-[72px] border-b border-line">
              <BrandLogo width={112} brandName={brandName} />
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="মেনু বন্ধ করুন"
                onClick={handleCloseWithFocus}
                className="w-11 h-11 inline-flex items-center justify-center text-ink border border-line rounded-[10px] hover:bg-forest-soft cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="মোবাইল তালিকা" className="p-4 flex flex-col gap-1 flex-1 overflow-y-auto">
              {drawerLinks.map((link) => {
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
            </nav>
          </div>
        </div>
      )}

      {/* মোবাইল নিচের স্থির নেভিগেশন বার: হোম · পোশাক · ব্যাগ · অ্যাকাউন্ট */}
      <nav
        aria-label="মোবাইল দ্রুত মেনু"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-ivory-surface border-t border-line grid grid-cols-4 h-14 no-print"
      >
        <button
          type="button"
          aria-current={currentPath === '/' ? 'page' : undefined}
          onClick={() => onNavigate('/')}
          className={`flex flex-col items-center justify-center text-xs gap-0.5 cursor-pointer min-h-[44px] ${
            currentPath === '/' ? 'text-forest font-semibold' : 'text-ink-muted'
          }`}
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span>হোম</span>
        </button>

        <button
          type="button"
          aria-current={isRouteActive(currentPath, '/products') ? 'page' : undefined}
          onClick={() => onNavigate('/products')}
          className={`flex flex-col items-center justify-center text-xs gap-0.5 cursor-pointer min-h-[44px] ${
            isRouteActive(currentPath, '/products') ? 'text-forest font-semibold' : 'text-ink-muted'
          }`}
        >
          <Shirt className="w-4 h-4" aria-hidden="true" />
          <span>পোশাক</span>
        </button>

        <button
          type="button"
          aria-current={currentPath === '/cart' ? 'page' : undefined}
          onClick={() => onNavigate('/cart')}
          className={`flex flex-col items-center justify-center text-xs gap-0.5 cursor-pointer min-h-[44px] ${
            currentPath === '/cart' ? 'text-forest font-semibold' : 'text-ink-muted'
          }`}
        >
          <Package className="w-4 h-4" aria-hidden="true" />
          <span className="tabular-nums">{bottomBagText}</span>
        </button>

        <button
          type="button"
          aria-current={
            isRouteActive(currentPath, '/account') || isRouteActive(currentPath, '/desk')
              ? 'page'
              : undefined
          }
          onClick={onAccountClick}
          className={`flex flex-col items-center justify-center text-xs gap-0.5 cursor-pointer min-h-[44px] ${
            isRouteActive(currentPath, '/account') || isRouteActive(currentPath, '/desk')
              ? 'text-forest font-semibold'
              : 'text-ink-muted'
          }`}
        >
          <User className="w-4 h-4" aria-hidden="true" />
          <span>অ্যাকাউন্ট</span>
        </button>
      </nav>
    </>
  );
}
