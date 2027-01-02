import { ReadymadeCatalogSection } from '../../components/commerce/ReadymadeCatalogSection';
import { JsonLd } from '../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd, buildPageMetadata } from '../../lib/seo';
import { SEO_CONFIG } from '../../lib/seoConfig';
import { getPublicReadymadeForSeo } from '../../lib/seoCatalog';

const TITLE = 'রেডিমেড পোশাক সংগ্রহ';
const DESC =
  'পাঞ্জাবি, জুব্বা, কোটি, ফরমাল শার্ট, প্যান্ট, স্যুট ও শেরওয়ানির ইউনিক ডিজাইন, রঙ ও সাইজ ভ্যারিয়েন্টসহ রেডিমেড পোশাকের সংগ্রহ।';

export const metadata = buildPageMetadata({
  title: TITLE,
  description: DESC,
  path: '/readymade',
  ogImage: SEO_CONFIG.ogImages.readymade,
  ogImageAlt: 'Bashundhara Fabrics & Tailors — Readymade Menswear Collection',
});

export default function ReadymadePage() {
  const products = getPublicReadymadeForSeo();
  return (
    <>
      <JsonLd
        data={[
          buildBreadcrumbJsonLd([
            { name: 'হোম', path: '/' },
            { name: TITLE, path: '/readymade' },
          ]),
          buildCollectionPageJsonLd({
            name: TITLE,
            description: DESC,
            path: '/readymade',
            items: products.slice(0, 12).map((p) => ({
              name: p.name_bn,
              path: `/readymade/${encodeURIComponent(p.slug)}`,
            })),
          }),
        ]}
      />
      <ReadymadeCatalogSection />
    </>
  );
}
