'use client';

import dynamic from 'next/dynamic';

const SectionFallback = () => (
  <div className="min-h-[1120px] max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 md:py-12 space-y-10">
    <div className="h-12 w-72 rounded-[10px] bg-sand/60 animate-pulse" />
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 xl:gap-6">
      <div className="h-72 rounded-[14px] bg-sand/45 animate-pulse" />
      <div className="h-72 rounded-[14px] bg-sand/45 animate-pulse" />
      <div className="h-72 rounded-[14px] bg-sand/45 animate-pulse" />
      <div className="h-72 rounded-[14px] bg-sand/45 animate-pulse" />
    </div>
  </div>
);

const ProductsPageSection = dynamic(
  () => import('../components/catalog/ProductsPageSection').then((m) => m.ProductsPageSection),
  { loading: SectionFallback },
);
const ProductDetailPageSection = dynamic(
  () =>
    import('../components/catalog/ProductDetailPageSection').then(
      (m) => m.ProductDetailPageSection,
    ),
  { loading: SectionFallback },
);
const FabricsPageSection = dynamic(
  () => import('../components/catalog/FabricsPageSection').then((m) => m.FabricsPageSection),
  { loading: SectionFallback },
);
const PricingPageSection = dynamic(
  () => import('../components/catalog/PricingPageSection').then((m) => m.PricingPageSection),
  { loading: SectionFallback },
);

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
