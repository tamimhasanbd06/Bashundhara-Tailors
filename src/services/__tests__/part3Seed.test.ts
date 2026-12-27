import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { SEED_TABLE_NAMES, SeedTableName } from '../../server/seedCatalogBuilder';
import {
  LEGACY_TABLE_ADAPTER_MAP,
  ensureNormalizedSeedFiles,
  readSeedTable,
} from '../../server/seedRepository';

async function runPart3SeedTests() {
  let passed = 0;
  const check = async (name: string, fn: () => void | Promise<void>) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  await check('All 42 DB-table-named JSON files exist in database/seed/ and seeding is idempotent', async () => {
    assert.equal(SEED_TABLE_NAMES.length, 42);
    const secondRun = await ensureNormalizedSeedFiles();
    assert.equal(secondRun.created.length, 0, 'Idempotent re-run must not recreate existing files');
    assert.equal(secondRun.skipped.length, 42);

    for (const table of SEED_TABLE_NAMES) {
      const fullPath = path.resolve(process.cwd(), 'database', 'seed', `${table}.json`);
      assert.ok(existsSync(fullPath), `Missing seed JSON file: ${table}.json`);
      const rows = await readSeedTable(table);
      assert.ok(rows.length > 0, `Seed table ${table}.json must not be empty`);
      for (const row of rows) {
        assert.ok(typeof row.id === 'string' && row.id.length > 0, `${table}: missing id`);
        assert.ok(typeof row.created_at === 'string' && row.created_at.length > 0, `${table}: missing created_at`);
        assert.ok(typeof row.updated_at === 'string' && row.updated_at.length > 0, `${table}: missing updated_at`);
        assert.ok(typeof row.status === 'string' && row.status.length > 0, `${table}: missing status`);
        assert.ok(typeof row.version === 'number' && row.version >= 1, `${table}: invalid version`);
      }
    }
  });

  await check('Exact Part 3/5 counts: 50 garments across 9 categories, 15 fabrics, 75 variants, 10 customers, 5 employees, 1 admin, 5 suppliers, 30 orders, 20 invoices', async () => {
    const garments = await readSeedTable<Record<string, unknown> & { id: string; created_at: string; updated_at: string; status: string; version: number; category_slug: string; name_bn: string; name_en: string; description_bn: string; description_en: string; sku: string; tailoring_charge_bdt: number; yards_required: number; image_url: string }>('garments');
    assert.equal(garments.length, 50);

    const expectedCounts: Record<string, number> = {
      shirt: 6,
      trousers: 6,
      pajama: 5,
      blazer: 5,
      blazer_trousers: 5,
      waistcoat: 5,
      panjabi: 6,
      jubba: 6,
      sherwani: 6,
    };
    const actualCounts: Record<string, number> = {};
    for (const g of garments) {
      actualCounts[g.category_slug] = (actualCounts[g.category_slug] ?? 0) + 1;
      assert.ok(g.name_bn && g.name_en && g.description_bn && g.description_en, `${g.id} missing bilingual fields`);
      assert.ok(g.sku && g.tailoring_charge_bdt > 0 && g.yards_required > 0, `${g.id} missing sku/pricing/yards`);
    }
    assert.deepEqual(actualCounts, expectedCounts);

    const fabricCats = await readSeedTable('fabric_categories');
    assert.equal(fabricCats.length, 5);
    const fabrics = await readSeedTable('fabrics');
    assert.equal(fabrics.length, 15);
    const variants = await readSeedTable<Record<string, unknown> & { id: string; created_at: string; updated_at: string; status: string; version: number; fabric_id: string }>('fabric_variants');
    assert.equal(variants.length, 75);
    const byFabric = new Map<string, number>();
    for (const v of variants) byFabric.set(v.fabric_id, (byFabric.get(v.fabric_id) ?? 0) + 1);
    for (const f of fabrics) assert.ok((byFabric.get(f.id) ?? 0) >= 5, `${f.id} has fewer than 5 color variants`);

    const customers = await readSeedTable('customers');
    assert.equal(customers.length, 10);
    const employees = await readSeedTable('employees');
    assert.equal(employees.length, 5);
    const users = await readSeedTable<{ id: string; created_at: string; updated_at: string; status: string; version: number; account_type: string }>('users');
    assert.equal(users.filter((u) => u.account_type === 'admin').length, 1);
    const suppliers = await readSeedTable('suppliers');
    assert.equal(suppliers.length, 5);
    const orders = await readSeedTable('orders');
    assert.equal(orders.length, 30);
    const invoices = await readSeedTable<{ id: string; created_at: string; updated_at: string; status: string; version: number; due_schedule: string }>('sales_invoices');
    assert.equal(invoices.length, 20);
    assert.ok(invoices.some((i) => i.status === 'paid'));
    assert.ok(invoices.some((i) => i.status === 'partial'));
    assert.ok(invoices.some((i) => i.status === 'unpaid'));
    assert.ok(invoices.some((i) => i.due_schedule === 'overdue'));
    assert.ok(invoices.some((i) => i.due_schedule === 'upcoming'));
  });

  await check('Referential integrity, balanced journal entries, zero plaintext passwords in login.json, and zero broken local image assets', async () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const urlChecks: Array<{ table: SeedTableName; field: string }> = [
      { table: 'garments', field: 'image_url' },
      { table: 'garment_images', field: 'url' },
      { table: 'fabrics', field: 'image_url' },
      { table: 'fabric_variants', field: 'image_url' },
      { table: 'colors', field: 'swatch_image_url' },
    ];
    let checkedUrls = 0;
    for (const { table, field } of urlChecks) {
      const rows = await readSeedTable<Record<string, unknown> & { id: string; created_at: string; updated_at: string; status: string; version: number }>(table);
      for (const r of rows) {
        const url = String(r[field] ?? '');
        assert.ok(url.startsWith('/assets/'), `${table}.${r.id}.${field} must use local /assets/ path, got: ${url}`);
        const diskPath = path.join(publicDir, url.replace(/^\/+/, ''));
        assert.ok(existsSync(diskPath), `Broken image asset referenced by ${table}.${r.id}: ${url}`);
        checkedUrls += 1;
      }
    }
    assert.ok(checkedUrls >= 200);

    // Ensure login.json contains ONLY synthetic placeholders (no plaintext passwords)
    const logins = await readSeedTable<{ id: string; created_at: string; updated_at: string; status: string; version: number; password_hash: string; is_demo_seed_only: boolean }>('login');
    for (const l of logins) {
      assert.equal(l.is_demo_seed_only, true);
      assert.ok(l.password_hash.startsWith('DISABLED_SYNTHETIC_SEED_HASH'), `Unexpected password_hash in seed login.json: ${l.id}`);
    }

    // Balanced double-entry journal entries
    const journals = await readSeedTable<{ id: string; created_at: string; updated_at: string; status: string; version: number; total_debit_bdt: number; total_credit_bdt: number; lines: Array<{ debit_bdt: number; credit_bdt: number }> }>('journal_entries');
    for (const j of journals) {
      const dr = j.lines.reduce((s, l) => s + l.debit_bdt, 0);
      const cr = j.lines.reduce((s, l) => s + l.credit_bdt, 0);
      assert.equal(dr, cr, `Unbalanced journal ${j.id}`);
      assert.equal(dr, j.total_debit_bdt);
      assert.equal(cr, j.total_credit_bdt);
    }

    // Verify foreign keys on orders, invoices, order_items
    const customerIds = new Set((await readSeedTable('customers')).map((c) => c.id));
    const garmentIds = new Set((await readSeedTable('garments')).map((g) => g.id));
    const fabricIds = new Set((await readSeedTable('fabrics')).map((f) => f.id));
    const orderIds = new Set((await readSeedTable('orders')).map((o) => o.id));
    const orders = await readSeedTable<{ id: string; created_at: string; updated_at: string; status: string; version: number; customer_id: string }>('orders');
    for (const o of orders) assert.ok(customerIds.has(o.customer_id), `Order ${o.id} references unknown customer`);
    const items = await readSeedTable<{ id: string; created_at: string; updated_at: string; status: string; version: number; order_id: string; garment_id: string; fabric_id: string }>('order_items');
    for (const oi of items) {
      assert.ok(orderIds.has(oi.order_id));
      assert.ok(garmentIds.has(oi.garment_id));
      assert.ok(fabricIds.has(oi.fabric_id));
    }

    // Brand verification & exclusion guard
    const settingsRaw = await readFile(path.resolve(process.cwd(), 'database', 'seed', 'settings.json'), 'utf8');
    assert.ok(settingsRaw.includes('61571978537828'));
    assert.ok(settingsRaw.includes('মো. জসিম উদ্দিন'));
    assert.ok(settingsRaw.includes('"home_measurement_enabled": false'));
    assert.ok(!settingsRaw.includes('পাইনাদী'));
    assert.ok(!settingsRaw.includes('ডরিক'));
    assert.ok(LEGACY_TABLE_ADAPTER_MAP.garments.legacySrcDataFile === 'src/data/garments_catalog.json');
  });

  console.log(`\nALL ${passed} PART 3 SEED VERIFICATION TESTS PASSED.`);
}

runPart3SeedTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
