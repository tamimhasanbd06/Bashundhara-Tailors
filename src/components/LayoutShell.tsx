import { ReactNode, useEffect, useRef, useState } from 'react';
import { Menu, ShoppingBag, User, X, Home, Shirt, Package } from 'lucide-react';
import { toBnDigits } from '../domain/format';
import { useApp } from '../state/AppContext';

export function LayoutShell({ children }: { children: ReactNode }) {
  const { route, navigate, site, session, cart, toast, clearToast } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const isAuthPage = route.path === '/login';
  const totalQty = cart.reduce((acc, item) => acc + item.qty, 0);

  useEffect(() => {
    if (!drawerOpen) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const navItems = [
    { label: 'হোম', path: '/' },
    { label: 'পোশাক', path: '/products' },
    { label: 'কাপড়', path: '/fabrics' },
    { label: 'মজুরি', path: '/pricing' },
    { label: 'যোগাযোগ', path: '/contact' },
  ];

  const isActive = (p: string) =>
    p === '/' ? route.path === '/' : route.path === p || route.path.startsWith(`${p}/`);

  const handleAccountClick = () => {
    if (session.role === 'guest') {
      navigate('/login');
    } else if (session.role === 'customer') {
      navigate('/account');
    } else {
      navigate('/desk');
    }
  };

  if (isAuthPage) {
    return (
      <div className="min-h-screen flex flex-col bg-ivory text-ink">
        <div className="bg-obsidian text-ivory text-center text-xs py-2 px-4">
          {site?.demoNotice ?? 'ডেমো সংস্করণ • সব মূল্য উদাহরণ ও নমুনা তথ্য'}
        </div>
        <header className="border-b border-line bg-ivory-surface">
          <div className="max-w-[1200px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
            <button
              onClick={() => navigate('/')}
              className="font-display text-xl font-bold text-ink whitespace-nowrap shrink-0 cursor-pointer"
            >
              {site?.brandName ?? 'বসুন্ধরা টেইলার্স'}
            </button>
            <button
              onClick={() => navigate('/')}
              className="text-sm text-forest hover:underline min-h-[44px] px-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              হোমে ফিরুন
            </button>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-ink pb-16 md:pb-0">
      {/* সরু কালো ডেমো ঘোষণা বার */}
      <div className="bg-obsidian text-ivory text-center text-xs py-1.5 px-4 no-print">
        {site?.demoNotice ?? 'ডেমো সংস্করণ • সব মূল্য উদাহরণ ও নমুনা তথ্য'}
      </div>

      {/* শীর্ষ নেভিগেশন — পরিষ্কার ৩-অংশের কাঠামো */}
      <header className="sticky top-0 z-30 bg-ivory-surface border-b border-line no-print">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 shrink-0">
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="মেনু খুলুন"
              className="md:hidden inline-flex items-center justify-center w-11 h-11 text-ink border border-line rounded-md cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer"
            >
              {site?.brandName ?? 'বসুন্ধরা টেইলার্স'}
            </button>
          </div>

          <nav aria-label="প্রধান মেনু" className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-2 ${
                  isActive(item.path)
                    ? 'text-forest border-forest'
                    : 'text-ink-muted border-transparent hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleAccountClick}
              className="hidden sm:inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink min-h-[44px] px-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span>{session.role === 'guest' ? 'প্রবেশ' : session.roleLabelBn}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/cart')}
              className="inline-flex items-center gap-2 bg-forest hover:bg-forest-hover text-white text-sm font-medium px-4 min-h-[44px] rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums">ব্যাগ ({toBnDigits(totalQty)})</span>
            </button>
          </div>
        </div>
      </header>

      {/* মোবাইল ড্রয়ার */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="মোবাইল মেনু"
        >
          <div
            className="fixed inset-0 bg-obsidian/60"
            onClick={() => {
              setDrawerOpen(false);
              menuBtnRef.current?.focus();
            }}
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-ivory-surface h-full flex flex-col border-r border-line">
            <div className="flex items-center justify-between px-4 h-16 border-b border-line">
              <span className="font-display font-bold text-lg text-ink">
                {site?.brandName ?? 'বসুন্ধরা টেইলার্স'}
              </span>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="মেনু বন্ধ করুন"
                onClick={() => {
                  setDrawerOpen(false);
                  menuBtnRef.current?.focus();
                }}
                className="w-11 h-11 inline-flex items-center justify-center text-ink border border-line rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 flex flex-col gap-1 flex-1 overflow-y-auto">
              {[
                ...navItems,
                { label: 'নিজের মাপে বানান', path: '/custom-order' },
                { label: 'মাপের গাইড', path: '/measurement-guide' },
                { label: 'অর্ডার অনুসন্ধান', path: '/track-order' },
                { label: 'প্রশ্নোত্তর', path: '/faq' },
                {
                  label: session.role === 'guest' ? 'প্রবেশ করুন' : session.role === 'customer' ? 'আমার অর্ডার' : 'ড্যাশবোর্ড',
                  path: session.role === 'guest' ? '/login' : session.role === 'customer' ? '/account' : '/desk',
                },
              ].map((link) => (
                <button
                  key={link.path}
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate(link.path);
                  }}
                  className={`text-left px-3 min-h-[44px] rounded-md text-base cursor-pointer ${
                    isActive(link.path) ? 'bg-forest-soft text-forest font-semibold' : 'text-ink hover:bg-ivory'
                  }`}
                >
                  {link.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* মূল অংশ */}
      <main className="flex-1">{children}</main>

      {/* ফুটার */}
      <footer className="bg-obsidian text-ivory mt-16 border-t-4 border-gold no-print">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <div className="inline-block bg-ivory px-3 py-1.5 rounded-sm mb-3">
              <span className="font-display text-lg font-bold text-ink">
                {site?.brandName ?? 'বসুন্ধরা টেইলার্স'}
              </span>
            </div>
            <p className="text-sm text-ivory/80 leading-relaxed">
              আপনার মাপে, আপনার পছন্দে। কাপড় ও নকশা বাছাই থেকে শুরু করে ডেলিভারি পর্যন্ত সব হিসাব এক জায়গায়।
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gold-light mb-3">দোকান</h3>
            <ul className="space-y-2 text-sm text-ivory/85">
              <li>
                <button onClick={() => navigate('/products')} className="hover:underline cursor-pointer">
                  সকল পোশাক
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/fabrics')} className="hover:underline cursor-pointer">
                  কাপড়ের সংগ্রহ
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/pricing')} className="hover:underline cursor-pointer">
                  মজুরির তালিকা
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/custom-order')} className="hover:underline cursor-pointer">
                  নিজের মাপে বানান
                </button>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gold-light mb-3">সহায়তা</h3>
            <ul className="space-y-2 text-sm text-ivory/85">
              <li>
                <button onClick={() => navigate('/measurement-guide')} className="hover:underline cursor-pointer">
                  মাপের নিয়ম
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/track-order')} className="hover:underline cursor-pointer">
                  অর্ডার অনুসন্ধান
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/faq')} className="hover:underline cursor-pointer">
                  প্রশ্নোত্তর
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/about')} className="hover:underline cursor-pointer">
                  আমাদের সম্পর্কে
                </button>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gold-light mb-3">নীতিমালা (খসড়া)</h3>
            <ul className="space-y-2 text-sm text-ivory/85">
              <li>
                <button onClick={() => navigate('/privacy-policy')} className="hover:underline cursor-pointer">
                  গোপনীয়তা
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/terms')} className="hover:underline cursor-pointer">
                  শর্তাবলি
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/return-policy')} className="hover:underline cursor-pointer">
                  ফেরত ও সংশোধন
                </button>
              </li>
              <li>
                <button onClick={() => navigate('/contact')} className="hover:underline cursor-pointer">
                  যোগাযোগ
                </button>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 px-4 text-center text-xs text-ivory/70">
          বসুন্ধরা টেইলার্স • ডেমো সংস্করণ (বাস্তব লেনদেন বা চূড়ান্ত মূল্য নয়)
        </div>
      </footer>

      {/* মোবাইল নিচের নেভিগেশন বার */}
      <nav
        aria-label="মোবাইল দ্রুত মেনু"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-ivory-surface border-t border-line grid grid-cols-4 h-14 no-print"
      >
        <button
          onClick={() => navigate('/')}
          className={`flex flex-col items-center justify-center text-[11px] gap-0.5 cursor-pointer ${
            route.path === '/' ? 'text-forest font-semibold' : 'text-ink-muted'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>হোম</span>
        </button>
        <button
          onClick={() => navigate('/products')}
          className={`flex flex-col items-center justify-center text-[11px] gap-0.5 cursor-pointer ${
            route.path.startsWith('/products') ? 'text-forest font-semibold' : 'text-ink-muted'
          }`}
        >
          <Shirt className="w-4 h-4" />
          <span>পোশাক</span>
        </button>
        <button
          onClick={() => navigate('/cart')}
          className={`flex flex-col items-center justify-center text-[11px] gap-0.5 cursor-pointer ${
            route.path === '/cart' ? 'text-forest font-semibold' : 'text-ink-muted'
          }`}
        >
          <Package className="w-4 h-4" />
          <span className="tabular-nums">ব্যাগ ({toBnDigits(totalQty)})</span>
        </button>
        <button
          onClick={handleAccountClick}
          className={`flex flex-col items-center justify-center text-[11px] gap-0.5 cursor-pointer ${
            route.path.startsWith('/account') || route.path.startsWith('/desk')
              ? 'text-forest font-semibold'
              : 'text-ink-muted'
          }`}
        >
          <User className="w-4 h-4" />
          <span>অ্যাকাউন্ট</span>
        </button>
      </nav>

      {/* টোস্ট বার্তা */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 md:bottom-6 right-4 z-50 bg-obsidian text-ivory px-4 py-3 rounded-md shadow-lg flex items-center gap-3 text-sm max-w-sm border border-gold/40 no-print"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={clearToast}
            aria-label="বার্তা বন্ধ করুন"
            className="text-gold-light hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
