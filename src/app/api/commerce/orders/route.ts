import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { readSessionFromRequest } from '../../../../server/auth';
import {
  calculateCommerceTotals,
  resolveAndPriceCustomConfig,
} from '../../../../server/commerceCalculations';
import {
  loadCustomTailoringContext,
  readCommerceOrderHistory,
  readCommerceOrderItems,
  readCommerceOrders,
  readCommerceStockMovements,
  readRmColors,
  readRmImages,
  readRmProducts,
  readRmSizes,
  readRmVariants,
} from '../../../../server/commerceDb';
import {
  bumpRecordVersion,
  checkIdempotency,
  CorruptedDataError,
  getStorageMode,
  recordIdempotency,
  withDbLock,
  writeAtomicMulti,
} from '../../../../server/jsonDb';
import {
  buildPaymentPayloadFingerprint,
  isValidPaymentProvider,
  linkPaymentToOrder,
  readCommercePayments,
} from '../../../../server/paymentProviders';
import type {
  CommerceOrder,
  CommerceOrderItem,
  CommerceOrderStatusEntry,
  CommerceStockMovement,
  DirectCheckoutPayload,
  PaymentProviderId,
} from '../../../../domain/commerce';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/commerce/orders
 * - Staff (admin/employee) sees all commerce orders.
 * - Authenticated customer sees strictly their own orders.
 * - Guest tracking lookup requires BOTH order_no and phone.
 */
export async function GET(req: NextRequest) {
  try {
    const trackOrderNo = req.nextUrl.searchParams.get('order_no')?.trim().toUpperCase();
    const trackPhone = req.nextUrl.searchParams.get('phone')?.trim();

    if (trackOrderNo && trackPhone) {
      const [orders, items, history] = await Promise.all([
        readCommerceOrders(),
        readCommerceOrderItems(),
        readCommerceOrderHistory(),
      ]);
      const cleanPhone = trackPhone.replace(/\D/g, '').slice(-8);
      const match = orders.find(
        (o) =>
          o.order_no.toUpperCase() === trackOrderNo &&
          o.customer_phone.replace(/\D/g, '').slice(-8) === cleanPhone &&
          cleanPhone.length >= 6,
      );
      if (!match) {
        return NextResponse.json({ error: 'Order not found for provided details' }, { status: 404 });
      }
      return NextResponse.json({
        order: match,
        items: items.filter((i) => i.order_id === match.id),
        history: history
          .filter((h) => h.order_id === match.id)
          .sort((a, b) => a.created_at.localeCompare(b.created_at)),
      });
    }

    const user = await readSessionFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const isStaff = user.role_group === 'admin' || user.role_group === 'employee';
    const ownerId = user.customer_id ?? user.id;

    const [orders, items, history] = await Promise.all([
      readCommerceOrders(),
      readCommerceOrderItems(),
      readCommerceOrderHistory(),
    ]);

    const visible = isStaff
      ? orders
      : orders.filter((o) => o.customer_id === ownerId);

    const enriched = visible
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((o) => ({
        ...o,
        items: items.filter((i) => i.order_id === o.id),
        history: history
          .filter((h) => h.order_id === o.id)
          .sort((a, b) => a.created_at.localeCompare(b.created_at)),
      }));

    return NextResponse.json({ orders: enriched });
  } catch (err) {
    if (err instanceof CorruptedDataError) {
      return NextResponse.json({ error: 'Storage integrity error' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Failed to load orders' }, { status: 500 });
  }
}

/**
 * POST /api/commerce/orders
 * Atomic order creation supporting READYMADE and CUSTOM items.
 * - Server computes every price, yardage, discount, tax, delivery fee, and grand total.
 * - Transactional stock deduction inside withDbLock prevents overselling.
 * - Persistent idempotency key prevents duplicate orders on retries/double-clicks.
 * - Stores immutable snapshots of product/variant/fabric/design/measurements.
 */
export async function POST(req: NextRequest) {
  try {
    // Reject cross-origin cookie-less forgery on state-changing requests if origin header mismatches host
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

    const user = await readSessionFromRequest(req);
    const body = (await req.json()) as {
      idempotency_key?: string;
      payment_intent_id?: string;
      customer_name?: string;
      customer_phone?: string;
      customer_email?: string;
      delivery_method?: 'pickup' | 'courier_narayanganj' | 'courier_bd';
      delivery_address?: string;
      payment_method?: PaymentProviderId | 'cash_on_delivery' | 'bkash_sim' | 'nagad_sim' | 'bank_sim';
      discount_code?: string;
      notes?: string;
      readymade_items?: DirectCheckoutPayload['readymade_items'];
      custom_config?: DirectCheckoutPayload['custom_config'];
    };

    const idempotencyKey =
      body.idempotency_key?.trim() || req.headers.get('x-idempotency-key')?.trim() || null;
    const paymentIntentId = body.payment_intent_id?.trim() || '';

    const customerName = String(body.customer_name ?? user?.name_bn ?? '').trim().slice(0, 100);
    const customerPhone = String(body.customer_phone ?? user?.phone ?? '').trim().slice(0, 24);
    const customerEmail = String(body.customer_email ?? user?.email ?? '').trim().slice(0, 120);
    const deliveryMethod =
      body.delivery_method === 'pickup' ||
      body.delivery_method === 'courier_narayanganj' ||
      body.delivery_method === 'courier_bd'
        ? body.delivery_method
        : 'courier_narayanganj';
    const deliveryAddress = String(body.delivery_address ?? '').trim().slice(0, 300);
    const paymentMethod = isValidPaymentProvider(body.payment_method)
      ? body.payment_method
      : 'sslcommerz';

    if (!customerName || customerPhone.replace(/\D/g, '').length < 8) {
      return NextResponse.json(
        { error: 'Valid customer name and phone number are required' },
        { status: 400 },
      );
    }
    if (deliveryMethod !== 'pickup' && deliveryAddress.length < 5) {
      return NextResponse.json(
        { error: 'Delivery address is required for courier delivery' },
        { status: 400 },
      );
    }

    const result = await withDbLock('commerce_orders', async () => {
      if (idempotencyKey) {
        const cached = await checkIdempotency<{
          order: CommerceOrder;
          items: CommerceOrderItem[];
          history: CommerceOrderStatusEntry[];
        }>(`commerce_order:${idempotencyKey}`);
        if (cached) {
          return { status: 200 as const, replayed: true, payload: cached };
        }
      }

      const [
        existingOrders,
        existingItems,
        existingHistory,
        existingMovements,
        rmProducts,
        rmVariants,
        rmColors,
        rmSizes,
        rmImages,
        ctCtx,
      ] = await Promise.all([
        readCommerceOrders(),
        readCommerceOrderItems(),
        readCommerceOrderHistory(),
        readCommerceStockMovements(),
        readRmProducts(),
        readRmVariants(),
        readRmColors(),
        readRmSizes(),
        readRmImages(),
        loadCustomTailoringContext(),
      ]);

      const now = new Date().toISOString();
      const orderId = `CMO-${randomUUID().slice(0, 8).toUpperCase()}`;
      const orderNo = `BT-${10001 + existingOrders.length}`;

      const nextRmVariants = [...rmVariants];
      const nextFabVariants = [...ctCtx.fabricVariants];
      const nextFabrics = [...ctCtx.fabrics];
      const newOrderItems: CommerceOrderItem[] = [];
      const newMovements: CommerceStockMovement[] = [];
      let subtotal = 0;

      // Aggregate requested readymade quantities per variant to prevent double-spend within a single request
      if (Array.isArray(body.readymade_items) && body.readymade_items.length > 0) {
        const prodMap = new Map(rmProducts.map((p) => [p.id, p]));
        const colorMap = new Map(rmColors.map((c) => [c.id, c]));
        const sizeMap = new Map(rmSizes.map((s) => [s.id, s]));

        for (const reqItem of body.readymade_items) {
          const qty = Math.floor(Number(reqItem.qty) || 0);
          if (qty < 1 || qty > 20) {
            return { status: 400 as const, error: 'Quantity must be between 1 and 20' };
          }
          const vIdx = nextRmVariants.findIndex((v) => v.id === reqItem.variant_id && v.is_active);
          if (vIdx < 0) {
            return { status: 400 as const, error: 'Selected readymade variant is unavailable' };
          }
          const variant = nextRmVariants[vIdx];
          if (variant.stock_qty < qty) {
            return {
              status: 409 as const,
              error: `Insufficient stock for ${variant.sku} (available: ${variant.stock_qty})`,
            };
          }
          const product = prodMap.get(variant.product_id);
          const color = colorMap.get(variant.color_id);
          const size = sizeMap.get(variant.size_id);
          if (!product || !product.is_active || !color || !size) {
            return { status: 400 as const, error: 'Product information unavailable' };
          }
          const img =
            rmImages.find((i) => i.product_id === product.id && i.color_id === color.id)?.url ??
            rmImages.find((i) => i.product_id === product.id)?.url ??
            '/assets/tailoring/panjabi-forest-cotton.jpg';

          nextRmVariants[vIdx] = bumpRecordVersion({
            ...variant,
            stock_qty: variant.stock_qty - qty,
          });
          newMovements.push({
            id: `CMOV-${randomUUID().slice(0, 8).toUpperCase()}`,
            target_type: 'READYMADE_VARIANT',
            target_id: variant.id,
            delta: -qty,
            reason: 'order_placed',
            ref_order_id: orderId,
            note: `Order ${orderNo} (${variant.sku})`,
            created_by: user?.id ?? 'guest',
            created_at: now,
          });

          const lineTotal = variant.price_bdt * qty;
          subtotal += lineTotal;
          newOrderItems.push({
            id: `CMI-${randomUUID().slice(0, 8).toUpperCase()}`,
            order_id: orderId,
            item_type: 'READYMADE',
            qty,
            unit_price_bdt: variant.price_bdt,
            line_total_bdt: lineTotal,
            readymade_snapshot: {
              product_id: product.id,
              product_slug: product.slug,
              product_name_bn: product.name_bn,
              product_name_en: product.name_en,
              variant_id: variant.id,
              sku: variant.sku,
              color_name_bn: color.name_bn,
              color_name_en: color.name_en,
              color_hex: color.hex,
              size_code: size.code,
              image_url: img,
              unit_price_bdt: variant.price_bdt,
            },
          });
        }
      }

      if (body.custom_config) {
        const qty = Math.floor(Number(body.custom_config.qty) || 1);
        if (qty < 1 || qty > 10) {
          return { status: 400 as const, error: 'Custom tailoring quantity must be between 1 and 10' };
        }
        const priced = resolveAndPriceCustomConfig(body.custom_config, {
          ...ctCtx,
          fabrics: nextFabrics,
          fabricVariants: nextFabVariants,
        });
        if (!priced.ok) {
          return { status: 400 as const, error: priced.error };
        }

        const totalYardsNeeded = Number((priced.required_yards * qty).toFixed(2));
        const fvIdx = nextFabVariants.findIndex((v) => v.id === priced.snapshot.fabric_variant_id);
        const fIdx = nextFabrics.findIndex((f) => f.id === priced.snapshot.fabric_id);
        if (fvIdx < 0 || nextFabVariants[fvIdx].stock_yards < totalYardsNeeded) {
          return {
            status: 409 as const,
            error: `Insufficient fabric stock for ${priced.snapshot.fabric_color_en} (needed: ${totalYardsNeeded} yd)`,
          };
        }

        nextFabVariants[fvIdx] = bumpRecordVersion({
          ...nextFabVariants[fvIdx],
          stock_yards: Number((nextFabVariants[fvIdx].stock_yards - totalYardsNeeded).toFixed(2)),
        });
        if (fIdx >= 0) {
          nextFabrics[fIdx] = bumpRecordVersion({
            ...nextFabrics[fIdx],
            stock_yards: Number(Math.max(0, nextFabrics[fIdx].stock_yards - totalYardsNeeded).toFixed(2)),
          });
        }

        newMovements.push({
          id: `CMOV-${randomUUID().slice(0, 8).toUpperCase()}`,
          target_type: 'FABRIC_VARIANT',
          target_id: priced.snapshot.fabric_variant_id,
          delta: -totalYardsNeeded,
          reason: 'order_placed',
          ref_order_id: orderId,
          note: `Custom ${priced.snapshot.garment_name_en} (${orderNo})`,
          created_by: user?.id ?? 'guest',
          created_at: now,
        });

        const lineTotal = priced.unit_price_bdt * qty;
        subtotal += lineTotal;
        newOrderItems.push({
          id: `CMI-${randomUUID().slice(0, 8).toUpperCase()}`,
          order_id: orderId,
          item_type: 'CUSTOM',
          qty,
          unit_price_bdt: priced.unit_price_bdt,
          line_total_bdt: lineTotal,
          custom_snapshot: priced.snapshot,
        });
      }

      if (newOrderItems.length === 0) {
        return { status: 400 as const, error: 'Order must contain at least one item' };
      }

      const totals = calculateCommerceTotals({
        subtotalBdt: subtotal,
        deliveryMethod,
        discountCode: body.discount_code,
      });

      const hasPendingShowroomMeasurement = newOrderItems.some(
        (it) => it.item_type === 'CUSTOM' && it.custom_snapshot?.measurement_status === 'pending_showroom',
      );
      const initialStage = hasPendingShowroomMeasurement ? 'measurement_pending' : 'confirmed';

      // Mandatory server-side payment gate for confirmed purchases.
      // Showroom pending measurement orders remain unconfirmed pending quotations until measured & paid.
      let verifiedPayment: {
        payment_id: string;
        provider: PaymentProviderId;
        transaction_ref: string;
        payment_mode: 'simulation' | 'live';
        status: 'SIMULATED_SUCCESS' | 'VERIFIED_PAID';
      } | null = null;

      if (!hasPendingShowroomMeasurement) {
        if (!paymentIntentId) {
          return {
            status: 402 as const,
            error: 'Payment verification is required before confirming your order.',
          };
        }
        const payments = await readCommercePayments();
        const paymentRec = payments.find((p) => p.payment_id === paymentIntentId);
        if (!paymentRec) {
          return {
            status: 402 as const,
            error: 'Payment intent not found. Please complete payment first.',
          };
        }
        if (paymentRec.status !== 'SIMULATED_SUCCESS' && paymentRec.status !== 'VERIFIED_PAID') {
          return {
            status: 402 as const,
            error: `Payment is not complete (status: ${paymentRec.status}). Order cannot be confirmed.`,
          };
        }
        if (paymentRec.order_ref && paymentRec.order_ref !== orderId) {
          return {
            status: 409 as const,
            error: 'This payment reference has already been used for another order.',
          };
        }
        const expectedFingerprint = buildPaymentPayloadFingerprint({
          readymade_items: body.readymade_items,
          custom_config: body.custom_config,
          delivery_method: deliveryMethod,
          discount_code: body.discount_code,
        });
        if (
          paymentRec.amount_bdt !== totals.total_bdt ||
          paymentRec.payload_fingerprint !== expectedFingerprint
        ) {
          return {
            status: 402 as const,
            error: 'Order items or total changed after payment. Please complete payment for the updated amount.',
          };
        }
        verifiedPayment = {
          payment_id: paymentRec.payment_id,
          provider: paymentRec.provider,
          transaction_ref: paymentRec.transaction_ref,
          payment_mode: paymentRec.payment_mode,
          status: paymentRec.status,
        };
      }

      const order: CommerceOrder = {
        id: orderId,
        order_no: orderNo,
        customer_id: user ? (user.customer_id ?? user.id) : null,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        delivery_method: deliveryMethod,
        delivery_address: deliveryMethod === 'pickup' ? 'Workshop Pickup — Madani Nagar, Siddhirganj, Narayanganj' : deliveryAddress,
        payment_method: verifiedPayment ? verifiedPayment.provider : paymentMethod,
        payment_status: verifiedPayment ? verifiedPayment.status : 'unpaid',
        payment_id: verifiedPayment?.payment_id,
        transaction_ref: verifiedPayment?.transaction_ref,
        payment_mode: verifiedPayment?.payment_mode ?? 'simulation',
        is_payment_simulation: true,
        ...totals,
        stage: initialStage,
        measurement_pending: hasPendingShowroomMeasurement,
        price_confirmed: !hasPendingShowroomMeasurement,
        notes: String(body.notes ?? '').trim().slice(0, 400),
        idempotency_key: idempotencyKey ?? undefined,
        created_at: now,
        updated_at: now,
        _version: 1,
      };

      const initialHistory: CommerceOrderStatusEntry = {
        id: `CMH-${randomUUID().slice(0, 8).toUpperCase()}`,
        order_id: orderId,
        stage: initialStage,
        note_bn: hasPendingShowroomMeasurement
          ? 'মাপ অনুরোধ ও আনুমানিক কোটেশন গ্রহণ হয়েছে। শোরুমে মাপ অনুমোদন ও পেমেন্ট সম্পন্ন না হওয়া পর্যন্ত এটি নিশ্চিত অর্ডার নয়।'
          : `পেমেন্ট (${verifiedPayment?.transaction_ref}) সম্পন্ন ও স্টক সংরক্ষিত হয়েছে (${verifiedPayment?.status === 'SIMULATED_SUCCESS' ? 'সিমুলেশন' : 'যাচাইকৃত'})।`,
        note_en: hasPendingShowroomMeasurement
          ? 'Measurement request and estimated quotation received. Not a confirmed purchase until showroom measurement approval and payment completion.'
          : `Payment (${verifiedPayment?.transaction_ref}) completed and stock reserved (${verifiedPayment?.status === 'SIMULATED_SUCCESS' ? 'simulation' : 'verified'}).`,
        updated_by: user?.name_en ?? 'Customer Checkout',
        created_at: now,
      };

      const writes: Array<{ filename: string; data: unknown }> = [
        { filename: 'commerce_orders.json', data: [order, ...existingOrders] },
        { filename: 'commerce_order_items.json', data: [...newOrderItems, ...existingItems] },
        { filename: 'commerce_order_status_history.json', data: [initialHistory, ...existingHistory] },
        { filename: 'commerce_stock_movements.json', data: [...newMovements, ...existingMovements] },
        { filename: 'rm_variants.json', data: nextRmVariants },
        { filename: 'ct_fabric_variants.json', data: nextFabVariants },
        { filename: 'ct_fabrics.json', data: nextFabrics },
      ];

      await writeAtomicMulti(`commerce-order-${orderId}`, writes);
      if (verifiedPayment) {
        await linkPaymentToOrder(verifiedPayment.payment_id, orderId);
      }

      const payload = { order, items: newOrderItems, history: [initialHistory] };
      if (idempotencyKey) {
        await recordIdempotency(`commerce_order:${idempotencyKey}`, payload);
      }

      return { status: 201 as const, replayed: false, payload };
    });

    if ('error' in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status, headers: { 'Cache-Control': 'private, no-store' } },
      );
    }
    const storageMode = getStorageMode();
    return NextResponse.json(
      {
        ...result.payload,
        replayed: result.replayed,
        persistence_mode: storageMode,
        durable_storage: storageMode === 'local_json_fs',
      },
      {
        status: result.status,
        headers: {
          'Cache-Control': 'private, no-store',
          'X-BT-Storage-Mode': storageMode,
        },
      },
    );
  } catch (err) {
    if (err instanceof CorruptedDataError) {
      return NextResponse.json({ error: 'Storage integrity error' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Failed to place order' }, { status: 500 });
  }
}
