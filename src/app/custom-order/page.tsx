import { CustomOrderPage } from '../../views/CustomOrderPages';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'নিজের মাপে কাস্টম অর্ডার',
  description: 'পোশাকের ধরন, কাপড় ও নকশা বাছাই করে অনলাইনে বা দোকানে এসে মাপ দিয়ে কাস্টম অর্ডার করুন।',
  path: '/custom-order',
  noIndex: true,
});

export default function Page() {
  return <CustomOrderPage />;
}
