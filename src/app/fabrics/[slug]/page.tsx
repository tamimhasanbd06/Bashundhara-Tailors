import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FabricDetailSection } from '../../../components/catalog/FabricDetailSection';
import { JsonLd } from '../../../components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata, buildProductJsonLd } from '../../../lib/seo';
import { SEO_CONFIG } from '../../../lib/seoConfig';
import { findFabricBySlugForSeo } from '../../../lib/seoCatalog';

export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const fabric = findFabricBySlugForSeo(decoded);

  if (!fabric) {
    return buildPageMetadata({
      title: 'কাপড়ের বিস্তারিত বিবরণ',
      description: 'উৎস দেশ, বুনন, GSM, প্রস্থ, রঙের শেড ও মানানসই পোশাকসহ কাপড়ের বিবরণ।',
      path: `/fabrics/${encodeURIComponent(decoded)}`,
      ogImage: SEO_CONFIG.ogImages.fabrics,
      noIndex: true,
    });
  }

  const description =
    fabric.description_bn ||
    fabric.description_en ||
    `${fabric.name_bn} — উৎস দেশ, বুনন, রঙের শেড ও মানানসই পোশাকের বিবরণ।`;

  return buildPageMetadata({
    title: fabric.name_bn,
    description,
    path: `/fabrics/${encodeURIComponent(fabric.slug)}`,
    ogImage: fabric.image_url || SEO_CONFIG.ogImages.fabrics,
    ogImageAlt: `${fabric.name_bn} — ${fabric.name_en}`,
    keywords: [fabric.name_bn, fabric.name_en, fabric.origin_country || ''].filter(Boolean),
  });
}

export default async function FabricDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const fabric = findFabricBySlugForSeo(decoded);
  if (!fabric) {
    notFound();
  }

  return (
    <>
      <JsonLd
          data={[
            buildBreadcrumbJsonLd([
              { name: 'হোম', path: '/' },
              { name: 'কাপড়', path: '/fabrics' },
              { name: fabric.name_bn, path: `/fabrics/${encodeURIComponent(fabric.slug)}` },
            ]),
            buildProductJsonLd({
              name: fabric.name_bn,
              description: fabric.description_bn || fabric.description_en || fabric.name_en,
              path: `/fabrics/${encodeURIComponent(fabric.slug)}`,
              image: fabric.image_url,
              category: 'Tailoring Fabric',
              sku: fabric.id,
            }),
          ]}
        />
      <FabricDetailSection slug={decoded} />
    </>
  );
}
