import { AboutPage } from '../../views/InfoPages';
import { JsonLd } from '../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '../../lib/seo';
import { SEO_CONFIG } from '../../lib/seoConfig';

const TITLE = 'আমাদের সম্পর্কে';

export const metadata = buildPageMetadata({
  title: TITLE,
  description:
    'মাদানী নগর, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ — বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্সের ঐতিহ্য, কারিগরি দক্ষতা ও কাস্টম টেইলারিং সেবার পরিচিতি।',
  path: '/about',
  ogImage: SEO_CONFIG.ogImages.default,
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'হোম', path: '/' },
          { name: TITLE, path: '/about' },
        ])}
      />
      <AboutPage />
    </>
  );
}
