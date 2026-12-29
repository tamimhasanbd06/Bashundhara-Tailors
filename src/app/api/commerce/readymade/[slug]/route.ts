import { NextRequest, NextResponse } from 'next/server';
import { getReadymadeProductDetailBySlug } from '../../../../../server/commerceDb';
import { CorruptedDataError, getStorageMode } from '../../../../../server/jsonDb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const storageMode = getStorageMode();
  const cacheControl =
    storageMode === 'ephemeral_memory_demo'
      ? 'public, max-age=0, s-maxage=30, stale-while-revalidate=60'
      : 'no-store';
  try {
    const { slug } = await context.params;
    const cleanSlug = slug.trim().toLowerCase();
    if (!cleanSlug || cleanSlug.length > 120 || !/^[a-z0-9-]+$/.test(cleanSlug)) {
      return NextResponse.json({ error: 'Invalid product identifier' }, { status: 400 });
    }
    const detail = await getReadymadeProductDetailBySlug(cleanSlug);
    if (!detail) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return NextResponse.json(detail, {
      headers: {
        'Cache-Control': cacheControl,
        'X-BT-Storage-Mode': storageMode,
      },
    });
  } catch (err) {
    if (err instanceof CorruptedDataError) {
      return NextResponse.json(
        { error: 'Storage integrity error' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return NextResponse.json(
      { error: 'Failed to load product detail' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
