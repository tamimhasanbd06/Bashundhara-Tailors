import { AdminDashboardSection } from '../../components/admin/AdminDashboardSection';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'অ্যাডমিন ড্যাশবোর্ড',
  description: 'বসুন্ধরা টেইলার্সের অ্যাডমিন প্যানেল — কাস্টমার, এমপ্লয়ি, অর্ডার, রোল, হেফাজত, রিপোর্ট ও সেটিংস ব্যবস্থাপনা (ডেমো)।',
  path: '/admin',
  noIndex: true,
});

export default function Page() {
  return <AdminDashboardSection />;
}
