import { NextRequest, NextResponse } from 'next/server';
import { getSeedErpState } from '../../../services/erpStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const seed = getSeedErpState();
  const category = req.nextUrl.searchParams.get('category')?.trim() || '';
  const garments = category
    ? seed.garments.filter((g) => g.category === category)
    : seed.garments;

  return NextResponse.json({
    total: garments.length,
    garments,
    fabric_categories: seed.fabricCategories,
    fabric_colors: seed.fabricColors,
  });
}
