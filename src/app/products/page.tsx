import { ProductsPage } from '../../views/CatalogPages';
import { JsonLd } from '../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'সকল পোশাক ক্যাটালগ',
  description: 'পাঞ্জাবি, জুব্বা, পায়জামা, শেরওয়ানি, কোটি, কাবলি সেট, প্রিন্স কোট ও ফর্মাল স্যুটের কাস্টম সেলাই ক্যাটালগ।',
  path: '/products',
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'হোম', path: '/' },
          { name: 'সকল পোশাক ক্যাটালগ', path: '/products' },
        ])}
      />
      <ProductsPage />
    </>
  );
}
