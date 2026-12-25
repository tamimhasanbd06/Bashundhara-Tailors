/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LayoutShell } from './components/LayoutShell';
import { AccountPage } from './pages/AccountPage';
import { FabricsPage, PricingPage, ProductDetailPage, ProductsPage } from './pages/CatalogPages';
import { CartPage, CheckoutPage, ConfirmationPage, TrackOrderPage } from './pages/CheckoutPages';
import { CustomOrderPage, MeasurementGuidePage, MeasurePage } from './pages/CustomOrderPages';
import { DeskPage } from './pages/DeskPage';
import { GalleryPage } from './pages/GalleryPage';
import { HomePage } from './pages/HomePage';
import { AboutPage, ContactPage, FaqPage, PolicyPage } from './pages/InfoPages';
import { LoginPage } from './pages/LoginPage';
import { AppProvider, useApp } from './state/AppContext';

function NotFoundPage() {
  const { navigate } = useApp();
  return (
    <div className="max-w-[720px] mx-auto px-4 md:px-6 py-20 text-center space-y-5">
      <p className="text-xs font-medium text-forest">৪০৪ · পাতা পাওয়া যায়নি</p>
      <h1 className="font-display text-3xl font-bold text-ink">এই পাতাটি খুঁজে পাওয়া যায়নি</h1>
      <p className="text-sm text-ink-muted">
        ঠিকানাটি ভুল হতে পারে অথবা পাতাটি সরানো হয়েছে। হোমপেইজ থেকে আবার শুরু করুন।
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="bg-forest text-white px-6 min-h-[48px] rounded-md text-sm font-medium whitespace-nowrap cursor-pointer"
        >
          হোমপেইজে ফিরুন
        </button>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="border border-line text-ink px-6 min-h-[48px] rounded-md text-sm font-medium whitespace-nowrap cursor-pointer"
        >
          সকল পোশাক দেখুন
        </button>
      </div>
    </div>
  );
}

function RouterView() {
  const { route } = useApp();
  const path = route.path;

  if (path === '/') return <HomePage />;
  if (path === '/products') return <ProductsPage />;
  if (path.startsWith('/products/')) {
    const slug = decodeURIComponent(path.replace(/^\/products\//, '').split('/')[0] ?? '');
    if (slug) return <ProductDetailPage slug={slug} />;
  }
  if (path === '/fabrics') return <FabricsPage />;
  if (path === '/pricing') return <PricingPage />;
  if (path === '/custom-order') return <CustomOrderPage />;
  if (path === '/measurement-guide') return <MeasurementGuidePage />;
  if (path === '/measure') return <MeasurePage />;
  if (path === '/cart') return <CartPage />;
  if (path === '/checkout') return <CheckoutPage />;
  if (path === '/confirmation') return <ConfirmationPage />;
  if (path === '/track-order') return <TrackOrderPage />;
  if (path === '/login') return <LoginPage />;
  if (path === '/account') return <AccountPage />;
  if (path === '/desk') return <DeskPage />;
  if (path === '/gallery') return <GalleryPage />;
  if (path === '/about') return <AboutPage />;
  if (path === '/contact') return <ContactPage />;
  if (path === '/faq') return <FaqPage />;
  if (path === '/privacy-policy') return <PolicyPage slug="privacy-policy" />;
  if (path === '/terms') return <PolicyPage slug="terms" />;
  if (path === '/return-policy') return <PolicyPage slug="return-policy" />;

  return <NotFoundPage />;
}

export default function App() {
  return (
    <AppProvider>
      <LayoutShell>
        <RouterView />
      </LayoutShell>
    </AppProvider>
  );
}
