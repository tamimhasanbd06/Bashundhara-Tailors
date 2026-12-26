import assert from 'node:assert/strict';
import {
  buildBankAccountsSeed,
  buildBankTransactionsSeed,
  buildCustomersSeed,
  buildEmployeesSeed,
  buildExpensesSeed,
  buildFabricsSeed,
  buildGarmentsSeed,
  buildInitialOrdersSeed,
  buildPurchasesSeed,
  buildSuppliersSeed,
} from '../../server/seedData';
import { calculateOrderTotals, calculateServerSummary } from '../../server/calculations';
import {
  authenticateUser,
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from '../../server/auth';
import {
  checkIdempotency,
  readJsonTable,
  recordIdempotency,
  withDbLock,
  writeJsonTable,
} from '../../server/jsonDb';

async function runServerErpTests() {
  let passed = 0;
  const check = async (name: string, fn: () => void | Promise<void>) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  await check('Server seed counts meet all tailoring ERP requirements', () => {
    const garments = buildGarmentsSeed();
    const fabrics = buildFabricsSeed();
    const customers = buildCustomersSeed();
    const employees = buildEmployeesSeed();
    const suppliers = buildSuppliersSeed();
    const orders = buildInitialOrdersSeed();
    const purchases = buildPurchasesSeed();
    const expenses = buildExpensesSeed();
    const accounts = buildBankAccountsSeed();
    const txs = buildBankTransactionsSeed();

    assert.equal(garments.length, 54);
    const categories = new Set(garments.map((g) => g.category));
    for (const cat of [
      'shirt',
      'pant',
      'pajama',
      'blazer',
      'blazer_pant',
      'koti',
      'panjabi',
      'jubba',
      'sherwani',
    ]) {
      assert.ok(categories.has(cat), `Missing garment category: ${cat}`);
    }
    for (const g of garments) {
      assert.ok(g.image_url.length > 0, `Garment ${g.id} missing image_url`);
      assert.ok(g.measurement_options.length > 0, `Garment ${g.id} missing measurement_options`);
    }

    assert.equal(fabrics.length, 15);
    const fabricCats = new Set(fabrics.map((f) => f.category));
    assert.equal(fabricCats.size, 5);
    let colorCount = 0;
    for (const f of fabrics) {
      assert.ok(f.image_url.length > 0, `Fabric ${f.id} missing image_url`);
      assert.ok(f.colors.length >= 5, `Fabric ${f.id} needs >=5 color variants`);
      colorCount += f.colors.length;
    }
    assert.equal(colorCount, 75);

    assert.ok(customers.length >= 10, `Expected >=10 customers, got ${customers.length}`);
    assert.ok(employees.length >= 5, `Expected >=5 employees, got ${employees.length}`);
    assert.ok(suppliers.length >= 5, `Expected >=5 suppliers, got ${suppliers.length}`);
    assert.ok(orders.length >= 8);
    assert.ok(purchases.length >= 5);
    assert.ok(expenses.length >= 4);
    assert.ok(accounts.length >= 4);
    assert.ok(txs.length >= 5);
  });

  await check('Server calculations compute totals, discounts, tax, advances, dues & P&L accurately', () => {
    const calc = calculateOrderTotals({
      unit_price_bdt: 2500,
      fabric_cost_per_unit_bdt: 1000,
      tailoring_charge_per_unit_bdt: 1500,
      qty: 2,
      discount_bdt: 500,
      tax_rate_percent: 5,
      advance_bdt: 2000,
    });
    assert.equal(calc.subtotal_bdt, 5000);
    assert.equal(calc.discount_bdt, 500);
    assert.equal(calc.tax_bdt, 225);
    assert.equal(calc.total_bdt, 4725);
    assert.equal(calc.advance_bdt, 2000);
    assert.equal(calc.due_bdt, 2725);
    assert.equal(calc.payment_status, 'partial');

    const capped = calculateOrderTotals({
      unit_price_bdt: 1000,
      fabric_cost_per_unit_bdt: 400,
      tailoring_charge_per_unit_bdt: 600,
      qty: 1,
      discount_bdt: 9999,
      advance_bdt: 9999,
    });
    assert.equal(capped.discount_bdt, 1000);
    assert.equal(capped.total_bdt, 0);
    assert.equal(capped.due_bdt, 0);
    assert.equal(capped.payment_status, 'paid');

    const summary = calculateServerSummary({
      orders: [
        {
          total_bdt: 4000,
          discount_bdt: 200,
          fabric_cost_bdt: 1200,
          tailoring_charge_bdt: 1000,
          advance_bdt: 1500,
          due_bdt: 2500,
        },
      ],
      invoices: [{ total_bdt: 4000, paid_bdt: 1500, due_bdt: 2500, payment_status: 'partial' }],
      purchases: [{ total_bdt: 5000, paid_bdt: 3000, due_bdt: 2000 }],
      suppliers: [{ due_bdt: 2000, total_billed_bdt: 5000, total_paid_bdt: 3000 }],
      employees: [
        { salary_bdt: 18000, status: 'active' },
        { salary_bdt: 12000, status: 'inactive' },
      ],
      expenses: [{ amount_bdt: 600 }],
      fabrics: [{ stock_yards: 10, cost_per_yard_bdt: 450 }],
      bankAccounts: [
        { balance_bdt: 50000, type: 'bank', status: 'active' },
        { balance_bdt: 15000, type: 'cash', status: 'active' },
      ],
      bankTransactions: [{ type: 'in', amount_bdt: 1500, reconciled: false }],
    });
    assert.equal(summary.revenue_bdt, 4000);
    assert.equal(summary.cogs_bdt, 1750); // 1200 + round(1000 * 0.55)
    assert.equal(summary.gross_profit_bdt, 2250);
    assert.equal(summary.net_profit_bdt, 1650);
    assert.equal(summary.monthly_payroll_bdt, 18000);
    assert.equal(summary.inventory_value_bdt, 4500);
    assert.equal(summary.bank_and_cash_balance_bdt, 65000);
    assert.equal(summary.cash_balance_bdt, 15000);
    assert.equal(summary.unreconciled_tx_count, 1);
  });

  await check('Auth hashing, private login.json verification, role check & token signature integrity', async () => {
    const hashed = hashPassword('secret-pass-99');
    assert.ok(hashed.salt.length >= 16);
    assert.ok(hashed.hash.length >= 64);
    assert.notEqual(hashed.hash, 'secret-pass-99');
    assert.equal(verifyPassword('secret-pass-99', hashed.salt, hashed.hash), true);
    assert.equal(verifyPassword('wrong-pass', hashed.salt, hashed.hash), false);

    // Admin by email & phone
    const adminByEmail = await authenticateUser('admin@gmail.com', '1234', 'admin');
    assert.ok(adminByEmail);
    assert.equal(adminByEmail.role_group, 'admin');
    const adminByPhone = await authenticateUser('01711000001', '1234', 'admin');
    assert.ok(adminByPhone);

    // Role mismatch rejected
    const adminAsCustomer = await authenticateUser('admin@gmail.com', '1234', 'customer');
    assert.equal(adminAsCustomer, null);

    // Employee & Customer login
    const emp = await authenticateUser('employee@gmail.com', '1234', 'employee');
    assert.ok(emp);
    assert.equal(emp.role_group, 'employee');

    const cust = await authenticateUser('customer@gmail.com', '1234', 'customer');
    assert.ok(cust);
    assert.equal(cust.customer_id, 'C1');

    // Wrong password rejected
    const bad = await authenticateUser('customer@gmail.com', '9999', 'customer');
    assert.equal(bad, null);

    // Signed token verify & tamper rejection
    const token = signSessionToken(cust);
    const verified = verifySessionToken(token);
    assert.ok(verified);
    assert.equal(verified.customer_id, 'C1');
    const tampered = `${token.slice(0, -2)}xx`;
    assert.equal(verifySessionToken(tampered), null);
  });

  await check('DB mutex serializes concurrent tasks and idempotency ledger persists across reads', async () => {
    const order: string[] = [];
    await Promise.all([
      withDbLock('test-lock', async () => {
        order.push('a-start');
        await new Promise((r) => setTimeout(r, 25));
        order.push('a-end');
      }),
      withDbLock('test-lock', async () => {
        order.push('b-start');
        order.push('b-end');
      }),
    ]);
    assert.deepEqual(order, ['a-start', 'a-end', 'b-start', 'b-end']);

    const testKey = '__test_idem_key_verify__';
    await recordIdempotency(testKey, { ok: true, amount: 500 });
    const cached = await checkIdempotency<{ ok: boolean; amount: number }>(testKey);
    assert.deepEqual(cached, { ok: true, amount: 500 });

    // Clean up temporary idempotency test entry so server-data stays pristine
    const map = await readJsonTable<Record<string, unknown>>('idempotency.json', () => ({}));
    delete map[testKey];
    await writeJsonTable('idempotency.json', map);
  });

  await check('Accounting exact rule: invoice 1800 with payment 500 leaves due 1300', () => {
    const calc = calculateOrderTotals({
      unit_price_bdt: 1800,
      fabric_cost_per_unit_bdt: 700,
      tailoring_charge_per_unit_bdt: 1100,
      qty: 1,
      discount_bdt: 0,
      advance_bdt: 500,
    });
    assert.equal(calc.total_bdt, 1800);
    assert.equal(calc.advance_bdt, 500);
    assert.equal(calc.due_bdt, 1300);
    assert.equal(calc.payment_status, 'partial');
  });

  await check('Full password (non-numeric, >16 chars) hashes and verifies via scrypt', () => {
    const longPw = 'Bashundhara#Tailors!2026';
    const { salt, hash } = hashPassword(longPw);
    assert.equal(verifyPassword(longPw, salt, hash), true);
    assert.equal(verifyPassword('Bashundhara#Tailors!2025', salt, hash), false);
  });

  await check('Server-side session revocation invalidates jti immediately on logout', async () => {
    const { revokeSessionToken, readSessionFromRequest, SESSION_COOKIE_NAME } = await import('../../server/auth');
    const { NextRequest } = await import('next/server');
    const user = await authenticateUser('admin@gmail.com', '1234', 'admin');
    assert.ok(user);
    const token = signSessionToken(user);

    const beforeReq = new NextRequest('http://127.0.0.1:3000/api/auth/me', {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${token}` },
    });
    assert.ok(await readSessionFromRequest(beforeReq));

    const revoked = await revokeSessionToken(token);
    assert.equal(revoked, true);

    const afterReq = new NextRequest('http://127.0.0.1:3000/api/auth/me', {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${token}` },
    });
    assert.equal(await readSessionFromRequest(afterReq), null);

    // Clean up test revocation entry so server-data stays tidy
    const { readRevokedSessions, writeRevokedSessions } = await import('../../server/jsonDb');
    const revMap = await readRevokedSessions();
    const payload = JSON.parse(Buffer.from(token.split('.')[0], 'base64url').toString('utf8')) as { jti?: string };
    if (payload.jti) delete revMap[payload.jti];
    await writeRevokedSessions(revMap);
  });

  await check('Simulated crash mid-write recovers atomically via WAL journal (.wal.json)', async () => {
    const { writeFile, unlink } = await import('node:fs/promises');
    const path = await import('node:path');
    const { recoverWalNow } = await import('../../server/jsonDb');
    const dataDir = path.resolve(process.cwd(), 'server-data');
    const walPath = path.join(dataDir, '.wal.json');
    const testA = '__wal_test_a.json';
    const testB = '__wal_test_b.json';

    // Simulate crash: file A already written, file B not yet written, .wal.json still present
    await writeFile(path.join(dataDir, testA), JSON.stringify({ step: 'old' }), 'utf8');
    await writeFile(
      walPath,
      JSON.stringify({
        tx_id: 'tx-crash-sim',
        created_at: new Date().toISOString(),
        files: [
          { filename: testA, content: JSON.stringify({ step: 'committed' }) },
          { filename: testB, content: JSON.stringify({ step: 'committed' }) },
        ],
      }),
      'utf8',
    );

    const recovered = await recoverWalNow();
    assert.equal(recovered, true);

    const a = await readJsonTable<{ step: string }>(testA, () => ({ step: 'missing' }));
    const b = await readJsonTable<{ step: string }>(testB, () => ({ step: 'missing' }));
    assert.equal(a.step, 'committed');
    assert.equal(b.step, 'committed');

    // Clean up temporary WAL test files
    await unlink(path.join(dataDir, testA)).catch(() => undefined);
    await unlink(path.join(dataDir, testB)).catch(() => undefined);
  });

  console.log(`\nALL ${passed} SERVER ERP TESTS PASSED.`);
}

runServerErpTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
