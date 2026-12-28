import { CustomTailoringConfigurator } from '../../components/commerce/CustomTailoringConfigurator';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'কাস্টম টেইলারিং কনফিগারেটর',
  description:
    'দেশ ও কাপড় বাছাই, মানানসই পোশাক নির্বাচন, ডিজাইন কাস্টমাইজেশন, মাপ সংরক্ষণ এবং সরাসরি চেকআউটসহ ৭ ধাপের কাস্টম টেইলারিং।',
  path: '/custom-tailoring',
});

export default function CustomTailoringPage() {
  return <CustomTailoringConfigurator />;
}
