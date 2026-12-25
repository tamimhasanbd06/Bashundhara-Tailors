import { PolicyPage } from '../../views/InfoPages';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'ফেরত ও সংশোধন নীতি',
  description: 'কাটিংয়ের আগে ও পরে নকশা পরিবর্তন, ফিটিং সংশোধন ও অল্টারেশন নীতি।',
  path: '/return-policy',
});

export default function Page() {
  return <PolicyPage slug="return-policy" />;
}
