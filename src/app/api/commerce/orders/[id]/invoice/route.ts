import { NextRequest, NextResponse } from 'next/server';
import { readSessionFromRequest } from '../../../../../../server/auth';
import {
  readCommerceOrderHistory,
  readCommerceOrderItems,
  readCommerceOrders,
} from '../../../../../../server/commerceDb';
import { CorruptedDataError, getStorageMode } from '../../../../../../server/jsonDb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/commerce/orders/[id]/invoice
 * Strictly authenticated invoice snapshot endpoint.
 * Staff (admin/employee) can view any order invoice; customers can view only their own.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await readSessionFromRequest(req);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
      );
    }

    const { id } = await context.params;
    const cleanId = id.trim();
    if (!cleanId) {
      return NextResponse.json(
        { error: 'Invalid order identifier' },
        { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
      );
    }

    const [orders, items, history] = await Promise.all([
      readCommerceOrders(),
      readCommerceOrderItems(),
      readCommerceOrderHistory(),
    ]);

    const order = orders.find((o) => o.id === cleanId || o.order_no === cleanId);
    if (!order) {
      return NextResponse.json(
        { error: 'Order invoice not found' },
        { status: 404, headers: { 'Cache-Control': 'private, no-store' } },
      );
    }

    const isStaff = user.role_group === 'admin' || user.role_group === 'employee';
    const ownerId = user.customer_id ?? user.id;
    if (!isStaff && order.customer_id !== ownerId) {
      return NextResponse.json(
        { error: 'Forbidden: cannot access another customer invoice' },
        { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
      );
    }

    const storageMode = getStorageMode();
    return NextResponse.json(
      {
        invoice_no: `INV-${order.order_no}`,
        order,
        items: items.filter((i) => i.order_id === order.id),
        history: history
          .filter((h) => h.order_id === order.id)
          .sort((a, b) => a.created_at.localeCompare(b.created_at)),
        currency: 'BDT',
        is_simulation: true,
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
  } catch (err) {
    if (err instanceof CorruptedDataError) {
      return NextResponse.json(
        { error: 'Storage integrity error' },
        { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
      );
    }
    return NextResponse.json(
      { error: 'Failed to load invoice' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
}
