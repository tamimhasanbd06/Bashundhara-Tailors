import { FaqPage } from '../../views/InfoPages';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'সাধারণ প্রশ্নোত্তর (FAQ)',
  description: 'মাপ দেওয়া, নিজের কাপড়, অর্ডার প্রক্রিয়া, মজুরি ও ডেলিভারি সংক্রান্ত সাধারণ প্রশ্নের উত্তর।',
  path: '/faq',
});

export default function Page() {
  return <FaqPage />;
}
