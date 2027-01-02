'use client';

import dynamic from 'next/dynamic';

const SectionFallback = () => (
  <div
    aria-busy="true"
    data-testid="catalog-section-skeleton"
    className="min-h-screen max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-8 md:py-12 space-y-6"
  >
    <div className="space-y-2.5">
      <div className="h-4 w-28 rounded bg-sand/50 animate-pulse" />
      <div className="h-9 sm:h-10 w-64 sm:w-80 rounded-[10px] bg-sand/65 animate-pulse" />
      <div className="h-4 w-full max-w-xl rounded bg-sand/45 animate-pulse" />
    </div>
    <div className="flex flex-wrap gap-2.5">
      <div className="h-10 w-24 rounded-[10px] bg-sand/50 animate-pulse" />
      <div className="h-10 w-28 rounded-[10px] bg-sand/45 animate-pulse" />
      <div className="h-10 w-24 rounded-[10px] bg-sand/45 animate-pulse" />
    </div>
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 xl:gap-6">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="rounded-[13px] border border-line/60 bg-ivory-surface/70 overflow-hidden"
        >
          <div className="aspect-[4/3] w-full bg-sand/55 animate-pulse" />
          <div className="p-3 space-y-2">
            <div className="h-4 w-3/4 rounded bg-sand/55 animate-pulse" />
            <div className="h-3.5 w-1/2 rounded bg-sand/40 animate-pulse" />
            <div className="h-9 w-full rounded-[9px] bg-sand/50 animate-pulse mt-2" />
          </div>
        </div>
      ))}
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
