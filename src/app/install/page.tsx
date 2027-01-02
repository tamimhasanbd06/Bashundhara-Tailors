import { InstallPageSection } from '../../components/pwa/InstallPageSection';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'অ্যাপ ইনস্টল করুন',
  description:
    'Android, iPhone (Safari) এবং ডেস্কটপে বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স ওয়েব অ্যাপ ইনস্টল করার নির্দেশিকা।',
  path: '/install',
});

export default function InstallPage() {
  return <InstallPageSection />;
}
