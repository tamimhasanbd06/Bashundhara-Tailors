import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { readSessionFromRequest, requireStaff } from '../../../../../server/auth';
import {
  readCommerceOrderHistory,
  readCommerceOrderItems,
  readCommerceOrders,
} from '../../../../../server/commerceDb';
import { bumpRecordVersion, withDbLock, writeAtomicMulti } from '../../../../../server/jsonDb';
import { ORDER_STAGE_LABELS, ORDER_STAGE_ORDER, type OrderProductionStage } from '../../../../../domain/commerce';

export const dynamic = 'force-dynamic';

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
      stage?: OrderProductionStage;
      note_bn?: string;
      note_en?: string;
      payment_status?: 'unpaid' | 'partial' | 'paid';
    };

    if (!body.stage || !ORDER_STAGE_ORDER.includes(body.stage)) {
      return NextResponse.json({ error: 'Invalid order production stage' }, { status: 400 });
    }

    const updated = await withDbLock('commerce_orders', async () => {
      const [orders, history] = await Promise.all([
        readCommerceOrders(),
        readCommerceOrderHistory(),
      ]);
      const idx = orders.findIndex((o) => o.id === id);
      if (idx < 0) return null;

      const now = new Date().toISOString();
      const current = orders[idx];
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

      return { order: nextOrder, entry };
    });

    if (!updated) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'Failed to update order stage' }, { status: 500 });
  }
}
