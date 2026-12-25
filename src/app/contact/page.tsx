import { ContactPage } from '../../views/InfoPages';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'যোগাযোগ ও শাখাসমূহ',
  description: 'বাসাবো, মাদারটেক ও বনশ্রী শাখার হটলাইন নম্বর ও সরাসরি যোগাযোগের তথ্য।',
  path: '/contact',
});

export default function Page() {
  return <ContactPage />;
}
