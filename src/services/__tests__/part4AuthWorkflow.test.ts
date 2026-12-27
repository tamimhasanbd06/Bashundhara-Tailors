import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, rm, unlink } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { POST as loginPOST } from '../../app/api/auth/login/route';
import { POST as logoutPOST } from '../../app/api/auth/logout/route';
import { GET as meGET } from '../../app/api/auth/me/route';
import { GET as overviewGET } from '../../app/api/erp/overview/route';
import { POST as createEmployeePOST } from '../../app/api/erp/employees/route';
import { POST as createOrderPOST } from '../../app/api/erp/orders/route';
import { GET as customerPortalGET } from '../../app/api/customer/portal/route';
import { SESSION_COOKIE_NAME } from '../../server/auth';
import { clearRateLimit } from '../../server/rateLimit';

const SERVER_DATA_DIR = path.resolve(process.cwd(), 'server-data');

const SNAPSHOT_FILES = [
  'orders.json',
  'invoices.json',
  'production_jobs.json',
  'fabrics.json',
  'inventory_movements.json',
  'payments.json',
  'bank_accounts.json',
  'bank_transactions.json',
  'customer_fabrics.json',
  'revoked_sessions.json',
  'idempotency.json',
];

function extractSessionCookie(res: Response): string {
  const setCookie = res.headers.get('set-cookie') ?? '';
  const match = setCookie.match(new RegExp(`${SESSION_COOKIE_NAME}=([^;]+)`));
  assert.ok(match && match[1], `Expected HttpOnly ${SESSION_COOKIE_NAME} cookie to be set`);
  assert.ok(/httponly/i.test(setCookie), 'Session cookie must include HttpOnly');
  return `${SESSION_COOKIE_NAME}=${match[1]}`;
}

function makeJsonReq(url: string, body: unknown, cookie?: string): NextRequest {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'x-requested-with': 'XMLHttpRequest',
    host: '127.0.0.1:3000',
    origin: 'http://127.0.0.1:3000',
  };
  if (cookie) headers.cookie = cookie;
  return new NextRequest(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

async function runPart4Tests() {
  let passed = 0;
  const check = async (name: string, fn: () => void | Promise<void>) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  // Backup touched server-data files before mutating workflow test
  const backupDir = path.resolve(process.cwd(), 'server-data', '.part4_test_backup');
  const existed = new Map<string, boolean>();
  if (existsSync(SERVER_DATA_DIR)) {
    await mkdir(backupDir, { recursive: true });
    for (const f of SNAPSHOT_FILES) {
      const src = path.join(SERVER_DATA_DIR, f);
      const has = existsSync(src);
      existed.set(f, has);
      if (has) await copyFile(src, path.join(backupDir, f));
    }
  }

  try {
    clearRateLimit();

    await check('Anonymous requests to private APIs are denied with 401', async () => {
      const ovRes = await overviewGET(new NextRequest('http://127.0.0.1:3000/api/erp/overview'));
      assert.equal(ovRes.status, 401);

      const cpRes = await customerPortalGET(new NextRequest('http://127.0.0.1:3000/api/customer/portal'));
      assert.equal(cpRes.status, 401);

      const empRes = await createEmployeePOST(
        makeJsonReq('http://127.0.0.1:3000/api/erp/employees', { name_bn: 'Test' }),
      );
      assert.equal(empRes.status, 401);
    });

    await check('Email & phone login works for Admin, Employee, Customer; wrong password & role mismatch return 401; cookie has no JS token copy', async () => {
      const adminRes = await loginPOST(
        makeJsonReq('http://127.0.0.1:3000/api/auth/login', {
          identifier: 'admin@gmail.com',
          password: '1234',
          roleGroup: 'admin',
        }),
      );
      assert.equal(adminRes.status, 200);
      const adminBody = (await adminRes.json()) as Record<string, unknown>;
      assert.equal(adminBody.auth_mode, 'httpOnly_cookie');
      assert.equal('token' in adminBody, false, 'Cookie-based login must not leak token in JSON body');
      extractSessionCookie(adminRes);

      // Phone login for admin
      const adminPhoneRes = await loginPOST(
        makeJsonReq('http://127.0.0.1:3000/api/auth/login', {
          identifier: '01711000001',
          password: '1234',
          roleGroup: 'admin',
        }),
      );
      assert.equal(adminPhoneRes.status, 200);

      // Wrong password
      const badPw = await loginPOST(
        makeJsonReq('http://127.0.0.1:3000/api/auth/login', {
          identifier: 'admin@gmail.com',
          password: 'wrong-password-999',
          roleGroup: 'admin',
        }),
      );
      assert.equal(badPw.status, 401);

      // Role mismatch
      const mismatch = await loginPOST(
        makeJsonReq('http://127.0.0.1:3000/api/auth/login', {
          identifier: 'customer@gmail.com',
          password: '1234',
          roleGroup: 'admin',
        }),
      );
      assert.equal(mismatch.status, 401);

      // Logout invalidates session immediately
      const empLogin = await loginPOST(
        makeJsonReq('http://127.0.0.1:3000/api/auth/login', {
          identifier: 'employee@gmail.com',
          password: '1234',
          roleGroup: 'employee',
        }),
      );
      assert.equal(empLogin.status, 200);
      const empCookie = extractSessionCookie(empLogin);

      const meBefore = await meGET(
        new NextRequest('http://127.0.0.1:3000/api/auth/me', { headers: { cookie: empCookie } }),
      );
      assert.equal(meBefore.status, 200);

      const outRes = await logoutPOST(
        makeJsonReq('http://127.0.0.1:3000/api/auth/logout', {}, empCookie),
      );
      assert.equal(outRes.status, 200);

      const meAfter = await meGET(
        new NextRequest('http://127.0.0.1:3000/api/auth/me', { headers: { cookie: empCookie } }),
      );
      const meAfterBody = (await meAfter.json()) as { user: unknown };
      assert.equal(meAfterBody.user, null, 'Revoked session must resolve to user: null');

      const ovAfter = await overviewGET(
        new NextRequest('http://127.0.0.1:3000/api/erp/overview', { headers: { cookie: empCookie } }),
      );
      assert.equal(ovAfter.status, 401, 'Revoked cookie must be rejected with 401 on private API');
    });

    await check('Employee → Create Employee API returns 403 Denied; Customer → Another Customer Order API returns 403 Denied', async () => {
      clearRateLimit();
      const empLogin = await loginPOST(
        makeJsonReq('http://127.0.0.1:3000/api/auth/login', {
          identifier: 'employee@gmail.com',
          password: '1234',
          roleGroup: 'employee',
        }),
      );
      const empCookie = extractSessionCookie(empLogin);
      const deniedEmpCreate = await createEmployeePOST(
        makeJsonReq(
          'http://127.0.0.1:3000/api/erp/employees',
          { name_bn: 'Unauthorized', email: 'unauth@test.local', phone: '01799999999', role: 'owner' },
          empCookie,
        ),
      );
      assert.equal(deniedEmpCreate.status, 403);

      const custLogin = await loginPOST(
        makeJsonReq('http://127.0.0.1:3000/api/auth/login', {
          identifier: 'customer@gmail.com',
          password: '1234',
          roleGroup: 'customer',
        }),
      );
      const custCookie = extractSessionCookie(custLogin);

      // Own portal allowed (200)
      const ownPortal = await customerPortalGET(
        new NextRequest('http://127.0.0.1:3000/api/customer/portal', { headers: { cookie: custCookie } }),
      );
      assert.equal(ownPortal.status, 200);

      // Another customer portal denied (403)
      const otherPortal = await customerPortalGET(
        new NextRequest('http://127.0.0.1:3000/api/customer/portal?customerId=C2', {
          headers: { cookie: custCookie },
        }),
      );
      assert.equal(otherPortal.status, 403);

      // Customer accessing staff overview denied (403)
      const custOverview = await overviewGET(
        new NextRequest('http://127.0.0.1:3000/api/erp/overview', { headers: { cookie: custCookie } }),
      );
      assert.equal(custOverview.status, 403);
    });

    await check('Login rate limiter returns 429 with Retry-After after excessive failed attempts', async () => {
      clearRateLimit();
      let lastStatus = 0;
      let retryAfter: string | null = null;
      for (let i = 0; i < 13; i++) {
        const res = await loginPOST(
          makeJsonReq('http://127.0.0.1:3000/api/auth/login', {
            identifier: 'ratelimit@demo.test',
            password: 'wrong',
          }),
        );
        lastStatus = res.status;
        retryAfter = res.headers.get('retry-after');
      }
      assert.equal(lastStatus, 429);
      assert.ok(retryAfter && Number(retryAfter) >= 1);
      clearRateLimit();
    });

    await check('Customer-supplied fabric order forces fabric_cost_bdt = 0, skips shop stock deduction, ignores spoofed totals & records customer_fabrics.json', async () => {
      const adminLogin = await loginPOST(
        makeJsonReq('http://127.0.0.1:3000/api/auth/login', {
          identifier: 'admin@gmail.com',
          password: '1234',
          roleGroup: 'admin',
        }),
      );
      const adminCookie = extractSessionCookie(adminLogin);

      const { readFabrics, readGarments } = await import('../../server/jsonDb');
      const fabricsBefore = await readFabrics();
      const garments = await readGarments();
      const targetGarment = garments[0];

      const ordRes = await createOrderPOST(
        makeJsonReq(
          'http://127.0.0.1:3000/api/erp/orders',
          {
            customer_id: 'C1',
            garment_id: targetGarment.id,
            fabric_id: '',
            customer_supplied_fabric: true,
            customer_fabric_note: 'কাস্টমারের নিজের সাদা লিনেন',
            qty: 2,
            // Malicious client overrides — must be ignored by server
            total_bdt: 1,
            fabric_cost_bdt: 9999,
            role: 'admin',
            idempotencyKey: '__part4_test_own_fabric__',
          },
          adminCookie,
        ),
      );
      assert.equal(ordRes.status, 201);
      const ordBody = (await ordRes.json()) as {
        order: { fabric_id: string; fabric_cost_bdt: number; tailoring_charge_bdt: number; total_bdt: number };
        customer_supplied_fabric: boolean;
        stock_deducted_yards: number;
      };
      assert.equal(ordBody.customer_supplied_fabric, true);
      assert.equal(ordBody.stock_deducted_yards, 0);
      assert.equal(ordBody.order.fabric_id, 'CUSTOMER_SUPPLIED');
      assert.equal(ordBody.order.fabric_cost_bdt, 0);
      assert.equal(ordBody.order.tailoring_charge_bdt, targetGarment.tailoring_charge_bdt * 2);
      assert.equal(ordBody.order.total_bdt, targetGarment.tailoring_charge_bdt * 2);

      // Verify shop fabric stock untouched
      const fabricsAfter = JSON.parse(
        await readFile(path.join(SERVER_DATA_DIR, 'fabrics.json'), 'utf8'),
      ) as Array<{ id: string; stock_yards: number }>;
      assert.deepEqual(fabricsAfter, fabricsBefore);

      // Verify custody record saved in customer_fabrics.json
      const custFabrics = JSON.parse(
        await readFile(path.join(SERVER_DATA_DIR, 'customer_fabrics.json'), 'utf8'),
      ) as Array<{ customer_id: string; note_bn: string; status: string }>;
      assert.ok(custFabrics.some((cf) => cf.customer_id === 'C1' && cf.status === 'in_custody'));
    });

    console.log(`\nALL ${passed} PART 4 AUTH & WORKFLOW TESTS PASSED.`);
  } finally {
    // Restore original server-data state cleanly
    for (const f of SNAPSHOT_FILES) {
      const target = path.join(SERVER_DATA_DIR, f);
      if (existed.get(f)) {
        await copyFile(path.join(backupDir, f), target).catch(() => undefined);
      } else {
        await unlink(target).catch(() => undefined);
      }
    }
    await rm(backupDir, { recursive: true, force: true }).catch(() => undefined);
    clearRateLimit();
  }
}

runPart4Tests().catch((err) => {
  console.error(err);
  process.exit(1);
});
