import { PolicyPage } from '../../views/InfoPages';
import { JsonLd } from '../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'শর্তাবলি',
  description: 'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্সের কাস্টম অর্ডার, দাম নিশ্চিতকরণ ও নিজের কাপড় হেফাজতের শর্তাবলি।',
  path: '/terms',
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'হোম', path: '/' },
          { name: 'শর্তাবলি', path: '/terms' },
        ])}
      />
      <PolicyPage slug="terms" />
    </>
  );
}
