import { LoginPage } from '../../../views/LoginPage';
import { buildPageMetadata } from '../../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'কাস্টমার লগইন',
  description: 'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স — কাস্টমার পোর্টালে প্রবেশ করুন।',
  path: '/login/customer',
  noIndex: true,
});

export default function Page() {
  return <LoginPage defaultRoleGroup="customer" />;
}
