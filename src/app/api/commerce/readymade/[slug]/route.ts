import { NextRequest, NextResponse } from 'next/server';
import { getReadymadeProductDetailBySlug } from '../../../../../server/commerceDb';
import { CorruptedDataError } from '../../../../../server/jsonDb';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const cleanSlug = slug.trim().toLowerCase();
    if (!cleanSlug || cleanSlug.length > 120 || !/^[a-z0-9-]+$/.test(cleanSlug)) {
      return NextResponse.json({ error: 'Invalid product identifier' }, { status: 400 });
    }
    const detail = await getReadymadeProductDetailBySlug(cleanSlug);
    if (!detail) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    return NextResponse.json(detail);
  } catch (err) {
    if (err instanceof CorruptedDataError) {
      return NextResponse.json({ error: 'Storage integrity error' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Failed to load product detail' }, { status: 500 });
  }
}
