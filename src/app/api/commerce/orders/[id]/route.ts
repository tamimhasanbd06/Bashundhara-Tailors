import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { readSessionFromRequest, requireStaff } from '../../../../../server/auth';
import {
  calculateCommerceTotals,
  calculateRequiredFabricYards,
  validateMeasurementsAgainstTemplate,
} from '../../../../../server/commerceCalculations';
import {
  loadCustomTailoringContext,
  readCommerceOrderHistory,
  readCommerceOrderItems,
  readCommerceOrders,
} from '../../../../../server/commerceDb';
import { bumpRecordVersion, withDbLock, writeAtomicMulti } from '../../../../../server/jsonDb';
import {
  ORDER_STAGE_LABELS,
  ORDER_STAGE_ORDER,
  type OrderProductionStage,
} from '../../../../../domain/commerce';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PRODUCTION_STAGES_REQUIRING_MEASUREMENTS = new Set<OrderProductionStage>([
  'cutting',
  'stitching',
  'quality_check',
  'ready',
  'shipped',
  'delivered',
]);

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const user = await readSessionFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const { id } = await context.params;
  const isStaff = user.role_group === 'admin' || user.role_group === 'employee';
  const ownerId = user.customer_id ?? user.id;

  const [orders, items, history] = await Promise.all([
    readCommerceOrders(),
    readCommerceOrderItems(),
    readCommerceOrderHistory(),
  ]);

  const order = orders.find((o) => o.id === id || o.order_no.toUpperCase() === id.toUpperCase());
  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }
  if (!isStaff && order.customer_id !== ownerId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return NextResponse.json({
    order,
    items: items.filter((i) => i.order_id === order.id),
    history: history
      .filter((h) => h.order_id === order.id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at)),
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const staff = await requireStaff(req);
  if (staff instanceof NextResponse) return staff;

  const { id } = await context.params;
  try {
    const body = (await req.json()) as {
      action?: 'update_stage' | 'approve_measurements';
      stage?: OrderProductionStage;
      item_id?: string;
      measurements_in?: Record<string, number>;
      note_bn?: string;
      note_en?: string;
      payment_status?: 'unpaid' | 'partial' | 'paid';
    };

    if (body.action === 'approve_measurements') {
      const itemId = String(body.item_id ?? '').trim();
      if (!itemId) {
        return NextResponse.json({ error: 'item_id is required to approve measurements' }, { status: 400 });
      }
      const ctx = await loadCustomTailoringContext();

      const approved = await withDbLock('commerce_orders', async () => {
        const [orders, items, history] = await Promise.all([
          readCommerceOrders(),
          readCommerceOrderItems(),
          readCommerceOrderHistory(),
        ]);
        const oIdx = orders.findIndex((o) => o.id === id);
        if (oIdx < 0) return { status: 404 as const, error: 'Order not found' };
        const iIdx = items.findIndex((it) => it.id === itemId && it.order_id === id);
        if (iIdx < 0) return { status: 404 as const, error: 'Order item not found' };

        const targetItem = items[iIdx];
        if (targetItem.item_type !== 'CUSTOM' || !targetItem.custom_snapshot) {
          return { status: 400 as const, error: 'Measurements apply only to custom tailoring items' };
        }
        const snap = targetItem.custom_snapshot;
        const tpl = ctx.templates.find((t) => t.garment_type_id === snap.garment_type_id);
        const rule = ctx.rules.find((r) => r.garment_type_id === snap.garment_type_id);
        if (!tpl || !rule) {
          return { status: 400 as const, error: 'Measurement template or consumption rule missing' };
        }

        const validation = validateMeasurementsAgainstTemplate(tpl, body.measurements_in ?? {});
        if (!validation.valid) {
          return { status: 400 as const, error: validation.errors.join(' ') };
        }

        const now = new Date().toISOString();
        const nextYards = calculateRequiredFabricYards(rule, snap.fabric_width_in, validation.normalized_in);
        const nextFabricCost = Math.round(nextYards * snap.fabric_price_per_yard_bdt);
        const nextUnitPrice = nextFabricCost + snap.tailoring_charge_bdt + snap.customization_cost_bdt;
        const nextLineTotal = nextUnitPrice * targetItem.qty;

        const nextItems = [...items];
        nextItems[iIdx] = {
          ...targetItem,
          unit_price_bdt: nextUnitPrice,
          line_total_bdt: nextLineTotal,
          custom_snapshot: {
            ...snap,
            measurement_status: 'staff_approved',
            measurements_in: validation.normalized_in,
            measurement_approved_by: staff.name_en,
            measurement_approved_at: now,
            required_yards: nextYards,
            fabric_cost_bdt: nextFabricCost,
            price_is_estimate: false,
          },
        };

        const orderItems = nextItems.filter((it) => it.order_id === id);
        const stillPending = orderItems.some(
          (it) => it.item_type === 'CUSTOM' && it.custom_snapshot?.measurement_status === 'pending_showroom',
        );
        const newSubtotal = orderItems.reduce((sum, it) => sum + it.line_total_bdt, 0);
        const current = orders[oIdx];
        const totals = calculateCommerceTotals({
          subtotalBdt: newSubtotal,
          deliveryMethod: current.delivery_method,
          discountCode: current.discount_code,
        });

        const nextStage: OrderProductionStage =
          !stillPending && current.stage === 'measurement_pending' ? 'confirmed' : current.stage;

        const nextOrder = bumpRecordVersion({
          ...current,
          ...totals,
          stage: nextStage,
          measurement_pending: stillPending,
          price_confirmed: !stillPending,
          updated_at: now,
        });
        const nextOrders = [...orders];
        nextOrders[oIdx] = nextOrder;

        const entry = {
          id: `CMH-${randomUUID().slice(0, 8).toUpperCase()}`,
          order_id: nextOrder.id,
          stage: nextStage,
          note_bn: stillPending
            ? 'একটি আইটেমের শোরুম মাপ অনুমোদিত হয়েছে; বাকি আইটেমের মাপ অপেক্ষমাণ।'
            : 'শোরুমের মাপ অনুমোদিত হয়েছে এবং চূড়ান্ত মূল্য নিশ্চিত করা হয়েছে।',
          note_en: stillPending
            ? 'Measurements approved for one custom item; remaining item still awaiting measurement.'
            : 'Staff recorded and approved showroom measurements. Final price confirmed and unlocked for production.',
          updated_by: staff.name_en,
          created_at: now,
        };

        await writeAtomicMulti(`commerce-meas-approve-${nextOrder.id}`, [
          { filename: 'commerce_orders.json', data: nextOrders },
          { filename: 'commerce_order_items.json', data: nextItems },
          { filename: 'commerce_order_status_history.json', data: [entry, ...history] },
        ]);

        return { status: 200 as const, order: nextOrder, items: orderItems, entry };
      });

      if ('error' in approved) {
        return NextResponse.json({ error: approved.error }, { status: approved.status });
      }
      return NextResponse.json(approved);
    }

    if (!body.stage || !ORDER_STAGE_ORDER.includes(body.stage)) {
      return NextResponse.json({ error: 'Invalid order production stage' }, { status: 400 });
    }

    const updated = await withDbLock('commerce_orders', async () => {
      const [orders, items, history] = await Promise.all([
        readCommerceOrders(),
        readCommerceOrderItems(),
        readCommerceOrderHistory(),
      ]);
      const idx = orders.findIndex((o) => o.id === id);
      if (idx < 0) return { status: 404 as const, error: 'Order not found' };

      const current = orders[idx];
      const orderItems = items.filter((it) => it.order_id === current.id);
      const hasMissingMeas =
        Boolean(current.measurement_pending) ||
        orderItems.some(
          (it) => it.item_type === 'CUSTOM' && it.custom_snapshot?.measurement_status === 'pending_showroom',
        );

      if (hasMissingMeas && PRODUCTION_STAGES_REQUIRING_MEASUREMENTS.has(body.stage!)) {
        return {
          status: 409 as const,
          error:
            'Cannot advance to production or confirm final price while showroom measurements are pending approval.',
        };
      }

      const now = new Date().toISOString();
      const nextOrder = bumpRecordVersion({
        ...current,
        stage: body.stage!,
        payment_status:
          body.payment_status === 'paid' ||
          body.payment_status === 'partial' ||
          body.payment_status === 'unpaid'
            ? body.payment_status
            : current.payment_status,
        updated_at: now,
      });
      const nextOrders = [...orders];
      nextOrders[idx] = nextOrder;

      const label = ORDER_STAGE_LABELS[body.stage!];
      const entry = {
        id: `CMH-${randomUUID().slice(0, 8).toUpperCase()}`,
        order_id: nextOrder.id,
        stage: body.stage!,
        note_bn: String(body.note_bn ?? `অর্ডার পর্যায় আপডেট: ${label.bn}`).trim().slice(0, 240),
        note_en: String(body.note_en ?? `Order stage updated: ${label.en}`).trim().slice(0, 240),
        updated_by: staff.name_en,
        created_at: now,
      };

      const nextHistory = [entry, ...history];
      await writeAtomicMulti(`commerce-stage-${nextOrder.id}`, [
        { filename: 'commerce_orders.json', data: nextOrders },
        { filename: 'commerce_order_status_history.json', data: nextHistory },
      ]);

      return { status: 200 as const, order: nextOrder, entry };
    });

    if ('error' in updated) {
      return NextResponse.json({ error: updated.error }, { status: updated.status });
    }
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}
