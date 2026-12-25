import { AccountPage } from '../../views/AccountPage';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'আমার অ্যাকাউন্ট (কাস্টমার ড্যাশবোর্ড)',
  description: 'নিজস্ব অর্ডার, মাপের খাতা, ঠিকানা ও প্রিন্টযোগ্য অর্থ রসিদ পরিচালনা করুন।',
  path: '/account',
  noIndex: true,
});

export default function Page() {
  return <AccountPage />;
}
