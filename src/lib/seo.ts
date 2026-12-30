import type { Metadata } from 'next';

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'https://bashundhara-tailors.vercel.app');
const BRAND_NAME = 'বসুন্ধরা টেইলার্স';

export interface BuildSeoInput {
  title: string;
  description: string;
  path?: string;
  keywords?: string[];
  noIndex?: boolean;
  ogImage?: string;
}

/**
 * প্রতিটি Next.js App Router পেজের জন্য প্রফেশনাল SEO, OpenGraph, Twitter ও robots metadata তৈরি করে।
 */
export function buildPageMetadata({
  title,
  description,
  path = '/',
  keywords = [],
  noIndex = false,
  ogImage = '/assets/fabrics/25-editorial-jamdani-emerald.jpg',
}: BuildSeoInput): Metadata {
  const fullTitle = title.includes(BRAND_NAME) ? title : `${title} • ${BRAND_NAME}`;
  const canonicalUrl = `${SITE_URL.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
  const defaultKeywords = [
    'বসুন্ধরা টেইলার্স',
    'Bashundhara Tailors',
    'কাস্টম পাঞ্জাবি',
    'জুব্বা',
    'পায়জামা',
    'শেরওয়ানি',
    'প্রিন্স কোট',
    'দর্জি ঢাকা',
    'মাপের খাতা',
    'কাপড়ের ক্যাটালগ',
  ];

  return {
    metadataBase: new URL(SITE_URL),
    title: fullTitle,
    description,
    keywords: Array.from(new Set([...defaultKeywords, ...keywords])),
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title: fullTitle,
      description,
      url: canonicalUrl,
      siteName: BRAND_NAME,
      locale: 'bn_BD',
      type: 'website',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 900,
          alt: fullTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [ogImage],
    },
    icons: {
      icon: [
        { url: '/assets/brand/logo.svg', type: 'image/svg+xml' },
        { url: '/icon.svg', type: 'image/svg+xml' },
      ],
      shortcut: ['/icons/icon-96x96.png'],
      apple: ['/icons/apple-touch-icon.png'],
    },
  };
}

export function buildLocalBusinessJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    name: 'বসুন্ধরা টেইলার্স (Bashundhara Tailors)',
    url: SITE_URL,
    image: `${SITE_URL}/assets/fabrics/25-editorial-jamdani-emerald.jpg`,
    description:
      'কাস্টম পাঞ্জাবি, জুব্বা, পায়জামা, শেরওয়ানি, কোটি ও ফর্মাল পোশাক তৈরির বাংলা-প্রধান টেইলারিং ওয়েব অ্যাপ (ডেমো সংস্করণ)।',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'ঢাকা',
      addressCountry: 'BD',
    },
    priceRange: '৳৳',
  };
}
