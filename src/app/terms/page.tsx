import { PolicyPage } from '../../views/InfoPages';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'শর্তাবলি',
  description: 'বসুন্ধরা টেইলার্সের কাস্টম অর্ডার, দাম নিশ্চিতকরণ ও নিজের কাপড় হেফাজতের শর্তাবলি।',
  path: '/terms',
});

export default function Page() {
  return <PolicyPage slug="terms" />;
}
