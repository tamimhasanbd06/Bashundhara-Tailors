import type { Metadata, Viewport } from 'next';
import { ReactNode } from 'react';
import { ClientAppShell } from '../components/ClientAppShell';
import { AnalyticsScripts } from '../components/seo/AnalyticsScripts';
import { JsonLd } from '../components/seo/JsonLd';
import {
  buildLocalBusinessJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildWebSiteJsonLd,
} from '../lib/seo';
import { SEO_CONFIG } from '../lib/seoConfig';
import '../index.css';

const baseMetadata = buildPageMetadata({
  title: SEO_CONFIG.defaultTitle,
  description: SEO_CONFIG.defaultDescription,
  path: '/',
  ogImage: SEO_CONFIG.ogImages.home,
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0f3d2e',
};

export const metadata: Metadata = {
  ...baseMetadata,
  applicationName: SEO_CONFIG.brandNameEn,
  title: {
    default: SEO_CONFIG.defaultTitle,
    template: SEO_CONFIG.titleTemplate,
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
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const schemas = [
    buildOrganizationJsonLd(),
    buildWebSiteJsonLd(),
    buildLocalBusinessJsonLd(),
  ];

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
          href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
        <JsonLd data={schemas} />
      </head>
      <body>
        <ClientAppShell>{children}</ClientAppShell>
        <AnalyticsScripts />
      </body>
    </html>
  );
}
