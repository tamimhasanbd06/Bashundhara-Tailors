import { HomePage } from '../views/HomePage';
import { buildPageMetadata } from '../lib/seo';
import { SEO_CONFIG } from '../lib/seoConfig';

export const metadata = buildPageMetadata({
  title: SEO_CONFIG.defaultTitle,
  description:
    'মাদানী নগর, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ — কাস্টম পাঞ্জাবি, জুব্বা, পায়জামা, কোট, কোটি, ব্লেজার, ফরমাল ড্রেস ও রেডিমেড পোশাকের বেসপোক টেইলারিং।',
  path: '/',
  ogImage: SEO_CONFIG.ogImages.home,
  ogImageAlt: 'Bashundhara Fabrics & Tailors — Custom Tailoring & Readymade Menswear',
});

export default function Page() {
  return (
    <>
      <link
        rel="preload"
        as="image"
        type="image/webp"
        href="/assets/optimized/hero-banner-768.webp"
        media="(max-width: 767px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        type="image/webp"
        href="/assets/optimized/hero-banner-1440.webp"
        media="(min-width: 768px)"
        fetchPriority="high"
      />
      <HomePage />
    </>
  );
}
