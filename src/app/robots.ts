import type { MetadataRoute } from 'next';
import { ALLOW_SEARCH_INDEXING, SITE_URL } from '../lib/seoConfig';

/**
 * Robots.txt policy with explicit owner-approved indexing gate.
 * - While ALLOW_SEARCH_INDEXING is false (localhost, previews, staging, demo), disallows all crawling.
 * - When enabled in verified production, allows public pages while blocking private/transactional/API routes.
 * Note: robots.txt is NOT a security boundary; server-side auth & RBAC enforce access control.
 */
export default function robots(): MetadataRoute.Robots {
  if (!ALLOW_SEARCH_INDEXING) {
    return {
      rules: [{ userAgent: '*', disallow: '/' }],
      sitemap: `${SITE_URL}/sitemap.xml`,
    };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/login',
          '/login/',
          '/account',
          '/admin',
          '/employee',
          '/desk',
          '/cart',
          '/checkout',
          '/commerce-checkout',
          '/confirmation',
          '/track-order',
          '/custom-order',
          '/measure',
          '/offline',
          '/forbidden',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
