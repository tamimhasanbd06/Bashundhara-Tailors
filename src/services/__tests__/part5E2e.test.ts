import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, rm, unlink } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { POST as loginPOST } from '../../app/api/auth/login/route';
import { POST as createOrderPOST } from '../../app/api/erp/orders/route';
import { PATCH as prodPATCH } from '../../app/api/erp/production/route';
import { POST as paymentPOST } from '../../app/api/erp/payments/route';
import { POST as purchasePOST } from '../../app/api/erp/purchases/route';
import { GET as customerPortalGET } from '../../app/api/customer/portal/route';
import { SESSION_COOKIE_NAME } from '../../server/auth';
import { readBankAccounts, readFabrics, readGarments, readSuppliers } from '../../server/jsonDb';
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
  'suppliers.json',
  'purchases.json',
  'customer_fabrics.json',
  'revoked_sessions.json',
  'idempotency.json',
];

function extractCookie(res: Response): string {
  const m = (res.headers.get('set-cookie') ?? '').match(new RegExp(`${SESSION_COOKIE_NAME}=([^;]+)`));
  assert.ok(m && m[1], 'Missing session cookie');
  return `${SESSION_COOKIE_NAME}=${m[1]}`;
}

function makeReq(url: string, method: 'POST' | 'PATCH', body: unknown, cookie?: string): NextRequest {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'x-requested-with': 'XMLHttpRequest',
    host: '127.0.0.1:3000',
    origin: 'http://127.0.0.1:3000',
  };
  if (cookie) headers.cookie = cookie;
  return new NextRequest(url, { method, headers, body: JSON.stringify(body) });
}

async function runPart5E2eTests() {
  let passed = 0;
  const check = async (name: string, fn: () => void | Promise<void>) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  // Ensure initial seed files exist before taking snapshot
  await Promise.all([readGarments(), readFabrics(), readSuppliers(), readBankAccounts()]);

  const backupDir = path.resolve(SERVER_DATA_DIR, '.part5_e2e_backup');
  await mkdir(backupDir, { recursive: true });
  const existed = new Map<string, boolean>();
  for (const f of SNAPSHOT_FILES) {
    const src = path.join(SERVER_DATA_DIR, f);
    const has = existsSync(src);
    existed.set(f, has);
    if (has) await copyFile(src, path.join(backupDir, f));
  }

  try {
    clearRateLimit();
    const adminLogin = await loginPOST(
      makeReq('http://127.0.0.1:3000/api/auth/login', 'POST', {
        identifier: 'admin@gmail.com',
        password: '1234',
        roleGroup: 'admin',
      }),
    );
    assert.equal(adminLogin.status, 200);
    const adminCookie = extractCookie(adminLogin);

    await check('E2E Order → Production → Invoice → Partial Payment → Due → Final Payment → Delivery → Customer Portal', async () => {
      const garments = await readGarments();
      const fabricsBefore = await readFabrics();
      const garment = garments[0];
      const fabric = fabricsBefore.find((f) => f.id === garment.default_fabric_id) ?? fabricsBefore[0];
      const stockBefore = fabric.stock_yards;

      // 1) Create order with advance 500
      const ordRes = await createOrderPOST(
        makeReq(
          'http://127.0.0.1:3000/api/erp/orders',
          'POST',
          {
            customer_id: 'C1',
            garment_id: garment.id,
            fabric_id: fabric.id,
            qty: 1,
            discount_bdt: 0,
            advance_bdt: 500,
            account_id: 'BA-01',
            idempotencyKey: '__part5_e2e_order__',
          },
          adminCookie,
        ),
      );
      assert.equal(ordRes.status, 201);
      const ordPayload = (await ordRes.json()) as {
        order: { id: string; total_bdt: number; due_bdt: number };
        invoice: { id: string; due_bdt: number; paid_bdt: number; payment_status: string };
        job: { id: string };
        stock_deducted_yards: number;
      };
      assert.equal(ordPayload.invoice.paid_bdt, 500);
      assert.equal(ordPayload.invoice.due_bdt, ordPayload.order.total_bdt - 500);
      assert.equal(ordPayload.invoice.payment_status, 'partial');

      const fabricsAfterOrd = await readFabrics();
      const updatedFab = fabricsAfterOrd.find((f) => f.id === fabric.id)!;
      assert.equal(
        Math.round((stockBefore - updatedFab.stock_yards) * 100) / 100,
        ordPayload.stock_deducted_yards,
      );

      // 2) Production stages: cutting → stitching → qc → ready
      for (const stage of ['cutting', 'stitching', 'qc', 'ready'] as const) {
        const pRes = await prodPATCH(
          makeReq(
            'http://127.0.0.1:3000/api/erp/production',
            'PATCH',
            { job_id: ordPayload.job.id, stage, note_bn: `E2E stage ${stage}` },
            adminCookie,
          ),
        );
        assert.equal(pRes.status, 200);
      }

      // 3) Partial payment (200) → exact due reduced
      const partialRes = await paymentPOST(
        makeReq(
          'http://127.0.0.1:3000/api/erp/payments',
          'POST',
          {
            party_type: 'customer',
            invoice_id: ordPayload.invoice.id,
            account_id: 'BA-01',
            method: 'cash',
            amount_bdt: 200,
            idempotencyKey: '__part5_e2e_pay_partial__',
          },
          adminCookie,
        ),
      );
      assert.equal(partialRes.status, 201);
      const partialBody = (await partialRes.json()) as {
        invoice: { paid_bdt: number; due_bdt: number; payment_status: string };
      };
      assert.equal(partialBody.invoice.paid_bdt, 700);
      assert.equal(partialBody.invoice.payment_status, 'partial');

      // 4) Final payment clears exact remaining due
      const finalRes = await paymentPOST(
        makeReq(
          'http://127.0.0.1:3000/api/erp/payments',
          'POST',
          {
            party_type: 'customer',
            invoice_id: ordPayload.invoice.id,
            account_id: 'BA-02',
            method: 'bank',
            amount_bdt: partialBody.invoice.due_bdt,
            idempotencyKey: '__part5_e2e_pay_final__',
          },
          adminCookie,
        ),
      );
      assert.equal(finalRes.status, 201);
      const finalBody = (await finalRes.json()) as {
        invoice: { due_bdt: number; payment_status: string };
      };
      assert.equal(finalBody.invoice.due_bdt, 0);
      assert.equal(finalBody.invoice.payment_status, 'paid');

      // 5) Mark Delivered
      const delRes = await prodPATCH(
        makeReq(
          'http://127.0.0.1:3000/api/erp/production',
          'PATCH',
          { job_id: ordPayload.job.id, stage: 'delivered', note_bn: 'E2E delivered' },
          adminCookie,
        ),
      );
      assert.equal(delRes.status, 200);

      // 6) Verify visible in Customer Portal
      const custLogin = await loginPOST(
        makeReq('http://127.0.0.1:3000/api/auth/login', 'POST', {
          identifier: 'customer@gmail.com',
          password: '1234',
          roleGroup: 'customer',
        }),
      );
      const custCookie = extractCookie(custLogin);
      const portalRes = await customerPortalGET(
        new NextRequest('http://127.0.0.1:3000/api/customer/portal', {
          headers: { cookie: custCookie },
        }),
      );
      assert.equal(portalRes.status, 200);
      const portalBody = (await portalRes.json()) as {
        orders: Array<{ id: string; status: string; due_bdt: number }>;
      };
      const found = portalBody.orders.find((o) => o.id === ordPayload.order.id);
      assert.ok(found, 'Order must appear in customer portal');
      assert.equal(found.status, 'delivered');
      assert.equal(found.due_bdt, 0);
    });

    await check('E2E Purchase Order → Goods Receipt → Stock Update → Immediate Debit → Supplier Payment', async () => {
      const fabricsBefore = await readFabrics();
      const suppliersBefore = await readSuppliers();
      const accountsBefore = await readBankAccounts();
      const fab = fabricsBefore[0];
      const sup = suppliersBefore[0];
      const bankBefore = accountsBefore.find((a) => a.id === 'BA-02')!.balance_bdt;

      // Purchase 10 yds @ 400 = 4000; immediate paid 1500; due 2500
      const purRes = await purchasePOST(
        makeReq(
          'http://127.0.0.1:3000/api/erp/purchases',
          'POST',
          {
            supplier_id: sup.id,
            fabric_id: fab.id,
            account_id: 'BA-02',
            challan_no: 'CH-E2E-9991',
            yards: 10,
            unit_cost_bdt: 400,
            paid_bdt: 1500,
            idempotencyKey: '__part5_e2e_purchase__',
          },
          adminCookie,
        ),
      );
      assert.equal(purRes.status, 201);
      const purBody = (await purRes.json()) as { updated_stock_yards: number };
      assert.equal(purBody.updated_stock_yards, Math.round((fab.stock_yards + 10) * 100) / 100);

      const bankAfterPur = (await readBankAccounts()).find((a) => a.id === 'BA-02')!.balance_bdt;
      assert.equal(bankAfterPur, bankBefore - 1500);

      const supAfterPur = (await readSuppliers()).find((s) => s.id === sup.id)!;
      assert.equal(supAfterPur.due_bdt, sup.due_bdt + 2500);

      // Pay remaining 2500 due to supplier
      const supPayRes = await paymentPOST(
        makeReq(
          'http://127.0.0.1:3000/api/erp/payments',
          'POST',
          {
            party_type: 'supplier',
            supplier_id: sup.id,
            account_id: 'BA-02',
            method: 'bank',
            amount_bdt: 2500,
            idempotencyKey: '__part5_e2e_sup_pay__',
          },
          adminCookie,
        ),
      );
      assert.equal(supPayRes.status, 201);

      const bankAfterSupPay = (await readBankAccounts()).find((a) => a.id === 'BA-02')!.balance_bdt;
      assert.equal(bankAfterSupPay, bankBefore - 4000);
      const supAfterPay = (await readSuppliers()).find((s) => s.id === sup.id)!;
      assert.equal(supAfterPay.due_bdt, sup.due_bdt);
    });

    await check('Root handover docs, error boundaries, migration roadmap & sanitized .env.example verified', async () => {
      const requiredFiles = [
        'AGENTS.md',
        'README.md',
        'MASTER_PLAN.md',
        'PROJECT_STATUS.md',
        'CHANGELOG.md',
        '.env.example',
        'docs/asset-cleanup-report.md',
        'docs/database-migration-plan.md',
        'planning/08-future-advanced-system/README.md',
        'src/app/error.tsx',
        'src/app/global-error.tsx',
        'src/app/not-found.tsx',
      ];
      for (const rel of requiredFiles) {
        assert.ok(existsSync(path.resolve(process.cwd(), rel)), `Missing required file: ${rel}`);
      }
      const envExample = await readFile(path.resolve(process.cwd(), '.env.example'), 'utf8');
      assert.ok(!envExample.includes('=1234'), '.env.example must not ship hardcoded demo PIN literals');
    });

    console.log(`\nALL ${passed} PART 5 E2E VERIFICATION TESTS PASSED.`);
  } finally {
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

runPart5E2eTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
