import { CartPage } from '../../views/CheckoutPages';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'অর্ডার ব্যাগ',
  description: 'নির্বাচিত কাস্টম পোশাক, কাপড় ও আনুমানিক মজুরির তালিকা দেখুন।',
  path: '/cart',
  noIndex: true,
});

export default function Page() {
  return <CartPage />;
}
