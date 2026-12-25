import { ConfirmationPage } from '../../views/CheckoutPages';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'অর্ডার অনুরোধ নিশ্চিতকরণ',
  description: 'আপনার কাস্টম অর্ডারের অনুরোধ সফলভাবে গ্রহণ করা হয়েছে।',
  path: '/confirmation',
  noIndex: true,
});

export default function Page() {
  return <ConfirmationPage />;
}
