import type { Metadata } from 'next';
import { INITIAL_DEMO_SEED } from '../../../data/seed';
import { buildPageMetadata } from '../../../lib/seo';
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
      description: 'বসুন্ধরা টেইলার্সের কাস্টম পোশাকের বিবরণ ও মাপের নির্দেশিকা।',
      path: `/products/${decoded}`,
    });
  }
  return buildPageMetadata({
    title: product.nameBn,
    description: `${product.nameBn} — ${product.descriptionBn}`,
    path: `/products/${product.slug}`,
    ogImage: product.imageSrc || '/assets/fabrics/25-editorial-jamdani-emerald.jpg',
  });
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductDetailPage slug={decodeURIComponent(slug)} />;
}
