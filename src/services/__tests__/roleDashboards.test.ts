import assert from 'node:assert/strict';
import {
  findEmployeeByRole,
  getAdminDataset,
  getCatalogGarmentOptions,
  getCustomerDirectory,
  getEmployeeDirectory,
  isAdminRole,
  isStaffRole,
} from '../roleData';
import { resolvePostLoginTarget } from '../../components/account/accountHelpers';

async function runRoleDashboardTests() {
  let passed = 0;
  const check = (name: string, fn: () => void) => {
    fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  check('admin.json: প্রোফাইল, demoPin, redirectPath, শাখা ও L05-মুক্ত নীতি', () => {
    const admin = getAdminDataset();
    assert.equal(admin.adminProfile.email, 'admin@gmail.com');
    assert.equal(admin.adminProfile.demoPin, '1234');
    assert.equal(admin.adminProfile.redirectPath, '/admin');
    assert.equal(admin.shopSettings.branches.length, 3);
    assert.ok(admin.adminProfile.permissions.includes('admin.all'));
    assert.ok(admin.shopSettings.measurementPolicyBn.includes('বাসায় গিয়ে মাপ সেবা নেই'));
  });

  check('employee.json: ৪ জন কর্মী, demoPin ও প্রধান মাস্টার প্রোফাইল', () => {
    const employees = getEmployeeDirectory();
    assert.equal(employees.length, 4);
    assert.equal(employees[0].email, 'employee@gmail.com');
    assert.ok(employees.every((e) => e.demoPin === '1234' && e.redirectPath === '/employee'));
    assert.equal(findEmployeeByRole('master')?.id, 'EMP-01');
  });

  check('customer.json: ৪ জন গ্রাহক, L05-মুক্ত মাপ পদ্ধতি ও C1/C2 সামঞ্জস্য', () => {
    const customers = getCustomerDirectory();
    assert.equal(customers.length, 4);
    assert.ok(
      customers.every(
        (c) =>
          c.demoPin === '1234' &&
          c.redirectPath === '/account' &&
          (c.measurementMethod === 'shop_visit' || c.measurementMethod === 'online_self'),
      ),
    );
    const c1 = customers.find((c) => c.id === 'C1');
    const c2 = customers.find((c) => c.id === 'C2');
    assert.ok(c1 && c2);
    assert.equal(c1.email, 'customer@gmail.com');
    assert.equal(c1.totalDueMinor, 150000);
    assert.equal(c2.totalOrders, 0);
  });

  check('catalog-garment-options.json: ১২টি নতুন পোশাকের অপশন উপস্থিত', () => {
    const options = getCatalogGarmentOptions();
    assert.equal(options.length, 12);
    assert.equal(options[0].id, 'G-01');
    assert.equal(options[11].id, 'G-12');
    assert.ok(options.some((o) => o.name.includes('শেরওয়ানি')));
    assert.ok(options.some((o) => o.name.includes('ব্লেজার')));
  });

  check('RBAC গার্ড ও রোল-ভিত্তিক রিডাইরেক্ট সুরক্ষা', () => {
    assert.equal(isAdminRole('owner'), true);
    assert.equal(isAdminRole('manager'), true);
    assert.equal(isAdminRole('master'), false);
    assert.equal(isAdminRole('customer'), false);

    assert.equal(isStaffRole('master'), true);
    assert.equal(isStaffRole('customer'), false);
    assert.equal(isStaffRole('guest'), false);

    assert.equal(resolvePostLoginTarget('/admin', 'customer', '/account'), '/account');
    assert.equal(resolvePostLoginTarget('/admin', 'master', '/employee'), '/employee');
    assert.equal(resolvePostLoginTarget('/admin', 'owner', '/admin'), '/admin');
    assert.equal(resolvePostLoginTarget('/account', 'master', '/employee'), '/employee');
  });

  console.log(`\nALL ${passed} ROLE DASHBOARD TESTS PASSED`);
}

runRoleDashboardTests().catch((err) => {
  console.error('ROLE DASHBOARD TEST FAILED:', err);
  process.exit(1);
});
