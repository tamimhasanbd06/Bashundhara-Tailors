import { CustomTailoringConfigurator } from '../../components/commerce/CustomTailoringConfigurator';
import { JsonLd } from '../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '../../lib/seo';
import { SEO_CONFIG } from '../../lib/seoConfig';

const TITLE = 'কাস্টম টেইলারিং কনফিগারেটর';

export const metadata = buildPageMetadata({
  title: TITLE,
  description:
    'দেশ ও কাপড় বাছাই, মানানসই পোশাক নির্বাচন, ডিজাইন কাস্টমাইজেশন, ব্যক্তিগত বা শোরুম মাপ এবং অর্ডার সারাংশসহ ৭ ধাপের কাস্টম টেইলারিং।',
  path: '/custom-tailoring',
  ogImage: SEO_CONFIG.ogImages.customTailoring,
  ogImageAlt: 'Bashundhara Fabrics & Tailors — 7-Step Custom Tailoring Studio',
});

export default function CustomTailoringPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'হোম', path: '/' },
          { name: TITLE, path: '/custom-tailoring' },
        ])}
      />
      <CustomTailoringConfigurator />
    </>
  );
}
