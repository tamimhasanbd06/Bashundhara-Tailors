import type { Metadata } from 'next';
import { OfflinePageSection } from '../../components/pwa/OfflinePageSection';

export const metadata: Metadata = {
  title: 'অফলাইন',
  description: 'ইন্টারনেট সংযোগ বিচ্ছিন্ন অবস্থায় বসুন্ধরা টেইলার্সের অফলাইন সহায়তা পেজ।',
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return <OfflinePageSection />;
}
