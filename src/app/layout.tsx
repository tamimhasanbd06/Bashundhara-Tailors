import type { Metadata } from 'next';
import { ReactNode } from 'react';
import { ClientAppShell } from '../components/ClientAppShell';
import '../index.css';

export const metadata: Metadata = {
  title: 'বসুন্ধরা টেইলার্স • আপনার মাপে, আপনার পছন্দে',
  description:
    'বসুন্ধরা টেইলার্স — কাস্টম পাঞ্জাবি, জুব্বা ও পায়জামা অর্ডার, মাপের খাতা, কাপড়ের মজুত ও দোকান ব্যবস্থাপনার বাংলা-প্রধান ডেমো ওয়েব অ্যাপ।',
  openGraph: {
    title: 'বসুন্ধরা টেইলার্স • আপনার মাপে, আপনার পছন্দে',
    description: 'কাপড় আর নকশা বেছে নিজের মাপে পোশাক তৈরি করুন। বাংলা-প্রধান ডেমো সংস্করণ।',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ClientAppShell>{children}</ClientAppShell>
      </body>
    </html>
  );
}
