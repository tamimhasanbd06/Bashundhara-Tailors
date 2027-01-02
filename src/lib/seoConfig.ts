/**
 * Centralized SEO, Local Business & Indexing Configuration — Bashundhara Fabrics & Tailors
 *
 * Governance rules:
 * - Verified area only: Madani Nagar, Ward 3, NCC, Siddhirganj, Narayanganj.
 * - Indexing is STRICTLY OPT-IN via NEXT_PUBLIC_ALLOW_INDEXING === 'true'.
 *   Localhost, previews, staging, and demo deployments always default to noindex, nofollow.
 * - Never invent phone numbers, email addresses, ratings, reviews, opening hours, or coordinates.
 */

import { BRAND_DIRECTORY } from '../data/brandDirectory';

export interface SeoBranchLocation {
  id: string;
  nameBn: string;
  addressBn: string;
  phonesBn: readonly string[];
  verified: boolean;
  openingHours: string | null;
  geo: { latitude: number; longitude: number } | null;
  googleMapsUrl: string | null;
}

const rawSiteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '')
).trim();

export const SITE_URL = (rawSiteUrl || 'http://localhost:3000').replace(/\/$/, '');

export function isLocalOrPreviewUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    !rawSiteUrl ||
    lower.includes('localhost') ||
    lower.includes('127.0.0.1') ||
    lower.includes('vercel.app') ||
    lower.includes('ais-dev-') ||
    lower.includes('ais-pre-')
  );
}

/**
 * Explicit owner-approved indexing gate.
 * Must be explicitly set to 'true' AND backed by a verified non-preview NEXT_PUBLIC_SITE_URL.
 */
export const ALLOW_SEARCH_INDEXING =
  (process.env.NEXT_PUBLIC_ALLOW_INDEXING || '').trim().toLowerCase() === 'true' &&
  !isLocalOrPreviewUrl(SITE_URL);

export const SEO_CONFIG = {
  brandNameBn: BRAND_DIRECTORY.primaryNameBn,
  shortBrandBn: 'বসুন্ধরা টেইলার্স',
  brandNameEn: BRAND_DIRECTORY.englishName,
  siteUrl: SITE_URL,
  defaultLocale: 'bn_BD',
  supportedLocales: ['bn_BD', 'en_BD'] as const,
  defaultLanguage: 'bn' as const,
  titleTemplate: '%s | বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স',
  defaultTitle: 'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স — আপনার মাপে, আপনার পছন্দে',
  defaultDescription:
    'মাদানী নগর, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ — কাস্টম পাঞ্জাবি, জুব্বা, পায়জামা, কোট, কোটি, ব্লেজার, ফরমাল ড্রেস ও রেডিমেড পোশাকের বেসপোক টেইলারিং।',
  logoPath: '/assets/brand/logo.svg',
  defaultOgImage: '/assets/og/og-default.jpg',
  ogImages: {
    home: '/assets/og/og-home.jpg',
    readymade: '/assets/og/og-readymade.jpg',
    customTailoring: '/assets/og/og-custom-tailoring.jpg',
    fabrics: '/assets/og/og-fabrics.jpg',
    gallery: '/assets/og/og-gallery.jpg',
    default: '/assets/og/og-default.jpg',
  },
  ogWidth: 1200,
  ogHeight: 630,
  verifiedAreaBn: BRAND_DIRECTORY.verifiedAreaBn,
  verifiedAreaEn: 'Madani Nagar, Ward 3, Narayanganj City Corporation, Siddhirganj, Narayanganj',
  localityBn: 'মাদানী নগর, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ',
  localityEn: 'Siddhirganj, Narayanganj',
  regionEn: 'Dhaka Division',
  countryCode: 'BD',
  /** Unverified / optional channels remain null until owner supplies verified values */
  email: (process.env.NEXT_PUBLIC_BUSINESS_EMAIL || '').trim() || null,
  phone: (process.env.NEXT_PUBLIC_BUSINESS_PHONE || '').trim() || null,
  whatsappUrl: (process.env.NEXT_PUBLIC_SOCIAL_WHATSAPP_URL || '').trim() || null,
  facebookUrl: (process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK_URL || '').trim() || null,
  facebookPendingId: BRAND_DIRECTORY.facebookPageId,
  instagramUrl: (process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM_URL || '').trim() || null,
  linkedinUrl: (process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN_URL || '').trim() || null,
  openingHours: null as string | null,
  geo: null as { latitude: number; longitude: number } | null,
  googleMapsUrl: (process.env.NEXT_PUBLIC_GOOGLE_MAPS_URL || '').trim() || null,
  branches: BRAND_DIRECTORY.branches.map<SeoBranchLocation>((b) => ({
    id: b.id,
    nameBn: b.labelBn,
    addressBn: b.addressBn,
    phonesBn: b.hotlinesBn,
    verified: false,
    openingHours: null,
    geo: null,
    googleMapsUrl: null,
  })),
  analytics: {
    gscVerification: (process.env.NEXT_PUBLIC_GSC_VERIFICATION || '').trim() || null,
    gaMeasurementId: (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '').trim() || null,
    gtmId: (process.env.NEXT_PUBLIC_GTM_ID || '').trim() || null,
  },
} as const;

export function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_URL}${normalized}`;
}

export function getCanonicalPath(path: string): string {
  const clean = path.split('?')[0].split('#')[0].trim() || '/';
  return clean.startsWith('/') ? clean : `/${clean}`;
}
