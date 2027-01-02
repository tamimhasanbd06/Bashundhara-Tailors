import dynamic from 'next/dynamic';
import { ReactNode, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { getDictText } from '../services/i18n';
import { useApp } from '../state/AppContext';
import { AnnouncementBar } from './shell/AnnouncementBar';
import { getBottomNavMode } from './shell/bottomNavPolicy';
import { BrandLogo } from './shell/BrandLogo';
import { MobileBottomNav } from './shell/MobileBottomNav';
import { MobileMenu } from './shell/MobileMenu';
import { SiteFooter } from './shell/SiteFooter';
import { SiteHeader } from './shell/SiteHeader';
import { TabletNavRail } from './shell/TabletNavRail';
import { PwaInstallBanner } from './pwa/PwaInstallPrompt';
import { PwaStatusBar } from './pwa/PwaStatusBar';

const DailyWelcomeModal = dynamic(
  () => import('./shell/DailyWelcomeModal').then((m) => m.DailyWelcomeModal),
  { ssr: false },
);
const FloatingSocialWidget = dynamic(
  () => import('./shell/FloatingSocialWidget').then((m) => m.FloatingSocialWidget),
  { ssr: false },
);
const IosInstallGuideModal = dynamic(
  () => import('./pwa/PwaInstallPrompt').then((m) => m.IosInstallGuideModal),
  { ssr: false },
);

/**
 * বসুন্ধরা টেইলার্স — ০১-সাইটের-আবরণ শেল র‍্যাপার
 * ক্রম: ০১ ঘোষণা → ০২ নেভিগেশন → ০৩ মোবাইল-মেনু → মূল অংশ → ০৪ ফুটার।
 * লগইন পেজে কেবল লোগো (১৩০px) ও হোমে ফেরার লিংক থাকবে।
 */
export function LayoutShell({ children }: { children: ReactNode }) {
  const {
    route,
    navigate,
    site,
    siteLoading,
    siteError,
    session,
    cart,
    cartLoading,
    cartError,
    reloadShellData,
    toast,
    clearToast,
    locale,
    toggleLocale,
  } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  const isAuthPage = route.path === '/login' || route.path.startsWith('/login/');
  const brandName = site?.brandName ?? 'বসুন্ধরা টেইলার্স';
  const totalQty = cart.reduce((acc, item) => acc + item.qty, 0);

  const handleAccountClick = () => {
    if (session.role === 'guest') {
      navigate('/login');
    } else if (session.role === 'customer') {
      navigate('/account');
    } else if (session.role === 'owner' || session.role === 'manager') {
      navigate('/admin');
    } else {
      navigate('/employee');
    }
  };

  if (isAuthPage) {
    return (
      <div className="min-h-screen flex flex-col bg-ivory text-ink overflow-x-clip">
        <PwaStatusBar />
        <AnnouncementBar
          site={site}
          siteError={siteError}
          retrying={siteLoading}
          locale={locale}
          onRetry={() => void reloadShellData()}
        />
        <header className="border-b border-line bg-ivory-surface no-print">
          <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 min-h-[var(--header-height)] py-2 flex items-center justify-between gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              aria-label={`${brandName} — হোমপেইজ`}
              className="inline-flex items-center min-h-[44px] py-1 cursor-pointer shrink-0"
            >
              <BrandLogo width={130} brandName={brandName} fluid className="w-[96px] sm:w-[116px] md:w-[130px]" />
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLocale}
                aria-label={getDictText('actions', 'switchLanguageAria', locale)}
                className="inline-flex items-center justify-center border border-line hover:border-forest text-ink text-xs font-semibold px-3 min-h-[44px] min-w-[44px] rounded-[10px] hover:bg-forest-soft/60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {getDictText('actions', 'switchLanguage', locale)}
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="text-sm font-medium text-forest hover:underline min-h-[44px] px-3 cursor-pointer whitespace-nowrap shrink-0"
              >
                {getDictText('nav', 'returnHome', locale)}
              </button>
            </div>
          </div>
        </header>
        <main id="bt-main-content" className="flex-1">
          {children}
        </main>
      </div>
    );
  }

  const bottomNavMode = getBottomNavMode(route.path);
  const isTransactionalRoute = bottomNavMode === 'hidden';

  return (
    <div
      className={`min-h-screen flex flex-col bg-ivory text-ink overflow-x-clip ${
        bottomNavMode === 'standard' ? 'bt-pb-bottom-nav' : ''
      }`}
    >
      <a
        href="#bt-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-forest focus:text-white focus:px-4 focus:py-2 focus:rounded-[10px] focus:text-sm"
      >
        {getDictText('nav', 'skipToContent', locale)}
      </a>

      {/* PWA সংযোগ ও আপডেট স্ট্যাটাস */}
      <PwaStatusBar />

      {/* উপাদান ০১ • ঘোষণা */}
      <AnnouncementBar
        site={site}
        siteError={siteError}
        retrying={siteLoading}
        locale={locale}
        onRetry={() => void reloadShellData()}
      />

      {/* PWA ইনস্টল প্রম্পট ব্যানার (হোম স্ক্রিন যোগ) */}
      <PwaInstallBanner />

      {/* উপাদান ০২ • নেভিগেশন */}
      <SiteHeader
        currentPath={route.path}
        site={site}
        session={session}
        cartCount={totalQty}
        cartLoading={cartLoading}
        cartError={cartError}
        drawerOpen={drawerOpen}
        menuBtnRef={menuBtnRef}
        locale={locale}
        onToggleLocale={toggleLocale}
        onOpenDrawer={() => setDrawerOpen(true)}
        onNavigate={navigate}
        onAccountClick={handleAccountClick}
      />

      {/* উপাদান ০৩ • মোবাইল-মেনু ও নিচের ৫-ট্যাব দ্রুত বার */}
      <MobileMenu
        open={drawerOpen}
        brandName={brandName}
        currentPath={route.path}
        session={session}
        cartCount={totalQty}
        cartLoading={cartLoading}
        cartError={cartError}
        menuBtnRef={menuBtnRef}
        locale={locale}
        hideBottomNav={isTransactionalRoute}
        onToggleLocale={toggleLocale}
        onClose={() => setDrawerOpen(false)}
        onNavigate={navigate}
        onAccountClick={handleAccountClick}
      />

      <MobileBottomNav
        currentPath={route.path}
        session={session}
        cartCount={totalQty}
        cartLoading={cartLoading}
        cartError={cartError}
        locale={locale}
        mode={bottomNavMode}
        drawerOpen={drawerOpen}
      />

      {/* ট্যাবলেট বাম রেল + মূল অংশ */}
      <div className="flex-1 flex min-w-0">
        <TabletNavRail
          currentPath={route.path}
          session={session}
          cartCount={totalQty}
          cartLoading={cartLoading}
          cartError={cartError}
          locale={locale}
          mode={bottomNavMode}
        />
        <main id="bt-main-content" className="flex-1 min-w-0">
          {children}
        </main>
      </div>

      {/* উপাদান ০৪ • ফুটার (মোবাইলে চেকআউট ও কাস্টম ধাপে লুকানো) */}
      <div className={isTransactionalRoute || bottomNavMode === 'custom_steps' ? 'hidden md:block' : undefined}>
        <SiteFooter site={site} locale={locale} onNavigate={navigate} />
      </div>

      {/* টোস্ট বার্তা */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed ${
            isTransactionalRoute ? 'bottom-36' : 'bottom-[142px]'
          } md:bottom-24 right-4 z-50 bg-obsidian text-ivory px-4 py-3 rounded-[10px] shadow-lg flex items-center gap-3 text-sm max-w-[calc(100vw-2rem)] sm:max-w-sm border border-gold/40 no-print`}
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={clearToast}
            aria-label={getDictText('notifications', 'closeToast', locale)}
            className="text-gold-light hover:text-white cursor-pointer min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] inline-flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {/* Phase 15 — Floating Social Connect Widget */}
      <FloatingSocialWidget
        currentPath={route.path}
        hideOnMobile={isTransactionalRoute || bottomNavMode === 'custom_steps'}
      />

      {/* Phase 15 — Once-per-day branded welcome modal */}
      <DailyWelcomeModal currentPath={route.path} />

      {/* iOS Safari ইনস্টল নির্দেশিকা মডাল */}
      <IosInstallGuideModal />
    </div>
  );
}
