import assert from 'node:assert/strict';
import { FrappeTailorAdapter } from '../frappe/FrappeTailorAdapter';
import { MockTailorAdapter } from '../mock/MockTailorAdapter';
import { ServiceError } from '../../domain/types';
import {
  STORAGE_KEYS,
  readStorageJson,
  removeStorageKey,
  resetMemoryStorageForTests,
  writeStorageJson,
} from '../../services/localStorageStore';

async function runAuthAndStorageTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  const mock = new MockTailorAdapter();
  await mock.resetDemoData();

  await check('auth-users.json: ১৬টি অনন্য ডেমো ভূমিকা (৩ প্রধান ইমেইল ও পূর্বের ১৩টি)', async () => {
    const accounts = await mock.listDemoAuthAccounts();
    assert.equal(accounts.length, 16);
    assert.equal(accounts.filter((a) => a.role === 'customer').length, 3);
    assert.equal(accounts.filter((a) => a.role !== 'customer').length, 13);
    assert.equal(new Set(accounts.map((a) => a.id)).size, 16);
    assert.equal(new Set(accounts.map((a) => a.mobile)).size, 16);
    assert.equal(new Set(accounts.map((a) => a.email)).size, 16);
    const allowedPaths = new Set(['/account', '/desk', '/admin', '/employee']);
    for (const acc of accounts) {
      assert.ok(allowedPaths.has(acc.redirectPath), `অবৈধ redirectPath: ${acc.redirectPath}`);
      assert.ok(acc.permissions.length >= 1);
    }
  });

  await check('JSON লগইন: প্রধান ৩ ইমেইল (PIN 1234), বাংলা অঙ্ক ও +880 মোবাইল প্রবেশ', async () => {
    const admin = await mock.loginWithCredentials('admin@gmail.com', '1234');
    assert.equal(admin.role, 'owner');

    const employee = await mock.loginWithCredentials('employee@gmail.com', '1234');
    assert.equal(employee.role, 'master');

    const cust = await mock.loginWithCredentials('customer@gmail.com', '1234');
    assert.equal(cust.role, 'customer');
    assert.equal(cust.customerId, 'C1');

    const c1 = await mock.loginWithCredentials('০১৭০০০০০০০১', '১২৩৪');
    assert.equal(c1.role, 'customer');
    assert.equal(c1.customerId, 'C1');

    const owner = await mock.loginWithCredentials('OWNER@DEMO.BASHUNDHARA.TEST', '9999');
    assert.equal(owner.role, 'owner');

    const manager = await mock.loginWithCredentials('+880 1800-000012', '9999');
    assert.equal(manager.role, 'manager');
    assert.equal((await mock.getSession()).role, 'manager');
  });

  await check('JSON লগইন নিরাপত্তা: খালি ইনপুট ও ভুল পিন প্রত্যাখ্যান', async () => {
    await assert.rejects(
      () => mock.loginWithCredentials('', '1234'),
      (err: unknown) => err instanceof ServiceError && err.code === 'VALIDATION',
    );
    await assert.rejects(
      () => mock.loginWithCredentials('01700000001', '0000'),
      (err: unknown) => err instanceof ServiceError && err.code === 'UNAUTHENTICATED',
    );
    await assert.rejects(
      () => mock.loginWithCredentials('unknown@example.com', '1234'),
      (err: unknown) => err instanceof ServiceError && err.code === 'UNAUTHENTICATED',
    );
  });

  await check('কেন্দ্রীয় localStorageStore: রিড/রাইট/রিমুভ ও নিরাপদ ফলব্যাক', () => {
    resetMemoryStorageForTests();
    assert.equal(readStorageJson(STORAGE_KEYS.customDraft, null), null);
    writeStorageJson(STORAGE_KEYS.customDraft, { category: 'jubba', measurementMode: 'shop' });
    const loaded = readStorageJson<{ category: string; measurementMode: string } | null>(
      STORAGE_KEYS.customDraft,
      null,
    );
    assert.equal(loaded?.category, 'jubba');
    assert.equal(loaded?.measurementMode, 'shop');
    removeStorageKey(STORAGE_KEYS.customDraft);
    assert.equal(readStorageJson(STORAGE_KEYS.customDraft, null), null);
  });

  await check('FrappeTailorAdapter চুক্তি: ডেমো অ্যাকাউন্ট খালি ও লগইন fail-closed', async () => {
    const frappe = new FrappeTailorAdapter('/api');
    const accounts = await frappe.listDemoAuthAccounts();
    assert.deepEqual(accounts, []);
    await assert.rejects(
      () => frappe.loginWithCredentials('01700000001', '1234'),
      (err: unknown) => err instanceof ServiceError && err.code === 'NETWORK',
    );
  });

  await mock.resetDemoData();
  console.log(`\nALL ${passed} AUTH & STORAGE TESTS PASSED`);
}

runAuthAndStorageTests().catch((err) => {
  console.error('AUTH & STORAGE TEST FAILED:', err);
  process.exit(1);
});
