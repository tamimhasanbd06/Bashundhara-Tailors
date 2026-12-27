import { LoginPage } from '../../../views/LoginPage';
import { buildPageMetadata } from '../../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'এমপ্লয়ী লগইন',
  description: 'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স — এমপ্লয়ী অপারেশনস প্যানেলে প্রবেশ করুন।',
  path: '/login/employee',
  noIndex: true,
});

export default function Page() {
  return <LoginPage defaultRoleGroup="employee" />;
}
