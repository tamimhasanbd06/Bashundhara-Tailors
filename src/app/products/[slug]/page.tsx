import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { INITIAL_DEMO_SEED } from '../../../data/seed';
import { JsonLd } from '../../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata, buildProductJsonLd } from '../../../lib/seo';
import { SEO_CONFIG } from '../../../lib/seoConfig';
import { ProductDetailPage } from '../../../views/CatalogPages';

export const dynamicParams = true;

export function generateStaticParams() {
  return INITIAL_DEMO_SEED.products
    .filter((p) => p.published)
    .map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const product = INITIAL_DEMO_SEED.products.find((p) => p.slug === decoded);

  if (!product) {
    return buildPageMetadata({
      title: 'পোশাকের বিস্তারিত',
      description: 'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্সের কাস্টম পোশাকের বিবরণ ও মাপের নির্দেশিকা।',
      path: `/products/${encodeURIComponent(decoded)}`,
      ogImage: SEO_CONFIG.ogImages.readymade,
      noIndex: true,
    });
  }

  return buildPageMetadata({
    title: product.nameBn,
    description: `${product.nameBn} — ${product.descriptionBn}`,
    path: `/products/${encodeURIComponent(product.slug)}`,
    ogImage: product.imageSrc || SEO_CONFIG.ogImages.readymade,
    ogImageAlt: product.nameBn,
  });
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const product = INITIAL_DEMO_SEED.products.find((p) => p.slug === decoded && p.published);
  if (!product) {
    notFound();
  }

  return (
    <>
      <JsonLd
          data={[
            buildBreadcrumbJsonLd([
              { name: 'হোম', path: '/' },
              { name: 'পোশাক', path: '/products' },
              { name: product.nameBn, path: `/products/${encodeURIComponent(product.slug)}` },
            ]),
            buildProductJsonLd({
              name: product.nameBn,
              description: product.descriptionBn,
              path: `/products/${encodeURIComponent(product.slug)}`,
              image: product.imageSrc,
              sku: product.id,
            }),
          ]}
        />
      <ProductDetailPage slug={decoded} />
    </>
  );
}
