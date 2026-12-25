'use client';

import { FabricsPageSection } from '../components/catalog/FabricsPageSection';
import { PricingPageSection } from '../components/catalog/PricingPageSection';
import { ProductDetailPageSection } from '../components/catalog/ProductDetailPageSection';
import { ProductsPageSection } from '../components/catalog/ProductsPageSection';

export function ProductsPage() {
  return <ProductsPageSection />;
}

export function ProductDetailPage({ slug }: { slug: string }) {
  return <ProductDetailPageSection slug={slug} />;
}

export function FabricsPage() {
  return <FabricsPageSection />;
}

export function PricingPage() {
  return <PricingPageSection />;
}
