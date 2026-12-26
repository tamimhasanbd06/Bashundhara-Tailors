import { NextRequest, NextResponse } from 'next/server';
import { authenticateFromAuthJson } from '../../../../services/erpStore';

export async function POST(req: NextRequest) {
  let body: { identifier?: unknown; password?: unknown; roleGroup?: unknown };
  try {
    body = (await req.json()) as { identifier?: unknown; password?: unknown; roleGroup?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const identifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
  const password = typeof body.password === 'string' ? body.password.trim() : '';
  const roleGroup =
    body.roleGroup === 'admin' || body.roleGroup === 'employee' || body.roleGroup === 'customer'
      ? body.roleGroup
      : undefined;

  if (!identifier || !password) {
    return NextResponse.json({ error: 'Identifier and password are required' }, { status: 400 });
  }

  const user = authenticateFromAuthJson(identifier, password, roleGroup);
  if (!user) {
    return NextResponse.json({ error: 'Invalid credentials or role mismatch' }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      role: user.role,
      role_group: user.role_group,
      customer_id: user.customer_id ?? null,
      name_bn: user.name_bn,
      name_en: user.name_en,
      email: user.email,
      phone: user.phone,
      redirect_path: user.redirect_path,
    },
    demo_mode: true,
  });
}
