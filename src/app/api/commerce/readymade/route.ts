import { NextRequest, NextResponse } from 'next/server';
import { getReadymadeProductCards } from '../../../../server/commerceDb';
import { CorruptedDataError } from '../../../../server/jsonDb';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const category = req.nextUrl.searchParams.get('category') ?? undefined;
    const q = req.nextUrl.searchParams.get('q') ?? undefined;
    const data = await getReadymadeProductCards({ category, q });
    return NextResponse.json({
      categories: data.categories,
      products: data.products,
      total: data.products.length,
    });
  } catch (err) {
    if (err instanceof CorruptedDataError) {
      return NextResponse.json({ error: 'Storage integrity error' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Failed to load readymade catalog' }, { status: 500 });
  }
}
