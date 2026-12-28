import type { Metadata } from 'next';
import { ReadymadeDetailSection } from '../../../components/commerce/ReadymadeDetailSection';
import { buildPageMetadata } from '../../../lib/seo';

export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return buildPageMetadata({
    title: 'রেডিমেড পোশাকের বিস্তারিত',
    description: 'রঙ, সাইজ, লাইভ স্টক, SKU ও সাইজ গাইডসহ রেডিমেড পোশাকের বিবরণ।',
    path: `/readymade/${encodeURIComponent(slug)}`,
  });
}

export default async function ReadymadeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ReadymadeDetailSection slug={decodeURIComponent(slug)} />;
}
