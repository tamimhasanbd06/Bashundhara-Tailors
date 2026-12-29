import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { GET as readymadeGET } from '../../app/api/commerce/readymade/route';
import { GET as readymadeDetailGET } from '../../app/api/commerce/readymade/[slug]/route';
import { GET as customTailoringGET } from '../../app/api/commerce/custom-tailoring/route';
import { POST as orderPOST } from '../../app/api/commerce/orders/route';
import { GET as paymentGET, POST as paymentPOST } from '../../app/api/commerce/payments/route';
import { resetStorageModeForTests } from '../../server/jsonDb';
import { getPaymentAdapter, PAYMENT_PROVIDERS } from '../../server/paymentProviders';
import { I18N_DICT, localizeApiError } from '../i18n';

async function postJson(
  handler: (req: NextRequest) => Promise<Response>,
  url: string,
  body: unknown,
) {
  return handler(
    new NextRequest(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'bt-test',
        host: '127.0.0.1:3000',
        origin: 'http://127.0.0.1:3000',
      },
      body: JSON.stringify(body),
    }),
  );
}

async function main() {
  const prevStorageMode = process.env.BT_STORAGE_MODE;
  const prevVercel = process.env.VERCEL;
  const prevPaymentMode = process.env.PAYMENT_MODE;
  const prevLiveFlag = process.env.ENABLE_LIVE_PAYMENTS;

  try {
    process.env.VERCEL = '1';
    process.env.BT_STORAGE_MODE = 'memory';
    delete process.env.PAYMENT_MODE;
    delete process.env.ENABLE_LIVE_PAYMENTS;
    resetStorageModeForTests();

    // Load a valid in-stock variant from bundled catalog
    const rm = await (await readymadeGET(new NextRequest('http://127.0.0.1:3000/api/commerce/readymade'))).json();
    const firstSlug = rm.products[0].slug;
    const detail = await (
      await readymadeDetailGET(
        new NextRequest(`http://127.0.0.1:3000/api/commerce/readymade/${firstSlug}`),
        { params: Promise.resolve({ slug: firstSlug }) },
      )
    ).json();
    const variant = detail.variants.find((v: { stock_qty: number }) => v.stock_qty >= 2);
    assert.ok(variant, 'Need variant with stock >= 2');

    // 1. Provider directory exposes all 7 required methods
    const listRes = await paymentGET(new NextRequest('http://127.0.0.1:3000/api/commerce/payments'));
    assert.equal(listRes.status, 200);
    const listData = await listRes.json();
    assert.equal(listData.payment_mode, 'simulation');
    assert.equal(listData.live_payments_enabled, false);
    assert.deepEqual(
      PAYMENT_PROVIDERS.map((p) => p.id),
      ['sslcommerz', 'bank_transfer', 'bkash', 'nagad', 'rocket', 'upay', 'cash'],
    );
    console.log('PASS • All 7 payment providers listed in simulation mode');

    // 2. Mandatory server-side payment gate blocks direct order without payment intent
    const noPiRes = await postJson(orderPOST, 'http://127.0.0.1:3000/api/commerce/orders', {
      customer_name: 'Gate Check',
      customer_phone: '01700001111',
      delivery_method: 'pickup',
      payment_method: 'sslcommerz',
      readymade_items: [{ variant_id: variant.id, qty: 1 }],
      idempotency_key: 'p9b-no-pi',
    });
    assert.equal(noPiRes.status, 402);
    console.log('PASS • Missing payment intent rejected with 402');

    // 3. Test every provider through create -> initiate -> verify -> status separation
    for (const p of PAYMENT_PROVIDERS) {
      const created = await (
        await postJson(paymentPOST, 'http://127.0.0.1:3000/api/commerce/payments', {
          action: 'create',
          provider: p.id,
          bank_code: p.id === 'bank_transfer' ? 'city_bank_demo' : undefined,
          delivery_method: 'pickup',
          readymade_items: [{ variant_id: variant.id, qty: 1 }],
          idempotency_key: `p9b-prov-${p.id}`,
        })
      ).json();
      assert.equal(created.payment.status, 'PAYMENT_PENDING');
      assert.equal(created.payment.payment_mode, 'simulation');

      const inited = await (
        await postJson(paymentPOST, 'http://127.0.0.1:3000/api/commerce/payments', {
          action: 'initiate',
          provider: p.id,
          payment_id: created.payment.payment_id,
        })
      ).json();
      assert.equal(inited.payment.status, 'PROCESSING');

      const verified = await (
        await postJson(paymentPOST, 'http://127.0.0.1:3000/api/commerce/payments', {
          action: 'verify',
          provider: p.id,
          payment_id: created.payment.payment_id,
          outcome: 'success',
        })
      ).json();
      assert.equal(verified.payment.status, 'SIMULATED_SUCCESS');
      assert.notEqual(verified.payment.status, 'VERIFIED_PAID');
    }
    console.log('PASS • All 7 providers complete simulation lifecycle cleanly without claiming VERIFIED_PAID');

    // 4. Failed and cancelled payments remain blocked (402)
    const failPi = await (
      await postJson(paymentPOST, 'http://127.0.0.1:3000/api/commerce/payments', {
        action: 'create',
        provider: 'nagad',
        delivery_method: 'pickup',
        readymade_items: [{ variant_id: variant.id, qty: 1 }],
        idempotency_key: 'p9b-fail-pi',
      })
    ).json();
    await postJson(paymentPOST, 'http://127.0.0.1:3000/api/commerce/payments', {
      action: 'verify',
      provider: 'nagad',
      payment_id: failPi.payment.payment_id,
      outcome: 'failed',
    });
    const blockedFailRes = await postJson(orderPOST, 'http://127.0.0.1:3000/api/commerce/orders', {
      customer_name: 'Fail Check',
      customer_phone: '01700001112',
      delivery_method: 'pickup',
      payment_method: 'nagad',
      payment_intent_id: failPi.payment.payment_id,
      readymade_items: [{ variant_id: variant.id, qty: 1 }],
      idempotency_key: 'p9b-order-fail',
    });
    assert.equal(blockedFailRes.status, 402);

    const cancelPi = await (
      await postJson(paymentPOST, 'http://127.0.0.1:3000/api/commerce/payments', {
        action: 'create',
        provider: 'rocket',
        delivery_method: 'pickup',
        readymade_items: [{ variant_id: variant.id, qty: 1 }],
        idempotency_key: 'p9b-cancel-pi',
      })
    ).json();
    await postJson(paymentPOST, 'http://127.0.0.1:3000/api/commerce/payments', {
      action: 'cancel',
      provider: 'rocket',
      payment_id: cancelPi.payment.payment_id,
    });
    const blockedCancelRes = await postJson(orderPOST, 'http://127.0.0.1:3000/api/commerce/orders', {
      customer_name: 'Cancel Check',
      customer_phone: '01700001113',
      delivery_method: 'pickup',
      payment_method: 'rocket',
      payment_intent_id: cancelPi.payment.payment_id,
      readymade_items: [{ variant_id: variant.id, qty: 1 }],
      idempotency_key: 'p9b-order-cancel',
    });
    assert.equal(blockedCancelRes.status, 402);
    console.log('PASS • FAILED and CANCELLED payments remain strictly blocked (402)');

    // 5. Fingerprint / total tampering rejected (402)
    const okPi = await (
      await postJson(paymentPOST, 'http://127.0.0.1:3000/api/commerce/payments', {
        action: 'create',
        provider: 'upay',
        delivery_method: 'pickup',
        readymade_items: [{ variant_id: variant.id, qty: 1 }],
        idempotency_key: 'p9b-ok-pi',
      })
    ).json();
    await postJson(paymentPOST, 'http://127.0.0.1:3000/api/commerce/payments', {
      action: 'verify',
      provider: 'upay',
      payment_id: okPi.payment.payment_id,
      outcome: 'success',
    });
    const tamperRes = await postJson(orderPOST, 'http://127.0.0.1:3000/api/commerce/orders', {
      customer_name: 'Tamper Check',
      customer_phone: '01700001114',
      delivery_method: 'courier_bd',
      delivery_address: 'Dhaka, Bangladesh 1205',
      payment_method: 'upay',
      payment_intent_id: okPi.payment.payment_id,
      readymade_items: [{ variant_id: variant.id, qty: 1 }],
      idempotency_key: 'p9b-order-tamper',
    });
    assert.equal(tamperRes.status, 402);

    // 6. Matching order succeeds, idempotent retry replays, reusing payment intent on new order returns 409
    const confirmed1 = await postJson(orderPOST, 'http://127.0.0.1:3000/api/commerce/orders', {
      customer_name: 'Valid Buyer',
      customer_phone: '01700001115',
      delivery_method: 'pickup',
      payment_method: 'upay',
      payment_intent_id: okPi.payment.payment_id,
      readymade_items: [{ variant_id: variant.id, qty: 1 }],
      idempotency_key: 'p9b-order-valid',
    });
    assert.equal(confirmed1.status, 201);
    const ord1Data = await confirmed1.json();
    assert.equal(ord1Data.order.payment_status, 'SIMULATED_SUCCESS');

    const replay = await postJson(orderPOST, 'http://127.0.0.1:3000/api/commerce/orders', {
      customer_name: 'Valid Buyer',
      customer_phone: '01700001115',
      delivery_method: 'pickup',
      payment_method: 'upay',
      payment_intent_id: okPi.payment.payment_id,
      readymade_items: [{ variant_id: variant.id, qty: 1 }],
      idempotency_key: 'p9b-order-valid',
    });
    assert.equal(replay.status, 200);
    const replayData = await replay.json();
    assert.equal(replayData.replayed, true);
    assert.equal(replayData.order.id, ord1Data.order.id);

    const reuseRes = await postJson(orderPOST, 'http://127.0.0.1:3000/api/commerce/orders', {
      customer_name: 'Reuse Attacker',
      customer_phone: '01700001116',
      delivery_method: 'pickup',
      payment_method: 'upay',
      payment_intent_id: okPi.payment.payment_id,
      readymade_items: [{ variant_id: variant.id, qty: 1 }],
      idempotency_key: 'p9b-order-reuse',
    });
    assert.equal(reuseRes.status, 409);
    console.log('PASS • Tampering blocked (402), retry idempotent (200), payment reuse blocked (409)');

    // 7. Pending showroom measurement remains an unpaid quotation without requiring upfront payment
    const ct = await (
      await customTailoringGET(new NextRequest('http://127.0.0.1:3000/api/commerce/custom-tailoring'))
    ).json();
    const garment = ct.garments[0];
    const compat = ct.compat.find((c: { garment_type_id: string }) => c.garment_type_id === garment.id);
    assert.ok(compat, 'Expected compatible fabric rule');
    const fabric = ct.fabrics.find((f: { id: string }) => f.id === compat.fabric_id);
    const fabVar = fabric?.variants?.find((v: { stock_yards: number }) => v.stock_yards >= 5);
    assert.ok(fabVar, 'Expected fabric variant with >= 5 yards');

    const showroomRes = await postJson(orderPOST, 'http://127.0.0.1:3000/api/commerce/orders', {
      customer_name: 'Showroom Customer',
      customer_phone: '01700001117',
      delivery_method: 'pickup',
      payment_method: 'cash',
      idempotency_key: 'p9b-showroom-quote',
      custom_config: {
        country_id: fabric.country_id,
        garment_type_id: garment.id,
        fabric_id: compat.fabric_id,
        fabric_variant_id: fabVar.id,
        option_selections: {},
        measurement_method: 'showroom',
        measurement_unit: 'in',
        measurements_in: {},
        qty: 1,
      },
    });
    assert.equal(showroomRes.status, 201);
    const showroomData = await showroomRes.json();
    assert.equal(showroomData.order.stage, 'measurement_pending');
    assert.equal(showroomData.order.measurement_pending, true);
    assert.equal(showroomData.order.price_confirmed, false);
    assert.equal(showroomData.order.payment_status, 'unpaid');
    console.log('PASS • Showroom measurement request saved as unpaid pending quotation');

    // 8. Fail-closed live mode never falls back to simulation
    process.env.PAYMENT_MODE = 'live';
    process.env.ENABLE_LIVE_PAYMENTS = 'true';
    const liveAdapter = getPaymentAdapter('sslcommerz');
    await assert.rejects(
      () =>
        liveAdapter.createPaymentIntent({
          provider: 'sslcommerz',
          amount_bdt: 1000,
          customer_ref: null,
          idempotency_key: 'live-fail-closed',
          payload_fingerprint: 'abc',
        }),
      /Never falling back to simulation/i,
    );
    const cb = await liveAdapter.handleCallback({});
    assert.equal(cb.ok, false);
    assert.equal(cb.status, 'live_provider_not_configured');
    console.log('PASS • Live payment mode fails closed without falling back to simulation');

    // 9. Bilingual dictionary parity & error mapping
    let keyCount = 0;
    for (const [section, entries] of Object.entries(I18N_DICT)) {
      for (const [k, entry] of Object.entries(entries)) {
        const bi = entry as { bn: string; en: string };
        assert.ok(bi.bn && bi.bn.trim().length > 0, `Missing bn for ${section}.${k}`);
        assert.ok(bi.en && bi.en.trim().length > 0, `Missing en for ${section}.${k}`);
        keyCount += 1;
      }
    }
    assert.match(localizeApiError('Payment verification is required', 'bn'), /পেমেন্ট/);
    assert.match(localizeApiError('Too many attempts 429', 'bn'), /অনেকবার/);
    assert.match(localizeApiError('Invalid credentials', 'en'), /Invalid email\/phone/);
    console.log(`PASS • I18N_DICT parity verified across ${keyCount} keys & localizeApiError`);
  } finally {
    if (prevStorageMode === undefined) delete process.env.BT_STORAGE_MODE;
    else process.env.BT_STORAGE_MODE = prevStorageMode;
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
    if (prevPaymentMode === undefined) delete process.env.PAYMENT_MODE;
    else process.env.PAYMENT_MODE = prevPaymentMode;
    if (prevLiveFlag === undefined) delete process.env.ENABLE_LIVE_PAYMENTS;
    else process.env.ENABLE_LIVE_PAYMENTS = prevLiveFlag;
    resetStorageModeForTests();
  }
}

main().catch((err) => {
  console.error('PHASE_09B_TEST_FAILED:', err);
  process.exit(1);
});
