import { LoginPage } from '../../views/LoginPage';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'প্রবেশ করুন (লগইন)',
  description: 'অ্যাডমিন, এমপ্লয়ি অথবা কাস্টমার ড্যাশবোর্ডে প্রবেশ করুন (ডেমো সংস্করণ)।',
  path: '/login',
  noIndex: true,
});

export default function Page() {
  return <LoginPage />;
}
