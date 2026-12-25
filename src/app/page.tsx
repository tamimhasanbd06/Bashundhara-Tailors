import { HomePage } from '../views/HomePage';
import { buildPageMetadata } from '../lib/seo';

export const metadata = buildPageMetadata({
  title: 'বসুন্ধরা টেইলার্স • আপনার মাপে, আপনার পছন্দে',
  description: 'কাস্টম পাঞ্জাবি, জুব্বা, পায়জামা, শেরওয়ানি, কোটি ও ফর্মাল পোশাক তৈরির বাংলা-প্রধান টেইলারিং প্ল্যাটফর্ম।',
  path: '/',
});

export default function Page() {
  return <HomePage />;
}
