import { GalleryPage } from '../../views/GalleryPage';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'গ্যালারি ও কাপড়ের সংগ্রহ',
  description: 'পাঞ্জাবি, জুব্বা, পায়জামা, ফর্মাল পোশাক, ২৮টি নতুন কাপড়ের বুনন ও কর্মশালার নমুনা গ্যালারি।',
  path: '/gallery',
  ogImage: '/assets/fabrics/26-editorial-velvet-brocade.jpg',
});

export default function Page() {
  return <GalleryPage />;
}
