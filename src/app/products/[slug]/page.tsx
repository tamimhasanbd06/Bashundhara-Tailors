import { INITIAL_DEMO_SEED } from '../../../data/seed';
import { ProductDetailPage } from '../../../views/CatalogPages';

export const dynamicParams = true;

export function generateStaticParams() {
  return INITIAL_DEMO_SEED.products
    .filter((p) => p.published)
    .map((p) => ({ slug: p.slug }));
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductDetailPage slug={decodeURIComponent(slug)} />;
}
