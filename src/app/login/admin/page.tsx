import { LoginPage } from '../../../views/LoginPage';
import { buildPageMetadata } from '../../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'অ্যাডমিন লগইন',
  description: 'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স — অ্যাডমিন ড্যাশবোর্ডে প্রবেশ করুন।',
  path: '/login/admin',
  noIndex: true,
});

export default function Page() {
  return <LoginPage defaultRoleGroup="admin" />;
}
