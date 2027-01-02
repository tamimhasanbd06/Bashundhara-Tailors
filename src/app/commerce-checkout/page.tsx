import { CommerceCheckoutSection } from '../../components/commerce/CommerceCheckoutSection';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'চেকআউট',
  description: 'রেডিমেড পোশাক ও কাস্টম টেইলারিং অর্ডারের নিরাপদ চেকআউট ও নিশ্চিতকরণ।',
  path: '/commerce-checkout',
  noIndex: true,
});

export default function CommerceCheckoutPage() {
  return <CommerceCheckoutSection />;
}
