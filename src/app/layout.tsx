import type { Metadata } from 'next';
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

export const metadata: Metadata = {
  ...baseMetadata,
  title: {
    default: 'বসুন্ধরা টেইলার্স | কাস্টম পাঞ্জাবি, জুব্বা ও বেসপোক টেইলারিং',
    template: '%s | বসুন্ধরা টেইলার্স',
  },
  icons: {
    icon: '/assets/brand-logo.webp',
    shortcut: '/assets/brand-logo.webp',
    apple: '/assets/brand-logo.webp',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const jsonLd = buildLocalBusinessJsonLd();

  return (
    <html lang="bn" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/assets/brand-logo.webp" type="image/webp" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/assets/brand-logo.webp" />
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
