import { ContactPage } from '../../views/InfoPages';
import { JsonLd } from '../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '../../lib/seo';
import { SEO_CONFIG } from '../../lib/seoConfig';

const TITLE = 'যোগাযোগ ও অবস্থান';

export const metadata = buildPageMetadata({
  title: TITLE,
  description:
    'মাদানী নগর, নারায়ণগঞ্জ সিটি কর্পোরেশনের ৩ নম্বর ওয়ার্ড, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ — বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্সের যোগাযোগ ও তালিকাভুক্ত শাখা তথ্য।',
  path: '/contact',
  ogImage: SEO_CONFIG.ogImages.default,
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'হোম', path: '/' },
          { name: TITLE, path: '/contact' },
        ])}
      />
      <ContactPage />
    </>
  );
}
