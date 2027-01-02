import type { Metadata } from 'next';
import {
  ALLOW_SEARCH_INDEXING,
  getCanonicalPath,
  SEO_CONFIG,
  SITE_URL,
  toAbsoluteUrl,
} from './seoConfig';

export interface BuildSeoInput {
  title: string;
  description: string;
  path?: string;
  keywords?: string[];
  noIndex?: boolean;
  ogImage?: string;
  ogType?: 'website' | 'article';
  ogWidth?: number;
  ogHeight?: number;
  ogImageAlt?: string;
  locale?: 'bn' | 'en';
}

/**
 * Generates consistent, unique Next.js App Router Metadata with:
 * - Absolute canonical & Open Graph URLs
 * - 1200x630 branded social preview images (or approved product/fabric photography)
 * - Strict opt-in indexing control (defaults to noindex, nofollow until approved)
 * - Optional Google Search Console verification tag
 */
export function buildPageMetadata({
  title,
  description,
  path = '/',
  keywords = [],
  noIndex = false,
  ogImage = SEO_CONFIG.defaultOgImage,
  ogType = 'website',
  ogWidth = SEO_CONFIG.ogWidth,
  ogHeight = SEO_CONFIG.ogHeight,
  ogImageAlt,
  locale = 'bn',
}: BuildSeoInput): Metadata {
  const hasBrand =
    title.includes(SEO_CONFIG.shortBrandBn) ||
    title.includes(SEO_CONFIG.brandNameBn) ||
    title.includes(SEO_CONFIG.brandNameEn);
  const fullTitle = hasBrand ? title : `${title} | ${SEO_CONFIG.shortBrandBn}`;
  const documentTitle: Metadata['title'] = hasBrand ? { absolute: title } : title;
  const canonicalPath = getCanonicalPath(path);
  const canonicalUrl = toAbsoluteUrl(canonicalPath);
  const absoluteOgImage = toAbsoluteUrl(ogImage);
  const shouldIndex = ALLOW_SEARCH_INDEXING && !noIndex;

  const defaultKeywords = [
    SEO_CONFIG.brandNameBn,
    SEO_CONFIG.brandNameEn,
    'মাদানী নগর টেইলার্স',
    'সিদ্ধিরগঞ্জ টেইলার্স',
    'নারায়ণগঞ্জ কাস্টম টেইলারিং',
    'কাস্টম পাঞ্জাবি',
    'জুব্বা',
    'পায়জামা',
    'শেরওয়ানি',
    'কোটি',
    'ব্লেজার',
  ];

  const verification = SEO_CONFIG.analytics.gscVerification
    ? { google: SEO_CONFIG.analytics.gscVerification }
    : undefined;

  return {
    metadataBase: new URL(SITE_URL),
    title: documentTitle,
    description,
    keywords: Array.from(new Set([...defaultKeywords, ...keywords])),
    alternates: {
      canonical: canonicalUrl,
    },
    robots: shouldIndex
      ? { index: true, follow: true }
      : { index: false, follow: false },
    verification,
    openGraph: {
      title: fullTitle,
      description,
      url: canonicalUrl,
      siteName: SEO_CONFIG.brandNameBn,
      locale: locale === 'en' ? 'en_BD' : 'bn_BD',
      type: ogType,
      images: [
        {
          url: absoluteOgImage,
          width: ogWidth,
          height: ogHeight,
          alt: ogImageAlt || fullTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [absoluteOgImage],
    },
    icons: {
      icon: [
        { url: '/icons/icon-48x48.png', sizes: '48x48', type: 'image/png' },
        { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
        { url: '/icon.svg', type: 'image/svg+xml' },
      ],
      shortcut: ['/icons/icon-96x96.png'],
      apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    },
  };
}

export function buildOrganizationJsonLd() {
  const sameAs = [
    SEO_CONFIG.facebookUrl,
    SEO_CONFIG.instagramUrl,
    SEO_CONFIG.linkedinUrl,
  ].filter((u): u is string => Boolean(u));

  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SEO_CONFIG.brandNameEn,
    alternateName: SEO_CONFIG.brandNameBn,
    url: SITE_URL,
    logo: toAbsoluteUrl(SEO_CONFIG.logoPath),
    ...(SEO_CONFIG.email ? { email: SEO_CONFIG.email } : {}),
    ...(SEO_CONFIG.phone ? { telephone: SEO_CONFIG.phone } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function buildWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SEO_CONFIG.brandNameEn,
    alternateName: SEO_CONFIG.brandNameBn,
    url: SITE_URL,
    inLanguage: ['bn-BD', 'en'],
  };
}

/**
 * LocalBusiness / ClothingStore JSON-LD using verified area information only.
 * Zero invented ratings, reviews, opening hours, street numbers, or unverified contacts.
 */
export function buildLocalBusinessJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    name: SEO_CONFIG.brandNameEn,
    alternateName: SEO_CONFIG.brandNameBn,
    url: SITE_URL,
    image: toAbsoluteUrl(SEO_CONFIG.ogImages.home),
    logo: toAbsoluteUrl(SEO_CONFIG.logoPath),
    description: SEO_CONFIG.defaultDescription,
    address: {
      '@type': 'PostalAddress',
      addressLocality: SEO_CONFIG.localityEn,
      addressRegion: SEO_CONFIG.regionEn,
      addressCountry: SEO_CONFIG.countryCode,
    },
    areaServed: {
      '@type': 'AdministrativeArea',
      name: SEO_CONFIG.verifiedAreaEn,
    },
    ...(SEO_CONFIG.phone ? { telephone: SEO_CONFIG.phone } : {}),
    ...(SEO_CONFIG.email ? { email: SEO_CONFIG.email } : {}),
    ...(SEO_CONFIG.googleMapsUrl ? { hasMap: SEO_CONFIG.googleMapsUrl } : {}),
    ...(SEO_CONFIG.geo
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: SEO_CONFIG.geo.latitude,
            longitude: SEO_CONFIG.geo.longitude,
          },
        }
      : {}),
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}

export function buildCollectionPageJsonLd(input: {
  name: string;
  description: string;
  path: string;
  items?: Array<{ name: string; path: string }>;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: input.name,
    description: input.description,
    url: toAbsoluteUrl(input.path),
    ...(input.items && input.items.length > 0
      ? {
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: input.items.length,
            itemListElement: input.items.map((it, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: it.name,
              url: toAbsoluteUrl(it.path),
            })),
          },
        }
      : {}),
  };
}

/**
 * Product JSON-LD deliberately omits `offers` / `aggregateRating` / `review`
 * while catalog pricing remains in demo/sample mode so search engines never
 * index simulated prices or fabricated ratings as live merchant offers.
 */
export function buildProductJsonLd(input: {
  name: string;
  description: string;
  path: string;
  image?: string;
  category?: string;
  sku?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: input.name,
    description: input.description,
    url: toAbsoluteUrl(input.path),
    ...(input.image ? { image: [toAbsoluteUrl(input.image)] } : {}),
    ...(input.category ? { category: input.category } : {}),
    ...(input.sku ? { sku: input.sku } : {}),
    brand: {
      '@type': 'Brand',
      name: SEO_CONFIG.brandNameEn,
    },
  };
}

export function buildFaqPageJsonLd(faqs: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  };
}
