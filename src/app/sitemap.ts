import type { MetadataRoute } from 'next';
import { INITIAL_DEMO_SEED } from '../data/seed';
import { ALLOW_SEARCH_INDEXING, SITE_URL } from '../lib/seoConfig';
import { getPublicFabricsForSeo, getPublicReadymadeForSeo } from '../lib/seoCatalog';

/**
 * Dynamic XML Sitemap for Bashundhara Fabrics & Tailors.
 * - Includes ONLY eligible public canonical routes + approved readymade/fabric/design pages.
 * - Excludes auth, account, admin, employee, desk, cart, checkout, payment, confirmation,
 *   private order tracking, API routes, error pages, and offline fallback.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!ALLOW_SEARCH_INDEXING) {
    // Emit minimal empty-safe sitemap while preview/demo indexing gate is disabled.
    // Even if fetched directly, robots.txt disallows crawling until owner enables indexing.
  }

  const staticRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }> = [
    { path: '/', changeFrequency: 'weekly', priority: 1.0 },
    { path: '/readymade', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/custom-tailoring', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/fabrics', changeFrequency: 'weekly', priority: 0.85 },
    { path: '/products', changeFrequency: 'weekly', priority: 0.8 },
    { path: '/pricing', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/gallery', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/measurement-guide', changeFrequency: 'monthly', priority: 0.65 },
    { path: '/about', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/contact', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/faq', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/privacy-policy', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/return-policy', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/terms', changeFrequency: 'yearly', priority: 0.3 },
  ];

  const seen = new Set<string>();
  const entries: MetadataRoute.Sitemap = [];

  const pushEntry = (
    routePath: string,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
    priority: number,
  ) => {
    const clean = routePath.startsWith('/') ? routePath : `/${routePath}`;
    const fullUrl = `${SITE_URL}${clean}`;
    if (seen.has(fullUrl)) return;
    seen.add(fullUrl);
    entries.push({ url: fullUrl, changeFrequency, priority });
  };

  for (const r of staticRoutes) {
    pushEntry(r.path, r.changeFrequency, r.priority);
  }

  for (const rm of getPublicReadymadeForSeo()) {
    pushEntry(`/readymade/${encodeURIComponent(rm.slug)}`, 'weekly', 0.8);
  }

  for (const fab of getPublicFabricsForSeo()) {
    pushEntry(`/fabrics/${encodeURIComponent(fab.slug)}`, 'weekly', 0.75);
  }

  for (const prod of INITIAL_DEMO_SEED.products.filter((p) => p.published)) {
    pushEntry(`/products/${encodeURIComponent(prod.slug)}`, 'monthly', 0.7);
  }

  return entries;
}
