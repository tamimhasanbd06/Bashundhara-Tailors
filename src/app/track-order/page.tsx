import { TrackOrderPage } from '../../views/CheckoutPages';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'অর্ডার ট্র্যাক করুন',
  description: 'অর্ডার নম্বর ও মোবাইল নম্বর দিয়ে আপনার পোশাক তৈরির সর্বশেষ অবস্থা জানুন।',
  path: '/track-order',
  noIndex: true,
});

export default function Page() {
  return <TrackOrderPage />;
}
