import { NextRequest, NextResponse } from 'next/server';
import { readSessionFromRequest } from '../../../../server/auth';
import {
  readGarments,
  readInvoices,
  readOrders,
  readPayments,
  readProductionJobs,
} from '../../../../server/jsonDb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = await readSessionFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const requestedCustomerId = req.nextUrl.searchParams.get('customerId')?.trim();
  const targetCustomerId = user.role_group === 'customer' ? user.customer_id : requestedCustomerId || user.customer_id;

  if (user.role_group === 'customer' && requestedCustomerId && requestedCustomerId !== user.customer_id) {
    return NextResponse.json({ error: 'Forbidden: cannot view another customer data' }, { status: 403 });
  }
  if (!targetCustomerId) {
    return NextResponse.json({ orders: [], jobs: [], invoices: [], payments: [], due_total_bdt: 0 });
  }

  const [orders, jobs, invoices, payments, garments] = await Promise.all([
    readOrders(),
    readProductionJobs(),
    readInvoices(),
    readPayments(),
    readGarments(),
  ]);
  const garmentMap = new Map(garments.map((g) => [g.id, g]));

  const ownOrders = orders
    .filter((o) => o.customer_id === targetCustomerId)
    .map((o) => ({
      ...o,
      garment_name_bn: garmentMap.get(o.garment_id)?.name_bn ?? o.garment_id,
    }));
  const ownJobs = jobs.filter((j) => j.customer_id === targetCustomerId);
  const ownInvoices = invoices.filter((i) => i.customer_id === targetCustomerId);
  const ownPayments = payments.filter((p) => p.party_type === 'customer' && p.party_id === targetCustomerId);
  const dueTotal = ownInvoices.reduce((s, i) => s + i.due_bdt, 0);

  return NextResponse.json({
    customer_id: targetCustomerId,
    orders: ownOrders,
    jobs: ownJobs,
    invoices: ownInvoices,
    payments: ownPayments,
    due_total_bdt: dueTotal,
    payment_simulation_note: 'পেমেন্ট সিমুলেশন — বাস্তব পেমেন্ট গেটওয়ে সংযুক্ত নয়',
  });
}
