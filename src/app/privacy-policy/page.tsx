import { PolicyPage } from '../../views/InfoPages';
import { JsonLd } from '../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'গোপনীয়তা নীতি',
  description: 'গ্রাহকের নাম, মোবাইল নম্বর ও মাপের তথ্যের নিরাপত্তা ও গোপনীয়তা নীতি।',
  path: '/privacy-policy',
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'হোম', path: '/' },
          { name: 'গোপনীয়তা নীতি', path: '/privacy-policy' },
        ])}
      />
      <PolicyPage slug="privacy-policy" />
    </>
  );
}
