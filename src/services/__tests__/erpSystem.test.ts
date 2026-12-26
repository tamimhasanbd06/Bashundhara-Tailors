import assert from 'node:assert/strict';
import { computeErpAccountingSummary, computeOrderMath } from '../accounting';
import {
  assertAdminEmployeeAccess,
  authenticateFromAuthJson,
  createErpEmployee,
  getSeedErpState,
  recordBankTransfer,
  toggleBankTxReconciled,
} from '../erpStore';
import { resetMemoryStorageForTests } from '../localStorageStore';

async function runErpSystemTests() {
  let passed = 0;
  const check = (name: string, fn: () => void) => {
    resetMemoryStorageForTests();
    fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  check('DB JSON datasets: >=50 garments, 9 categories, >=5 fabrics, >=5 colors each, >=10 customers, >=5 employees', () => {
    const seed = getSeedErpState();
    assert.ok(seed.garments.length >= 50, `Expected >=50 garments, got ${seed.garments.length}`);
    const categories = new Set(seed.garments.map((g) => g.category));
    for (const req of ['shirt', 'pant', 'pajama', 'blazer', 'blazer_pant', 'koti', 'panjabi', 'jubba', 'sherwani']) {
      assert.ok(categories.has(req), `Missing garment category: ${req}`);
    }
    assert.ok(seed.fabricCategories.length >= 5);
    for (const fc of seed.fabricCategories) {
      const count = seed.fabricColors.filter((c) => c.fabric_id === fc.id).length;
      assert.ok(count >= 5, `Fabric ${fc.id} needs >=5 colors, got ${count}`);
    }
    assert.ok(seed.customers.length >= 10);
    assert.ok(seed.employees.length >= 5);
    assert.ok(seed.suppliers.length >= 4);
    assert.ok(seed.bankAccounts.length >= 4);
  });

  check('Accounting math: order totals, COGS, gross profit, payroll, supplier payable & bank balance', () => {
    const ord = computeOrderMath({
      subtotal_bdt: 2000,
      discount_bdt: 200,
      tax_rate_percent: 5,
      advance_bdt: 1000,
      tailoring_charge_bdt: 1200,
      fabric_cost_bdt: 800,
    });
    assert.equal(ord.taxable_bdt, 1800);
    assert.equal(ord.tax_bdt, 90);
    assert.equal(ord.total_bdt, 1890);
    assert.equal(ord.due_bdt, 890);
    assert.equal(ord.cogs_bdt, 800 + Math.round(1200 * 0.55));
    assert.equal(ord.gross_profit_bdt, 1890 - ord.cogs_bdt);

    const seed = getSeedErpState();
    const summary = computeErpAccountingSummary({
      orders: seed.orders,
      employees: seed.employees,
      suppliers: seed.suppliers,
      bankAccounts: seed.bankAccounts,
      bankTransactions: seed.bankTransactions,
    });
    assert.ok(summary.revenue_total_bdt > 0);
    assert.ok(summary.payroll_monthly_bdt > 0);
    assert.ok(summary.supplier_payable_bdt > 0);
    assert.ok(summary.bank_total_balance_bdt > 0);
    assert.equal(
      summary.net_cash_position_bdt,
      summary.bank_total_balance_bdt + summary.customer_due_total_bdt - summary.supplier_payable_bdt,
    );
  });

  check('Auth JSON login: supports email or phone + role-group enforcement', () => {
    assert.equal(authenticateFromAuthJson('admin@gmail.com', '1234', 'admin')?.role, 'owner');
    assert.equal(authenticateFromAuthJson('01711000001', '1234', 'admin')?.role, 'owner');
    assert.equal(authenticateFromAuthJson('employee@gmail.com', '1234', 'employee')?.role, 'master');
    assert.equal(authenticateFromAuthJson('customer@gmail.com', '1234', 'customer')?.role, 'customer');
    // Role mismatch must be rejected
    assert.equal(authenticateFromAuthJson('employee@gmail.com', '1234', 'admin'), null);
    assert.equal(authenticateFromAuthJson('customer@gmail.com', '1234', 'employee'), null);
    assert.equal(authenticateFromAuthJson('admin@gmail.com', 'wrong', 'admin'), null);
  });

  check('RBAC: only Admin can create employees; Employee role is blocked in service layer', () => {
    const seed = getSeedErpState();
    assert.throws(() => assertAdminEmployeeAccess('master'));
    assert.throws(() => assertAdminEmployeeAccess('customer'));
    assert.throws(() =>
      createErpEmployee(seed, 'tailor', {
        name_bn: 'টেস্ট',
        name_en: 'Test',
        role: 'tailor',
        designation_bn: 'দর্জি',
        designation_en: 'Tailor',
        branch_bn: 'মাদানী নগর',
        email: 't@example.test',
        phone: '01700009999',
        salary_bdt: 15000,
      }),
    );
    const updated = createErpEmployee(seed, 'owner', {
      name_bn: 'নতুন কারিগর',
      name_en: 'New Tailor',
      role: 'tailor',
      designation_bn: 'দর্জি',
      designation_en: 'Tailor',
      branch_bn: 'মাদানী নগর',
      email: 'newtailor@example.test',
      phone: '01700008888',
      salary_bdt: 18000,
    });
    assert.equal(updated.employees.length, seed.employees.length + 1);
  });

  check('Bank accounting: inter-account transfer updates balances & reconciliation toggles', () => {
    const seed = getSeedErpState();
    const fromBefore = seed.bankAccounts[0].balance_bdt;
    const toBefore = seed.bankAccounts[1].balance_bdt;
    const after = recordBankTransfer(seed, seed.bankAccounts[0].id, seed.bankAccounts[1].id, 5000, 'জমা');
    assert.equal(after.bankAccounts[0].balance_bdt, fromBefore - 5000);
    assert.equal(after.bankAccounts[1].balance_bdt, toBefore + 5000);

    const tx = after.bankTransactions.find((x) => !x.reconciled);
    assert.ok(tx);
    const rec = toggleBankTxReconciled(after, tx.id);
    assert.equal(rec.bankTransactions.find((x) => x.id === tx.id)?.reconciled, true);
  });

  console.log(`\nALL ${passed} ERP SYSTEM TESTS PASSED`);
}

runErpSystemTests().catch((err) => {
  console.error('ERP SYSTEM TEST FAILED:', err);
  process.exit(1);
});
