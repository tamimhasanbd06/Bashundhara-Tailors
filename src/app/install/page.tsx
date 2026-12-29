import type { Metadata } from 'next';
import { InstallPageSection } from '../../components/pwa/InstallPageSection';

export const metadata: Metadata = {
  title: 'অ্যাপ ইনস্টল করুন',
  description:
    'Android, iPhone (Safari) এবং ডেস্কটপে বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স ওয়েব অ্যাপ ইনস্টল করার নির্দেশিকা।',
};

export default function InstallPage() {
  return <InstallPageSection />;
}
