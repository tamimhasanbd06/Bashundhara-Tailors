import type { Metadata } from 'next';
import { FabricDetailSection } from '../../../components/catalog/FabricDetailSection';
import { buildPageMetadata } from '../../../lib/seo';

export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return buildPageMetadata({
    title: 'কাপড়ের বিস্তারিত বিবরণ',
    description:
      'উৎস দেশ, বুনন, GSM, প্রস্থ, রঙের শেড, লাইভ স্টক ও মানানসই পোশাকসহ কাস্টম টেইলারিং কাপড়ের পূর্ণাঙ্গ বিবরণ।',
    path: `/fabrics/${encodeURIComponent(slug)}`,
  });
}

export default async function FabricDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <FabricDetailSection slug={decodeURIComponent(slug)} />;
}
