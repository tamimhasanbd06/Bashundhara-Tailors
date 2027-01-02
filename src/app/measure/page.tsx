import { MeasurePage } from '../../views/CustomOrderPages';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'মাপ জমা ও নির্দেশনা',
  description: 'ইঞ্চি বা সেন্টিমিটার এককে নিজের মাপ নিরাপদে জমা দিন অথবা দোকানে এসে মাপ যাচাই করুন।',
  path: '/measure',
  noIndex: true,
});

export default function Page() {
  return <MeasurePage />;
}
