import { PolicyPage } from '../../views/InfoPages';
import { JsonLd } from '../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'ফেরত ও সংশোধন নীতি',
  description: 'কাটিংয়ের আগে ও পরে নকশা পরিবর্তন, ফিটিং সংশোধন ও অল্টারেশন নীতি।',
  path: '/return-policy',
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'হোম', path: '/' },
          { name: 'ফেরত ও সংশোধন নীতি', path: '/return-policy' },
        ])}
      />
      <PolicyPage slug="return-policy" />
    </>
  );
}
