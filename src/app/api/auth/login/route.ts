import { NextRequest, NextResponse } from 'next/server';
import {
  attachSessionCookie,
  authenticateUser,
  AuthRoleGroup,
  signSessionToken,
} from '../../../../server/auth';

export async function POST(req: NextRequest) {
  let body: { identifier?: unknown; password?: unknown; roleGroup?: unknown };
  try {
    body = (await req.json()) as { identifier?: unknown; password?: unknown; roleGroup?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const identifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const roleGroup: AuthRoleGroup | undefined =
    body.roleGroup === 'admin' || body.roleGroup === 'employee' || body.roleGroup === 'customer'
      ? body.roleGroup
      : undefined;

  if (!identifier || !password.trim()) {
    return NextResponse.json(
      { error: 'ইমেইল/ফোন নম্বর ও পাসওয়ার্ড উভয়ই দিন। / Identifier and password are required.' },
      { status: 400 },
    );
  }

  const user = await authenticateUser(identifier, password, roleGroup);
  if (!user) {
    return NextResponse.json(
      { error: 'ভুল তথ্য অথবা নির্বাচিত ভূমিকার সাথে মিলছে না। / Invalid credentials or role mismatch.' },
      { status: 401 },
    );
  }

  const token = signSessionToken(user);
  const res = NextResponse.json({ user, server_auth: true, auth_mode: 'httpOnly_cookie' });
  attachSessionCookie(res, token);
  return res;
}
