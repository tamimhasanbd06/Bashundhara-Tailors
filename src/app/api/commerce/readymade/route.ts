import { NextRequest, NextResponse } from 'next/server';
import { getReadymadeProductCards, readRmVariants } from '../../../../server/commerceDb';
import { CorruptedDataError, getStorageMode } from '../../../../server/jsonDb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const storageMode = getStorageMode();
  const cacheControl =
    storageMode === 'ephemeral_memory_demo'
      ? 'public, max-age=0, s-maxage=30, stale-while-revalidate=60'
      : 'no-store';
  try {
    const category = req.nextUrl.searchParams.get('category') ?? undefined;
    const q = req.nextUrl.searchParams.get('q') ?? undefined;
    const includeVariants = req.nextUrl.searchParams.get('include_variants') === '1';
    const [data, variants] = await Promise.all([
      getReadymadeProductCards({ category, q }),
      includeVariants ? readRmVariants() : Promise.resolve(undefined),
    ]);
    return NextResponse.json(
      {
        categories: data.categories,
        products: data.products,
        ...(variants ? { variants: variants.filter((v) => v.is_active) } : {}),
        total: data.products.length,
        storage_mode: storageMode,
      },
      {
        headers: {
          'Cache-Control': cacheControl,
          'X-BT-Storage-Mode': storageMode,
        },
      },
    );
  } catch (err) {
    if (err instanceof CorruptedDataError) {
      return NextResponse.json(
        { error: 'Storage integrity error' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return NextResponse.json(
      { error: 'Failed to load readymade catalog' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
