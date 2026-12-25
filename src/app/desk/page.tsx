import { DeskPage } from '../../views/DeskPage';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'দপ্তর ও কর্মী ডেস্ক',
  description: 'বসুন্ধরা টেইলার্সের সমন্বিত অর্ডার, মাপ যাচাই, হেফাজত ও রোল ব্যবস্থাপনা ডেস্ক (RBAC সুরক্ষিত)।',
  path: '/desk',
  noIndex: true,
});

export default function Page() {
  return <DeskPage />;
}
