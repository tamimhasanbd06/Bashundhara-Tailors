import { FabricsPage } from '../../views/CatalogPages';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'কাপড়ের ক্যাটালগ',
  description: 'সুতি, লিনেন, সিল্ক, ভেলভেট, জ্যাকার্ড, ডেনিম ও জামদানি-অনুপ্রাণিত কাপড়ের সংগ্রহ ও প্রতি গজের দর।',
  path: '/fabrics',
  ogImage: '/assets/fabrics/27-editorial-linen-silk.jpg',
});

export default function Page() {
  return <FabricsPage />;
}
