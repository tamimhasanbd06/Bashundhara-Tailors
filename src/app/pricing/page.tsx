import { PricingPage } from '../../views/CatalogPages';
import { JsonLd } from '../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'সেবা ও মজুরির তালিকা',
  description: 'পাঞ্জাবি, জুব্বা, পায়জামা, শেরওয়ানি ও স্যুটের সেলাই মজুরি এবং আনুমানিক খরচের হিসাব।',
  path: '/pricing',
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'হোম', path: '/' },
          { name: 'সেবা ও মজুরির তালিকা', path: '/pricing' },
        ])}
      />
      <PricingPage />
    </>
  );
}
