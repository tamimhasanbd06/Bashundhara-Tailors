import type { Metadata, Viewport } from 'next';
import { ReactNode } from 'react';
import { ClientAppShell } from '../components/ClientAppShell';
import { buildLocalBusinessJsonLd, buildPageMetadata } from '../lib/seo';
import '../index.css';

const baseMetadata = buildPageMetadata({
  title: 'বসুন্ধরা টেইলার্স • আপনার মাপে, আপনার পছন্দে',
  description:
    'বসুন্ধরা টেইলার্স — কাস্টম পাঞ্জাবি, জুব্বা, পায়জামা, শেরওয়ানি ও কোটি অর্ডার, মাপের খাতা, কাপড়ের মজুত ও দপ্তর ব্যবস্থাপনার বাংলা-প্রধান ওয়েব অ্যাপ।',
  path: '/',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0f3d2e',
};

export const metadata: Metadata = {
  ...baseMetadata,
  applicationName: 'Bashundhara Fabrics & Tailors',
  title: {
    default: 'বসুন্ধরা টেইলার্স | কাস্টম পাঞ্জাবি, জুব্বা ও বেসপোক টেইলারিং',
    template: '%s | বসুন্ধরা টেইলার্স',
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Bashundhara',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/icons/icon-48x48.png', sizes: '48x48', type: 'image/png' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/icons/icon-96x96.png',
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const jsonLd = buildLocalBusinessJsonLd();

  return (
    <html lang="bn" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/icons/icon-48x48.png" sizes="48x48" type="image/png" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" sizes="180x180" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Manrope:wght@500;600;700&family=Noto+Sans+Bengali:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body>
        <ClientAppShell>{children}</ClientAppShell>
      </body>
    </html>
  );
}
