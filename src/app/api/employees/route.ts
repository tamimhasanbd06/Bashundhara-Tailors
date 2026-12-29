import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, requireStaff } from '../../../server/auth';
import { readEmployees } from '../../../server/jsonDb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireStaff(req);
  if (auth instanceof NextResponse) return auth;
  const employees = await readEmployees();
  return NextResponse.json({ employees });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;
  return NextResponse.json(
    { error: 'Use /api/erp/employees for persistent employee creation.' },
    { status: 410 },
  );
}
