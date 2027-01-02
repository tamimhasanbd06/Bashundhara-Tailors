import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ReadymadeDetailSection } from '../../../components/commerce/ReadymadeDetailSection';
import { JsonLd } from '../../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata, buildProductJsonLd } from '../../../lib/seo';
import { SEO_CONFIG } from '../../../lib/seoConfig';
import { findReadymadeBySlugForSeo } from '../../../lib/seoCatalog';

export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const product = findReadymadeBySlugForSeo(decoded);

  if (!product) {
    return buildPageMetadata({
      title: 'পোশাকের বিস্তারিত',
      description: 'রঙ, সাইজ ও মাপের নির্দেশিকাসহ রেডিমেড পোশাকের বিবরণ।',
      path: `/readymade/${encodeURIComponent(decoded)}`,
      ogImage: SEO_CONFIG.ogImages.readymade,
      noIndex: true,
    });
  }

  const description =
    product.short_desc_bn ||
    product.short_desc_en ||
    `${product.name_bn} — রঙ, সাইজ ও মাপের নির্দেশিকাসহ বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্সের রেডিমেড সংগ্রহ।`;

  return buildPageMetadata({
    title: product.name_bn,
    description,
    path: `/readymade/${encodeURIComponent(product.slug)}`,
    ogImage: product.image_url || SEO_CONFIG.ogImages.readymade,
    ogImageAlt: `${product.name_bn} — ${product.name_en}`,
    keywords: [product.name_bn, product.name_en],
  });
}

export default async function ReadymadeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const product = findReadymadeBySlugForSeo(decoded);
  if (!product) {
    notFound();
  }

  return (
    <>
      <JsonLd
          data={[
            buildBreadcrumbJsonLd([
              { name: 'হোম', path: '/' },
              { name: 'রেডিমেড', path: '/readymade' },
              { name: product.name_bn, path: `/readymade/${encodeURIComponent(product.slug)}` },
            ]),
            buildProductJsonLd({
              name: product.name_bn,
              description:
                product.short_desc_bn ||
                product.short_desc_en ||
                product.name_en,
              path: `/readymade/${encodeURIComponent(product.slug)}`,
              image: product.image_url,
              sku: product.id,
            }),
          ]}
        />
      <ReadymadeDetailSection slug={decoded} />
    </>
  );
}
