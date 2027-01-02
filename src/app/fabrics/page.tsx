import { FabricsPage } from '../../views/CatalogPages';
import { JsonLd } from '../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd, buildPageMetadata } from '../../lib/seo';
import { SEO_CONFIG } from '../../lib/seoConfig';
import { getPublicFabricsForSeo } from '../../lib/seoCatalog';

const TITLE = 'কাপড়ের ক্যাটালগ';
const DESC =
  'সুতি, লিনেন, সিল্ক, ভেলভেট, জ্যাকার্ড, ডেনিম ও জামদানি-অনুপ্রাণিত কাপড়ের সংগ্রহ, উৎস দেশ ও রঙের শেড।';

export const metadata = buildPageMetadata({
  title: TITLE,
  description: DESC,
  path: '/fabrics',
  ogImage: SEO_CONFIG.ogImages.fabrics,
  ogImageAlt: 'Bashundhara Fabrics & Tailors — Heritage & Imported Fabric Library',
});

export default function Page() {
  const fabrics = getPublicFabricsForSeo();
  return (
    <>
      <JsonLd
        data={[
          buildBreadcrumbJsonLd([
            { name: 'হোম', path: '/' },
            { name: TITLE, path: '/fabrics' },
          ]),
          buildCollectionPageJsonLd({
            name: TITLE,
            description: DESC,
            path: '/fabrics',
            items: fabrics.map((f) => ({
              name: f.name_bn,
              path: `/fabrics/${encodeURIComponent(f.slug)}`,
            })),
          }),
        ]}
      />
      <FabricsPage />
    </>
  );
}
