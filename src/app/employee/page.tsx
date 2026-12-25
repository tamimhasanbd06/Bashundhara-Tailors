import { EmployeeDashboardSection } from '../../components/employee/EmployeeDashboardSection';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'এমপ্লয়ি ড্যাশবোর্ড',
  description: 'বসুন্ধরা টেইলার্সের কর্মী ওয়ার্কস্পেস — পিসভিত্তিক কাজ, মাপ যাচাই, হেফাজত কাপড় ট্যাগিং ও কার্যপত্র প্রিন্ট (ডেমো)।',
  path: '/employee',
  noIndex: true,
});

export default function Page() {
  return <EmployeeDashboardSection />;
}
