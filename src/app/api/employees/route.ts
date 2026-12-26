import { NextRequest, NextResponse } from 'next/server';
import { getSeedErpState } from '../../../services/erpStore';
import { isAdminRole } from '../../../services/roleData';
import { UserRole } from '../../../domain/types';

export async function GET() {
  const seed = getSeedErpState();
  return NextResponse.json({ employees: seed.employees });
}

export async function POST(req: NextRequest) {
  const roleHeader = (req.headers.get('x-bt-role') || '').trim() as UserRole;
  if (!isAdminRole(roleHeader)) {
    return NextResponse.json(
      { error: 'Forbidden: Only admin roles may create or update employees.' },
      { status: 403 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const nameBn = typeof body.name_bn === 'string' ? body.name_bn.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const salaryBdt = Number(body.salary_bdt ?? 0);

  if (!nameBn || !email || !phone || !Number.isFinite(salaryBdt) || salaryBdt < 0) {
    return NextResponse.json({ error: 'Missing or invalid employee fields' }, { status: 400 });
  }

  const seed = getSeedErpState();
  const created = {
    id: `EMP-${String(seed.employees.length + 1).padStart(2, '0')}`,
    name_bn: nameBn,
    name_en: typeof body.name_en === 'string' && body.name_en.trim() ? body.name_en.trim() : nameBn,
    role: typeof body.role === 'string' && body.role.trim() ? body.role.trim() : 'tailor',
    designation_bn:
      typeof body.designation_bn === 'string' && body.designation_bn.trim()
        ? body.designation_bn.trim()
        : 'দর্জি',
    designation_en:
      typeof body.designation_en === 'string' && body.designation_en.trim()
        ? body.designation_en.trim()
        : 'Tailor',
    branch_bn:
      typeof body.branch_bn === 'string' && body.branch_bn.trim()
        ? body.branch_bn.trim()
        : 'মাদানী নগর (মূল শাখা)',
    email,
    phone,
    salary_bdt: Math.round(salaryBdt),
    status: 'active',
    joined_at: new Date().toISOString().slice(0, 10),
  };

  return NextResponse.json({ employee: created, demo_mode: true }, { status: 201 });
}
