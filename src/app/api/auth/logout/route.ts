import { NextRequest, NextResponse } from 'next/server';
import {
  clearSessionCookie,
  revokeSessionToken,
  SESSION_COOKIE_NAME,
} from '../../../../server/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value ?? null;
  if (bearerToken) await revokeSessionToken(bearerToken);
  if (cookieToken) await revokeSessionToken(cookieToken);

  const res = NextResponse.json({ ok: true, revoked: true });
  clearSessionCookie(res);
  return res;
}
