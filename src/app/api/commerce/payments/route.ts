import { NextRequest, NextResponse } from 'next/server';
import { readSessionFromRequest } from '../../../../server/auth';
import {
  calculateCommerceTotals,
  resolveAndPriceCustomConfig,
} from '../../../../server/commerceCalculations';
import {
  loadCustomTailoringContext,
  readRmColors,
  readRmImages,
  readRmProducts,
  readRmSizes,
  readRmVariants,
} from '../../../../server/commerceDb';
import { CorruptedDataError, getStorageMode } from '../../../../server/jsonDb';
import {
  buildPaymentPayloadFingerprint,
  getPaymentAdapter,
  getResolvedPaymentMode,
  isLivePaymentsEnabled,
  isValidPaymentProvider,
  PAYMENT_PROVIDERS,
} from '../../../../server/paymentProviders';
import type { DirectCheckoutPayload } from '../../../../domain/commerce';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/commerce/payments
 * Returns supported payment provider descriptors and mode, or looks up a specific payment intent.
 */
export async function GET(req: NextRequest) {
  const storageMode = getStorageMode();
  const paymentId = req.nextUrl.searchParams.get('payment_id')?.trim();
  if (paymentId) {
    const adapter = getPaymentAdapter('sslcommerz');
    const record = await adapter.getPaymentStatus(paymentId);
    if (!record) {
      return NextResponse.json(
        { error: 'Payment intent not found' },
        { status: 404, headers: { 'Cache-Control': 'private, no-store' } },
      );
    }
    return NextResponse.json(
      {
        payment: record,
        payment_mode: getResolvedPaymentMode(),
        storage_mode: storageMode,
        durable_storage: storageMode === 'local_json_fs',
      },
      {
        headers: {
          'Cache-Control': 'private, no-store',
          'X-BT-Storage-Mode': storageMode,
        },
      },
    );
  }

  return NextResponse.json(
    {
      payment_mode: getResolvedPaymentMode(),
      live_payments_enabled: isLivePaymentsEnabled(),
      providers: PAYMENT_PROVIDERS,
      storage_mode: storageMode,
      durable_storage: storageMode === 'local_json_fs',
    },
    {
      headers: {
        'Cache-Control': 'private, no-store',
        'X-BT-Storage-Mode': storageMode,
      },
    },
  );
}

/**
 * POST /api/commerce/payments
 * Server-authoritative payment intent creation and simulation state transitions.
 * Never trusts client-supplied amounts, payment status, or gateway redirects.
 */
export async function POST(req: NextRequest) {
  const storageMode = getStorageMode();
  try {
    const origin = req.headers.get('origin');
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
    if (origin && host && !req.headers.get('x-requested-with')) {
      try {
        if (new URL(origin).host !== host) {
          return NextResponse.json({ error: 'Cross-origin request rejected' }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
      }
    }

    const body = (await req.json()) as {
      action?: 'create' | 'initiate' | 'verify' | 'cancel';
      payment_id?: string;
      provider?: string;
      bank_code?: string;
      submitted_tx_ref?: string;
      outcome?: 'success' | 'failed' | 'cancelled';
      idempotency_key?: string;
      delivery_method?: 'pickup' | 'courier_narayanganj' | 'courier_bd';
      discount_code?: string;
      readymade_items?: DirectCheckoutPayload['readymade_items'];
      custom_config?: DirectCheckoutPayload['custom_config'];
    };

    const action = body.action ?? 'create';

    if (action === 'initiate') {
      const paymentId = String(body.payment_id ?? '').trim();
      if (!paymentId) return NextResponse.json({ error: 'payment_id is required' }, { status: 400 });
      const adapter = getPaymentAdapter(isValidPaymentProvider(body.provider) ? body.provider : 'sslcommerz');
      const payment = await adapter.initiatePayment(paymentId);
      return NextResponse.json(
        { payment, storage_mode: storageMode, durable_storage: storageMode === 'local_json_fs' },
        { headers: { 'Cache-Control': 'private, no-store', 'X-BT-Storage-Mode': storageMode } },
      );
    }

    if (action === 'verify') {
      const paymentId = String(body.payment_id ?? '').trim();
      if (!paymentId) return NextResponse.json({ error: 'payment_id is required' }, { status: 400 });
      const outcome =
        body.outcome === 'failed' || body.outcome === 'cancelled' ? body.outcome : 'success';
      const submittedTxRef =
        typeof body.submitted_tx_ref === 'string'
          ? body.submitted_tx_ref.trim().slice(0, 64)
          : undefined;
      const adapter = getPaymentAdapter(isValidPaymentProvider(body.provider) ? body.provider : 'sslcommerz');
      const payment = await adapter.verifyPayment(paymentId, outcome, submittedTxRef);
      return NextResponse.json(
        {
          payment,
          storage_mode: storageMode,
          durable_storage: storageMode === 'local_json_fs',
          is_simulation: payment.payment_mode === 'simulation',
        },
        { headers: { 'Cache-Control': 'private, no-store', 'X-BT-Storage-Mode': storageMode } },
      );
    }

    if (action === 'cancel') {
      const paymentId = String(body.payment_id ?? '').trim();
      if (!paymentId) return NextResponse.json({ error: 'payment_id is required' }, { status: 400 });
      const adapter = getPaymentAdapter(isValidPaymentProvider(body.provider) ? body.provider : 'sslcommerz');
      const payment = await adapter.cancelPayment(paymentId);
      return NextResponse.json(
        { payment, storage_mode: storageMode, durable_storage: storageMode === 'local_json_fs' },
        { headers: { 'Cache-Control': 'private, no-store', 'X-BT-Storage-Mode': storageMode } },
      );
    }

    // Create authoritative server-side payment intent
    if (!isValidPaymentProvider(body.provider)) {
      return NextResponse.json(
        { error: 'Please select a valid payment method.' },
        { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
      );
    }

    const deliveryMethod =
      body.delivery_method === 'pickup' ||
      body.delivery_method === 'courier_narayanganj' ||
      body.delivery_method === 'courier_bd'
        ? body.delivery_method
        : 'courier_narayanganj';

    let subtotal = 0;
    let itemCount = 0;

    if (Array.isArray(body.readymade_items) && body.readymade_items.length > 0) {
      const [products, variants, colors, sizes, images] = await Promise.all([
        readRmProducts(),
        readRmVariants(),
        readRmColors(),
        readRmSizes(),
        readRmImages(),
      ]);
      void colors;
      void sizes;
      void images;
      const prodMap = new Map(products.map((p) => [p.id, p]));

      const qtyByVariant = new Map<string, number>();
      for (const reqItem of body.readymade_items) {
        const qty = Math.max(1, Math.min(20, Math.floor(Number(reqItem.qty) || 0)));
        const variant = variants.find((v) => v.id === reqItem.variant_id && v.is_active);
        if (!variant) {
          return NextResponse.json({ error: 'Selected readymade variant is unavailable' }, { status: 400 });
        }
        const combinedQty = (qtyByVariant.get(variant.id) ?? 0) + qty;
        if (variant.stock_qty < combinedQty) {
          return NextResponse.json({ error: `Insufficient stock for ${variant.sku}` }, { status: 409 });
        }
        qtyByVariant.set(variant.id, combinedQty);
        const product = prodMap.get(variant.product_id);
        if (!product || !product.is_active) {
          return NextResponse.json({ error: 'Product information unavailable' }, { status: 400 });
        }
        subtotal += variant.price_bdt * qty;
        itemCount += 1;
      }
    }

    if (body.custom_config) {
      const ctx = await loadCustomTailoringContext();
      const qty = Math.max(1, Math.min(10, Math.floor(Number(body.custom_config.qty) || 1)));
      const priced = resolveAndPriceCustomConfig(body.custom_config, ctx);
      if (!priced.ok) {
        return NextResponse.json({ error: priced.error }, { status: 400 });
      }
      if (priced.snapshot.measurement_status === 'pending_showroom') {
        return NextResponse.json(
          {
            error:
              'Orders awaiting showroom measurement must be submitted as a measurement request first before payment.',
          },
          { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
        );
      }
      const totalYardsNeeded = Number((priced.required_yards * qty).toFixed(2));
      const fv = ctx.fabricVariants.find((v) => v.id === priced.snapshot.fabric_variant_id);
      if (!fv || fv.stock_yards < totalYardsNeeded) {
        return NextResponse.json(
          { error: `Insufficient fabric stock for ${priced.snapshot.fabric_color_en} (needed: ${totalYardsNeeded} yd)` },
          { status: 409, headers: { 'Cache-Control': 'private, no-store' } },
        );
      }
      subtotal += priced.unit_price_bdt * qty;
      itemCount += 1;
    }

    if (itemCount === 0) {
      return NextResponse.json({ error: 'No items provided for payment intent' }, { status: 400 });
    }

    const totals = calculateCommerceTotals({
      subtotalBdt: subtotal,
      deliveryMethod,
      discountCode: body.discount_code,
    });

    const user = await readSessionFromRequest(req);
    const idempotencyKey =
      body.idempotency_key?.trim() ||
      req.headers.get('x-idempotency-key')?.trim() ||
      `pi-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    const fingerprint = buildPaymentPayloadFingerprint({
      readymade_items: body.readymade_items,
      custom_config: body.custom_config,
      delivery_method: deliveryMethod,
      discount_code: body.discount_code,
    });

    const adapter = getPaymentAdapter(body.provider);
    const payment = await adapter.createPaymentIntent({
      provider: body.provider,
      amount_bdt: totals.total_bdt,
      customer_ref: user ? (user.customer_id ?? user.id) : null,
      idempotency_key: idempotencyKey,
      payload_fingerprint: fingerprint,
      bank_code: body.bank_code,
      submitted_tx_ref:
        typeof body.submitted_tx_ref === 'string'
          ? body.submitted_tx_ref.trim().slice(0, 64)
          : undefined,
    });

    return NextResponse.json(
      {
        payment,
        totals,
        payment_mode: getResolvedPaymentMode(),
        storage_mode: storageMode,
        durable_storage: storageMode === 'local_json_fs',
      },
      {
        status: 201,
        headers: {
          'Cache-Control': 'private, no-store',
          'X-BT-Storage-Mode': storageMode,
        },
      },
    );
  } catch (err) {
    if (err instanceof CorruptedDataError) {
      return NextResponse.json(
        { error: 'Storage integrity error' },
        { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
      );
    }
    const msg = err instanceof Error ? err.message : 'Payment processing failed';
    return NextResponse.json(
      { error: msg },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
}
