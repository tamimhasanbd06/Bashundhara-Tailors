import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { GET as healthGET } from '../../app/api/health/route';
import { GET as readymadeGET } from '../../app/api/commerce/readymade/route';
import { GET as readymadeDetailGET } from '../../app/api/commerce/readymade/[slug]/route';
import { GET as customTailoringGET } from '../../app/api/commerce/custom-tailoring/route';
import { GET as invoiceGET } from '../../app/api/commerce/orders/[id]/invoice/route';
import { POST as orderPOST } from '../../app/api/commerce/orders/route';
import { POST as paymentPOST } from '../../app/api/commerce/payments/route';
import { resetStorageModeForTests } from '../../server/jsonDb';

async function main() {
  const prevVercel = process.env.VERCEL;
  const prevStorageMode = process.env.BT_STORAGE_MODE;
  const prevAppMode = process.env.APP_MODE;

  try {
    // Simulate clean Vercel read-only serverless environment (no disk writes allowed)
    process.env.VERCEL = '1';
    process.env.BT_STORAGE_MODE = 'memory';
    process.env.APP_MODE = 'demo';
    resetStorageModeForTests();

    // 1. Health endpoint reports honest ephemeral demo storage and full counts
    const healthRes = await healthGET();
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get('X-BT-Storage-Mode'), 'ephemeral_memory_demo');
    const health = await healthRes.json();
    assert.equal(health.ok, true);
    assert.equal(health.app_mode, 'demo');
    assert.equal(health.payment_mode, 'simulation');
    assert.equal(health.storage_mode, 'ephemeral_memory_demo');
    assert.equal(health.durable_storage, false);
    assert.equal(health.counts.rm_categories, 7);
    assert.equal(health.counts.rm_products, 28);
    assert.equal(health.counts.rm_variants, 290);
    assert.equal(health.counts.rm_images, 86);
    assert.equal(health.counts.ct_countries, 5);
    assert.equal(health.counts.ct_fabrics, 10);
    assert.equal(health.counts.ct_garments, 7);
    assert.equal(health.counts.ct_design_options, 31);
    assert.equal(health.counts.ct_design_values, 69);

    // 2. Readymade catalog loads fully from bundled deployment snapshot
    const rmRes = await readymadeGET(new NextRequest('http://127.0.0.1:3000/api/commerce/readymade'));
    assert.equal(rmRes.status, 200);
    assert.equal(rmRes.headers.get('X-BT-Storage-Mode'), 'ephemeral_memory_demo');
    const rm = await rmRes.json();
    assert.equal(rm.categories.length, 7);
    assert.equal(rm.products.length, 28);

    // 3. Readymade product detail loads by slug
    const firstSlug = rm.products[0].slug;
    const detailRes = await readymadeDetailGET(
      new NextRequest(`http://127.0.0.1:3000/api/commerce/readymade/${firstSlug}`),
      { params: Promise.resolve({ slug: firstSlug }) },
    );
    assert.equal(detailRes.status, 200);
    const detail = await detailRes.json();
    assert.equal(detail.slug, firstSlug);
    assert.ok(detail.variants.length > 0);
    assert.ok(detail.images.length > 0);

    // 4. Custom tailoring catalog loads completely
    const ctRes = await customTailoringGET(
      new NextRequest('http://127.0.0.1:3000/api/commerce/custom-tailoring'),
    );
    assert.equal(ctRes.status, 200);
    const ct = await ctRes.json();
    assert.equal(ct.countries.length, 5);
    assert.equal(ct.fabrics.length, 10);
    assert.equal(ct.garments.length, 7);
    assert.equal(ct.options.length, 31);
    assert.equal(ct.values.length, 69);

    // 5. Invoice endpoint enforces auth (401 when anonymous)
    const invRes = await invoiceGET(
      new NextRequest('http://127.0.0.1:3000/api/commerce/orders/CMO-TEST/invoice'),
      { params: Promise.resolve({ id: 'CMO-TEST' }) },
    );
    assert.equal(invRes.status, 401);

    // 6. Mandatory payment gate rejects unpaid direct order confirmation (402)
    const inStockVariant = detail.variants.find((v: { stock_qty: number }) => v.stock_qty > 0);
    assert.ok(inStockVariant, 'Expected at least one in-stock variant');
    const unpaidRes = await orderPOST(
      new NextRequest('http://127.0.0.1:3000/api/commerce/orders', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          host: '127.0.0.1:3000',
          origin: 'http://127.0.0.1:3000',
        },
        body: JSON.stringify({
          customer_name: 'Vercel Parity Test',
          customer_phone: '01711223344',
          delivery_method: 'pickup',
          payment_method: 'bkash',
          readymade_items: [{ variant_id: inStockVariant.id, qty: 1 }],
          idempotency_key: 'vercel-parity-unpaid-test',
        }),
      }),
    );
    assert.equal(unpaidRes.status, 402);

    // 6b. Complete simulated payment intent first, then confirm order (201)
    const piRes = await paymentPOST(
      new NextRequest('http://127.0.0.1:3000/api/commerce/payments', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-requested-with': 'bt-test' },
        body: JSON.stringify({
          action: 'create',
          provider: 'bkash',
          delivery_method: 'pickup',
          readymade_items: [{ variant_id: inStockVariant.id, qty: 1 }],
          idempotency_key: 'vercel-parity-pi-1',
        }),
      }),
    );
    assert.equal(piRes.status, 201);
    const piData = await piRes.json();
    const verifyRes = await paymentPOST(
      new NextRequest('http://127.0.0.1:3000/api/commerce/payments', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-requested-with': 'bt-test' },
        body: JSON.stringify({
          action: 'verify',
          provider: 'bkash',
          payment_id: piData.payment.payment_id,
          outcome: 'success',
        }),
      }),
    );
    assert.equal(verifyRes.status, 200);
    const verifiedPi = await verifyRes.json();
    assert.equal(verifiedPi.payment.status, 'SIMULATED_SUCCESS');

    const orderRes = await orderPOST(
      new NextRequest('http://127.0.0.1:3000/api/commerce/orders', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          host: '127.0.0.1:3000',
          origin: 'http://127.0.0.1:3000',
        },
        body: JSON.stringify({
          customer_name: 'Vercel Parity Test',
          customer_phone: '01711223344',
          delivery_method: 'pickup',
          payment_method: 'bkash',
          payment_intent_id: piData.payment.payment_id,
          readymade_items: [{ variant_id: inStockVariant.id, qty: 1 }],
          idempotency_key: 'vercel-parity-test-1',
        }),
      }),
    );
    assert.equal(orderRes.status, 201);
    const orderPayload = await orderRes.json();
    assert.equal(orderPayload.persistence_mode, 'ephemeral_memory_demo');
    assert.equal(orderPayload.durable_storage, false);
    assert.equal(orderPayload.order.is_payment_simulation, true);
    assert.equal(orderPayload.order.payment_status, 'SIMULATED_SUCCESS');
    assert.equal(orderPayload.order.payment_id, piData.payment.payment_id);

    // 7. No private JSON files leaked into public/
    const publicDir = path.resolve(process.cwd(), 'public');
    for (const forbidden of ['login.json', 'users.json', 'customers.json', 'employees.json', 'orders.json', 'commerce_orders.json']) {
      assert.equal(existsSync(path.resolve(publicDir, forbidden)), false, `Private file leaked to public/${forbidden}`);
    }

    console.log('PASS • Vercel read-only deployment parity verified across health, readymade, custom tailoring, invoice RBAC, and ephemeral demo checkout');
  } finally {
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
    if (prevStorageMode === undefined) delete process.env.BT_STORAGE_MODE;
    else process.env.BT_STORAGE_MODE = prevStorageMode;
    if (prevAppMode === undefined) delete process.env.APP_MODE;
    else process.env.APP_MODE = prevAppMode;
    resetStorageModeForTests();
  }
}

main().catch((err) => {
  console.error('VERCEL_PARITY_TEST_FAILED:', err);
  process.exit(1);
});
