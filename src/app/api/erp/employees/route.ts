import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, upsertEmployeeLoginAccount } from '../../../../server/auth';
import { readEmployees, withDbLock, writeEmployees } from '../../../../server/jsonDb';

const VALID_ROLES = new Set(['owner', 'manager', 'master', 'cutting', 'tailor', 'qc', 'cashier', 'delivery']);

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const name_bn = typeof body.name_bn === 'string' ? body.name_bn.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const password = typeof body.password === 'string' && body.password.trim().length >= 4 ? body.password.trim() : '1234';
  const roleRaw = typeof body.role === 'string' ? body.role.trim() : 'tailor';
  const role = (VALID_ROLES.has(roleRaw) ? roleRaw : 'tailor') as
    | 'owner' | 'manager' | 'master' | 'cutting' | 'tailor' | 'qc' | 'cashier' | 'delivery';
  const salary_bdt = Math.max(0, Math.round(Number(body.salary_bdt ?? 0)));

  if (!name_bn || !email || !phone) {
    return NextResponse.json({ error: 'নাম, ইমেইল এবং ফোন নম্বর আবশ্যক।' }, { status: 400 });
  }

  const created = await withDbLock('employees', async () => {
    const list = await readEmployees();
    const id = `EMP-${String(list.length + 1).padStart(2, '0')}`;
    const emp = {
      id,
      name_bn,
      name_en: typeof body.name_en === 'string' && body.name_en.trim() ? body.name_en.trim() : name_bn,
      role,
      designation_bn: typeof body.designation_bn === 'string' && body.designation_bn.trim() ? body.designation_bn.trim() : role,
      designation_en: typeof body.designation_en === 'string' && body.designation_en.trim() ? body.designation_en.trim() : role,
      branch_bn: typeof body.branch_bn === 'string' && body.branch_bn.trim() ? body.branch_bn.trim() : 'মাদানী নগর (মূল শাখা)',
      email,
      phone,
      salary_bdt,
      status: 'active' as const,
      joined_at: new Date().toISOString().slice(0, 10),
    };
    list.push(emp);
    await writeEmployees(list);
    await upsertEmployeeLoginAccount({
      employee_id: id,
      name_bn: emp.name_bn,
      name_en: emp.name_en,
      email: emp.email,
      phone: emp.phone,
      role: emp.role,
      password,
      status: 'active',
    });
    return emp;
  });

  return NextResponse.json({ employee: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  let body: { employee_id?: unknown; role?: unknown; status?: unknown; salary_bdt?: unknown };
  try {
    body = (await req.json()) as { employee_id?: unknown; role?: unknown; status?: unknown; salary_bdt?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const empId = typeof body.employee_id === 'string' ? body.employee_id.trim() : '';
  if (!empId) return NextResponse.json({ error: 'employee_id is required' }, { status: 400 });

  const updated = await withDbLock('employees', async () => {
    const list = await readEmployees();
    const idx = list.findIndex((e) => e.id === empId);
    if (idx < 0) return null;
    const role = typeof body.role === 'string' && VALID_ROLES.has(body.role)
      ? (body.role as typeof list[number]['role'])
      : list[idx].role;
    const status = body.status === 'inactive' || body.status === 'active'
      ? body.status
      : list[idx].status;
    const salary_bdt = body.salary_bdt !== undefined && Number.isFinite(Number(body.salary_bdt))
      ? Math.max(0, Math.round(Number(body.salary_bdt)))
      : list[idx].salary_bdt;

    list[idx] = { ...list[idx], role, status, salary_bdt };
    await writeEmployees(list);
    await upsertEmployeeLoginAccount({
      employee_id: list[idx].id,
      name_bn: list[idx].name_bn,
      name_en: list[idx].name_en,
      email: list[idx].email,
      phone: list[idx].phone,
      role: list[idx].role,
      password: '',
      status: list[idx].status,
    });
    return list[idx];
  });

  if (!updated) return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
  return NextResponse.json({ employee: updated });
}
