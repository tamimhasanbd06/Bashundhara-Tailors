import { CheckoutPage } from '../../views/CheckoutPages';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'অর্ডার অনুরোধ (চেকআউট)',
  description: 'ডেলিভারি পদ্ধতি, তারিখ ও যোগাযোগের তথ্য যাচাই করে কাস্টম অর্ডারের অনুরোধ পাঠান।',
  path: '/checkout',
  noIndex: true,
});

export default function Page() {
  return <CheckoutPage />;
}
