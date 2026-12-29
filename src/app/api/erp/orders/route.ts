import { NextRequest, NextResponse } from 'next/server';
import { requireStaff } from '../../../../server/auth';
import { calculateOrderTotals } from '../../../../server/calculations';
import {
  checkIdempotency,
  readBankAccounts,
  readBankTransactions,
  readCustomerFabrics,
  readCustomers,
  readEmployees,
  readFabrics,
  readGarments,
  readInventoryMovements,
  readInvoices,
  readOrders,
  readPayments,
  readProductionJobs,
  recordIdempotency,
  withDbLock,
  writeAtomicMulti,
} from '../../../../server/jsonDb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requireStaff(req);
  if (auth instanceof NextResponse) return auth;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const idemKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey : null;
  const customer_id = typeof body.customer_id === 'string' ? body.customer_id.trim() : '';
  const garment_id = typeof body.garment_id === 'string' ? body.garment_id.trim() : '';
  const fabric_id = typeof body.fabric_id === 'string' ? body.fabric_id.trim() : '';
  const assigned_emp_req = typeof body.assigned_employee_id === 'string' ? body.assigned_employee_id.trim() : '';
  const account_id = typeof body.account_id === 'string' ? body.account_id.trim() : 'BA-01';
  const color_name_bn = typeof body.color_name_bn === 'string' && body.color_name_bn.trim() ? body.color_name_bn.trim() : 'নির্বাচিত কালার';
  const delivery_date = typeof body.delivery_date === 'string' && body.delivery_date.trim() ? body.delivery_date.trim() : '2027-01-10';
  const customer_supplied_fabric = body.customer_supplied_fabric === true;
  const customer_fabric_note =
    typeof body.customer_fabric_note === 'string' && body.customer_fabric_note.trim()
      ? body.customer_fabric_note.trim().slice(0, 200)
      : 'গ্রাহকের নিজের সরবরাহকৃত কাপড়';
  const qty = Number(body.qty ?? 1);
  const discount_bdt = Number(body.discount_bdt ?? 0);
  const advance_bdt = Number(body.advance_bdt ?? 0);

  if (!customer_id || !garment_id || (!customer_supplied_fabric && !fabric_id) || !Number.isFinite(qty) || qty < 1) {
    return NextResponse.json({ error: 'Missing required order fields' }, { status: 400 });
  }

  const result = await withDbLock('erp-tx', async () => {
    const cached = await checkIdempotency<Record<string, unknown>>(idemKey);
    if (cached) return { status: 200 as const, payload: { ...cached, idempotent_replay: true } };

    const [customers, employees, garments, fabrics, orders, invoices, jobs, movements, payments, accounts, txs, customerFabrics] = await Promise.all([
      readCustomers(), readEmployees(), readGarments(), readFabrics(), readOrders(), readInvoices(),
      readProductionJobs(), readInventoryMovements(), readPayments(), readBankAccounts(), readBankTransactions(),
      readCustomerFabrics(),
    ]);

    if (!customers.some((c) => c.id === customer_id)) {
      return { error: 'Customer not found', status: 404 as const };
    }
    const garment = garments.find((g) => g.id === garment_id);
    if (!garment) {
      return { error: 'Garment not found', status: 404 as const };
    }
    const fabricIdx = customer_supplied_fabric
      ? -1
      : fabrics.findIndex((f) => f.id === fabric_id);
    if (!customer_supplied_fabric && fabricIdx < 0) {
      return { error: 'Fabric not found', status: 404 as const };
    }
    const assignedEmployeeId =
      assigned_emp_req && employees.some((e) => e.id === assigned_emp_req)
        ? assigned_emp_req
        : auth.employee_id ?? 'EMP-01';

    const yardsNeeded = customer_supplied_fabric
      ? 0
      : Math.round(garment.yards_required * Math.max(1, Math.round(qty)) * 100) / 100;
    if (!customer_supplied_fabric && fabrics[fabricIdx].stock_yards < yardsNeeded) {
      return { error: `পর্যাপ্ত কাপড় মজুত নেই (প্রয়োজন ${yardsNeeded} গজ, মজুত ${fabrics[fabricIdx].stock_yards} গজ)`, status: 409 as const };
    }

    // Server-side price calculation ONLY: client-supplied prices/totals/roles are ignored.
    const effectiveFabricCostPerUnit = customer_supplied_fabric ? 0 : garment.fabric_cost_bdt;
    const effectiveUnitPrice = customer_supplied_fabric
      ? garment.tailoring_charge_bdt
      : garment.price;

    const calc = calculateOrderTotals({
      unit_price_bdt: effectiveUnitPrice,
      fabric_cost_per_unit_bdt: effectiveFabricCostPerUnit,
      tailoring_charge_per_unit_bdt: garment.tailoring_charge_bdt,
      qty,
      discount_bdt,
      advance_bdt,
    });

    const seq = 2001 + orders.length;
    const today = new Date().toISOString().slice(0, 10);
    const orderId = `ORD-${seq}`;
    const orderNo = `BT-${seq}`;
    const invoiceId = `INV-${3001 + invoices.length}`;
    const jobId = `JOB-${4001 + jobs.length}`;

    const resolvedFabricId = customer_supplied_fabric ? 'CUSTOMER_SUPPLIED' : fabric_id;
    const newOrder = {
      id: orderId,
      order_no: orderNo,
      customer_id,
      garment_id,
      fabric_id: resolvedFabricId,
      color_name_bn: customer_supplied_fabric ? customer_fabric_note : color_name_bn,
      qty: calc.qty,
      fabric_cost_bdt: calc.fabric_cost_bdt,
      tailoring_charge_bdt: calc.tailoring_charge_bdt,
      subtotal_bdt: calc.subtotal_bdt,
      discount_bdt: calc.discount_bdt,
      tax_bdt: calc.tax_bdt,
      total_bdt: calc.total_bdt,
      advance_bdt: calc.advance_bdt,
      due_bdt: calc.due_bdt,
      status: 'pending_measure' as const,
      assigned_employee_id: assignedEmployeeId,
      delivery_date,
      created_at: today,
    };

    const newInvoice = {
      id: invoiceId,
      order_id: orderId,
      order_no: orderNo,
      customer_id,
      issued_date: today,
      subtotal_bdt: calc.subtotal_bdt,
      discount_bdt: calc.discount_bdt,
      tax_bdt: calc.tax_bdt,
      total_bdt: calc.total_bdt,
      paid_bdt: calc.advance_bdt,
      due_bdt: calc.due_bdt,
      payment_status: calc.payment_status,
    };

    const newJob = {
      id: jobId,
      order_id: orderId,
      order_no: orderNo,
      customer_id,
      garment_name_bn: garment.name_bn,
      assigned_employee_id: assignedEmployeeId,
      stage: 'pending_measure' as const,
      updated_at: today,
      note_bn: customer_supplied_fabric
        ? 'গ্রাহকের নিজের কাপড় — মাপ নিশ্চিতকরণ অপেক্ষমাণ'
        : 'নতুন অর্ডার — মাপ নিশ্চিতকরণ অপেক্ষমাণ',
    };

    const updatedCustomerFabrics = [...customerFabrics];
    if (customer_supplied_fabric) {
      const nowIso = new Date().toISOString();
      updatedCustomerFabrics.unshift({
        id: `CF-${Date.now()}`,
        customer_id,
        order_id: orderId,
        order_no: orderNo,
        note_bn: customer_fabric_note,
        yards: Math.round(garment.yards_required * calc.qty * 100) / 100,
        received_date: today,
        status: 'in_custody',
        created_at: nowIso,
        updated_at: nowIso,
        version: 1,
      });
    } else {
      fabrics[fabricIdx] = {
        ...fabrics[fabricIdx],
        stock_yards: Math.round((fabrics[fabricIdx].stock_yards - yardsNeeded) * 100) / 100,
      };
      movements.unshift({
        id: `MOV-${Date.now()}`,
        fabric_id,
        type: 'order_out',
        yards_delta: -yardsNeeded,
        ref_id: orderId,
        note_bn: `অর্ডার ${orderNo} এর জন্য কাপড় বরাদ্দ`,
        created_at: today,
      });
    }

    if (calc.advance_bdt > 0) {
      const accIdx = accounts.findIndex((a) => a.id === account_id);
      if (accIdx >= 0) {
        accounts[accIdx] = { ...accounts[accIdx], balance_bdt: accounts[accIdx].balance_bdt + calc.advance_bdt };
      }
      payments.unshift({
        id: `PAY-${Date.now()}`,
        direction: 'in',
        party_type: 'customer',
        party_id: customer_id,
        invoice_id: invoiceId,
        account_id,
        method: account_id === 'BA-04' ? 'bkash_sim' : account_id === 'BA-01' ? 'cash' : 'bank',
        amount_bdt: calc.advance_bdt,
        date: today,
        ref: `SIM-${orderNo}`,
        is_simulation: true,
        note_bn: `অর্ডার ${orderNo} অগ্রিম (পেমেন্ট সিমুলেশন)`,
      });
      txs.unshift({
        id: `TX-${Date.now()}`,
        date: today,
        account_id,
        type: 'credit',
        category: 'order_payment',
        description_bn: `অর্ডার ${orderNo} অগ্রিম আদায়`,
        amount_bdt: calc.advance_bdt,
        ref: orderNo,
        reconciled: false,
      });
    }

    await writeAtomicMulti(`ord-${orderId}`, [
      { filename: 'orders.json', data: [newOrder, ...orders] },
      { filename: 'invoices.json', data: [newInvoice, ...invoices] },
      { filename: 'production_jobs.json', data: [newJob, ...jobs] },
      { filename: 'fabrics.json', data: fabrics },
      { filename: 'inventory_movements.json', data: movements },
      { filename: 'payments.json', data: payments },
      { filename: 'bank_accounts.json', data: accounts },
      { filename: 'bank_transactions.json', data: txs },
      { filename: 'customer_fabrics.json', data: updatedCustomerFabrics },
    ]);

    const payload = {
      order: newOrder,
      invoice: newInvoice,
      job: newJob,
      customer_supplied_fabric,
      stock_deducted_yards: yardsNeeded,
    };
    await recordIdempotency(idemKey, payload);
    return { status: 201 as const, payload };
  });

  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result.payload, { status: result.status });
}
