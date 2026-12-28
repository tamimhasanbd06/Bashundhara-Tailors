import { ReadymadeCatalogSection } from '../../components/commerce/ReadymadeCatalogSection';
import { buildPageMetadata } from '../../lib/seo';

export const metadata = buildPageMetadata({
  title: 'রেডিমেড পোশাক সংগ্রহ',
  description:
    'পাঞ্জাবি, জুব্বা, কোটি, ফরমাল শার্ট, প্যান্ট, স্যুট ও শেরওয়ানির ইউনিক ডিজাইন, রঙ ও সাইজ ভ্যারিয়েন্টসহ রেডিমেড সংগ্রহ।',
  path: '/readymade',
});

export default function ReadymadePage() {
  return <ReadymadeCatalogSection />;
}
