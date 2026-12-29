import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  readJsonTable,
  readRevokedSessions,
  withDbLock,
  writeJsonTable,
  writeRevokedSessions,
} from './jsonDb';

export type AuthRoleGroup = 'admin' | 'employee' | 'customer';

export interface PrivateLoginRecord {
  id: string;
  role: string;
  role_group: AuthRoleGroup;
  customer_id?: string;
  employee_id?: string;
  name_bn: string;
  name_en: string;
  email: string;
  phone: string;
  salt: string;
  password_hash: string;
  redirect_path: string;
  status: 'active' | 'inactive';
}

export interface PublicAuthUser {
  id: string;
  role: string;
  role_group: AuthRoleGroup;
  customer_id?: string;
  employee_id?: string;
  name_bn: string;
  name_en: string;
  email: string;
  phone: string;
  redirect_path: string;
}

export const SESSION_COOKIE_NAME = 'bt_session';

// Never hardcode signing secrets; fallback to random per-process key shared via globalThis.
const globalForAuth = globalThis as typeof globalThis & { __btSessionSecret?: Buffer };
function getSigningSecret(): Buffer {
  const envSecret = process.env.BT_SESSION_SECRET;
  if (envSecret && envSecret.trim().length >= 16) {
    return Buffer.from(envSecret.trim(), 'utf8');
  }
  if (!globalForAuth.__btSessionSecret) {
    globalForAuth.__btSessionSecret = randomBytes(32);
  }
  return globalForAuth.__btSessionSecret;
}

export function hashPassword(plain: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt ?? randomBytes(16).toString('hex');
  const hash = scryptSync(plain, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(plain: string, salt: string, storedHash: string): boolean {
  try {
    const derived = scryptSync(plain, salt, 64);
    const expected = Buffer.from(storedHash, 'hex');
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function seedPrivateLoginFile(): PrivateLoginRecord[] {
  const mk = (
    id: string,
    role: string,
    role_group: AuthRoleGroup,
    name_bn: string,
    name_en: string,
    email: string,
    phone: string,
    plainPass: string,
    redirect_path: string,
    extras?: { customer_id?: string; employee_id?: string },
  ): PrivateLoginRecord => {
    const { salt, hash } = hashPassword(plainPass);
    return {
      id,
      role,
      role_group,
      customer_id: extras?.customer_id,
      employee_id: extras?.employee_id,
      name_bn,
      name_en,
      email,
      phone,
      salt,
      password_hash: hash,
      redirect_path,
      status: 'active',
    };
  };

  // Explicit demo guard: in production, default demo accounts are NOT auto-seeded unless
  // BT_ENABLE_DEMO_SEED=true or APP_MODE=demo is explicitly set.
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.BT_ENABLE_DEMO_SEED !== 'true' &&
    process.env.APP_MODE !== 'demo'
  ) {
    return [];
  }

  // Seeded demo accounts stored ONLY as salted scrypt hashes inside private server-data/login.json
  return [
    mk('AU-ADMIN-01', 'owner', 'admin', 'প্রধান অ্যাডমিন', 'Primary Admin', 'admin@gmail.com', '01711000001', '1234', '/admin'),
    mk('AU-EMP-01', 'master', 'employee', 'মো. রফিকুল মাস্টার', 'Md. Rafiqul Master', 'employee@gmail.com', '01711000002', '1234', '/employee', { employee_id: 'EMP-01' }),
    mk('AU-EMP-02', 'cutting', 'employee', 'মো. সাইফুল ইসলাম', 'Md. Saiful Islam', 'saiful@demo.bashundhara.test', '01712000002', '2222', '/employee', { employee_id: 'EMP-02' }),
    mk('AU-EMP-03', 'cashier', 'employee', 'সুমাইয়া আক্তার', 'Sumaiya Akter', 'sumaiya@demo.bashundhara.test', '01712000005', '2222', '/employee', { employee_id: 'EMP-05' }),
    mk('AU-CUST-01', 'customer', 'customer', 'আব্দুল্লাহ আল মামুন', 'Abdullah Al Mamun', 'customer@gmail.com', '01711000003', '1234', '/account', { customer_id: 'C1' }),
    mk('AU-CUST-02', 'customer', 'customer', 'তানভীর আহমেদ', 'Tanvir Ahmed', 'customer2@demo.bashundhara.test', '01700000002', '1234', '/account', { customer_id: 'C2' }),
  ];
}

export function toPublicAuthUser(record: PrivateLoginRecord): PublicAuthUser {
  return {
    id: record.id,
    role: record.role,
    role_group: record.role_group,
    customer_id: record.customer_id,
    employee_id: record.employee_id,
    name_bn: record.name_bn,
    name_en: record.name_en,
    email: record.email,
    phone: record.phone,
    redirect_path: record.redirect_path,
  };
}

export async function authenticateUser(
  identifier: string,
  password: string,
  expectedGroup?: AuthRoleGroup,
): Promise<PublicAuthUser | null> {
  const idClean = identifier.trim().toLowerCase();
  const passClean = password.trim();
  if (!idClean || !passClean) return null;

  const list = await readJsonTable<PrivateLoginRecord[]>('login.json', seedPrivateLoginFile);
  const candidate = list.find(
    (u) =>
      u.status === 'active' &&
      (u.email.toLowerCase() === idClean || u.phone === idClean),
  );
  if (!candidate) return null;
  if (expectedGroup && candidate.role_group !== expectedGroup) return null;
  if (!verifyPassword(passClean, candidate.salt, candidate.password_hash)) return null;
  return toPublicAuthUser(candidate);
}

export async function upsertEmployeeLoginAccount(input: {
  employee_id: string;
  name_bn: string;
  name_en: string;
  email: string;
  phone: string;
  role: string;
  password: string;
  status: 'active' | 'inactive';
}): Promise<void> {
  await withDbLock('login.json', async () => {
    const list = await readJsonTable<PrivateLoginRecord[]>('login.json', seedPrivateLoginFile);
    const emailClean = input.email.trim().toLowerCase();
    const existingIdx = list.findIndex(
      (u) => u.employee_id === input.employee_id || u.email.toLowerCase() === emailClean,
    );
    const { salt, hash } = hashPassword(input.password.trim() || '1234');
    if (existingIdx >= 0) {
      list[existingIdx] = {
        ...list[existingIdx],
        role: input.role,
        name_bn: input.name_bn,
        name_en: input.name_en,
        phone: input.phone,
        status: input.status,
      };
    } else {
      list.push({
        id: `AU-${input.employee_id}`,
        role: input.role,
        role_group: 'employee',
        employee_id: input.employee_id,
        name_bn: input.name_bn,
        name_en: input.name_en,
        email: emailClean,
        phone: input.phone,
        salt,
        password_hash: hash,
        redirect_path: '/employee',
        status: input.status,
      });
    }
    await writeJsonTable('login.json', list);
  });
}

export function signSessionToken(user: PublicAuthUser): string {
  const payload = {
    jti: randomBytes(16).toString('hex'),
    sub: user.id,
    role: user.role,
    role_group: user.role_group,
    customer_id: user.customer_id,
    employee_id: user.employee_id,
    name_bn: user.name_bn,
    name_en: user.name_en,
    email: user.email,
    phone: user.phone,
    redirect_path: user.redirect_path,
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', getSigningSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

interface VerifiedTokenPayload extends PublicAuthUser {
  jti?: string;
  exp: number;
}

function parseVerifiedToken(token: string | null | undefined): VerifiedTokenPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = createHmac('sha256', getSigningSecret()).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as PublicAuthUser & {
      jti?: string;
      sub: string;
      exp: number;
    };
    if (!payload.exp || Date.now() > payload.exp) return null;
    if (typeof payload.sub !== 'string' || typeof payload.role_group !== 'string') return null;
    return {
      jti: payload.jti,
      exp: payload.exp,
      id: payload.sub,
      role: payload.role,
      role_group: payload.role_group,
      customer_id: payload.customer_id,
      employee_id: payload.employee_id,
      name_bn: payload.name_bn,
      name_en: payload.name_en,
      email: payload.email,
      phone: payload.phone,
      redirect_path: payload.redirect_path,
    };
  } catch {
    return null;
  }
}

export function verifySessionToken(token: string | null | undefined): PublicAuthUser | null {
  const parsed = parseVerifiedToken(token);
  if (!parsed) return null;
  const { jti: _jti, exp: _exp, ...user } = parsed;
  return user;
}

export async function revokeSessionToken(token: string | null | undefined): Promise<boolean> {
  const parsed = parseVerifiedToken(token);
  if (!parsed?.jti) return false;
  await withDbLock('revoked_sessions', async () => {
    const map = await readRevokedSessions();
    const now = Date.now();
    for (const [k, exp] of Object.entries(map)) {
      if (exp < now) delete map[k];
    }
    map[parsed.jti!] = parsed.exp;
    await writeRevokedSessions(map);
  });
  return true;
}

function isSafeCookieMutation(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  if (req.headers.get('x-requested-with')) return true;
  const origin = req.headers.get('origin');
  const expectedHost = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (!origin || !expectedHost) return false;
  try {
    return new URL(origin).host === expectedHost;
  } catch {
    return false;
  }
}

export async function readSessionFromRequest(req: NextRequest): Promise<PublicAuthUser | null> {
  let rawToken: string | null = null;
  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    rawToken = authHeader.slice(7).trim();
  } else {
    if (!isSafeCookieMutation(req)) return null;
    rawToken = req.cookies.get(SESSION_COOKIE_NAME)?.value ?? null;
  }

  const parsed = parseVerifiedToken(rawToken);
  if (!parsed) return null;
  if (parsed.jti) {
    const revoked = await readRevokedSessions();
    if (revoked[parsed.jti]) return null;
  }
  const { jti: _jti, exp: _exp, ...user } = parsed;
  return user;
}

export function attachSessionCookie(res: NextResponse, token: string): void {
  res.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=43200`,
  );
}

export function clearSessionCookie(res: NextResponse): void {
  res.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`,
  );
}

export async function requireStaff(req: NextRequest): Promise<PublicAuthUser | NextResponse> {
  const user = await readSessionFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Authentication required', code: 401 }, { status: 401 });
  }
  if (user.role_group !== 'admin' && user.role_group !== 'employee') {
    return NextResponse.json({ error: 'Forbidden: staff access required', code: 403 }, { status: 403 });
  }
  return user;
}

export async function requireAdmin(req: NextRequest): Promise<PublicAuthUser | NextResponse> {
  const user = await readSessionFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Authentication required', code: 401 }, { status: 401 });
  }
  if (user.role_group !== 'admin') {
    return NextResponse.json({ error: 'Forbidden: admin access required', code: 403 }, { status: 403 });
  }
  return user;
}
