import { NextRequest, NextResponse } from 'next/server';
import {
  attachSessionCookie,
  authenticateUser,
  AuthRoleGroup,
  signSessionToken,
} from '../../../../server/auth';
import { checkRateLimit, clearRateLimit } from '../../../../server/rateLimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    'local';
  const rateKey = `login:${ip}:${identifier.toLowerCase()}`;
  const rate = checkRateLimit(rateKey, 12, 5 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'অনেকবার ভুল চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন। / Too many login attempts.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } },
    );
  }

  const user = await authenticateUser(identifier, password, roleGroup);
  if (!user) {
    return NextResponse.json(
      { error: 'ভুল তথ্য অথবা নির্বাচিত ভূমিকার সাথে মিলছে না। / Invalid credentials or role mismatch.' },
      { status: 401 },
    );
  }

  clearRateLimit(rateKey);
  const token = signSessionToken(user);
  const res = NextResponse.json({ user, server_auth: true, auth_mode: 'httpOnly_cookie' });
  attachSessionCookie(res, token);
  return res;
}
