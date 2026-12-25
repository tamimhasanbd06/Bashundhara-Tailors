import { AboutPage } from '../../views/InfoPages';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'আমাদের সম্পর্কে',
  description: 'বসুন্ধরা টেইলার্সের ঐতিহ্য, কারিগরি দক্ষতা ও আমাদের ৩টি শাখার পরিচিতি।',
  path: '/about',
});

export default function Page() {
  return <AboutPage />;
}
