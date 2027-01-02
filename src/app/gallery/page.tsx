import { GalleryPage } from '../../views/GalleryPage';
import { JsonLd } from '../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '../../lib/seo';
import { SEO_CONFIG } from '../../lib/seoConfig';

const TITLE = 'গ্যালারি ও কাপড়ের সংগ্রহ';

export const metadata = buildPageMetadata({
  title: TITLE,
  description:
    'পাঞ্জাবি, জুব্বা, পায়জামা, ফর্মাল পোশাক, কাপড়ের বুনন ও মাদানী নগর ওয়ার্কশপের নমুনা গ্যালারি।',
  path: '/gallery',
  ogImage: SEO_CONFIG.ogImages.gallery,
  ogImageAlt: 'Bashundhara Fabrics & Tailors — Lookbook & Workshop Gallery',
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'হোম', path: '/' },
          { name: TITLE, path: '/gallery' },
        ])}
      />
      <GalleryPage />
    </>
  );
}
