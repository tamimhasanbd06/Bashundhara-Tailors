import { NextRequest, NextResponse } from 'next/server';
import { requireStaff } from '../../../../server/auth';
import {
  readOrders,
  readProductionJobs,
  withDbLock,
  writeAtomicMulti,
} from '../../../../server/jsonDb';

const ALLOWED_STAGES = new Set(['pending_measure', 'cutting', 'stitching', 'qc', 'ready', 'delivered']);

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(req: NextRequest) {
  const auth = await requireStaff(req);
  if (auth instanceof NextResponse) return auth;

  let body: { job_id?: unknown; stage?: unknown; note_bn?: unknown };
  try {
    body = (await req.json()) as { job_id?: unknown; stage?: unknown; note_bn?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const jobId = typeof body.job_id === 'string' ? body.job_id.trim() : '';
  const stage = typeof body.stage === 'string' ? body.stage.trim() : '';
  const noteBn = typeof body.note_bn === 'string' ? body.note_bn.trim() : '';

  if (!jobId || !ALLOWED_STAGES.has(stage)) {
    return NextResponse.json({ error: 'Valid job_id and stage are required' }, { status: 400 });
  }

  const result = await withDbLock('erp-tx', async () => {
    const [jobs, orders] = await Promise.all([readProductionJobs(), readOrders()]);
    const idx = jobs.findIndex((j) => j.id === jobId);
    if (idx < 0) return null;
    const today = new Date().toISOString().slice(0, 10);
    const typedStage = stage as typeof jobs[number]['stage'];
    jobs[idx] = {
      ...jobs[idx],
      stage: typedStage,
      updated_at: today,
      note_bn: noteBn || jobs[idx].note_bn,
    };
    const ordIdx = orders.findIndex((o) => o.id === jobs[idx].order_id);
    if (ordIdx >= 0) {
      orders[ordIdx] = { ...orders[ordIdx], status: typedStage };
    }
    await writeAtomicMulti(`prod-${jobId}-${Date.now()}`, [
      { filename: 'production_jobs.json', data: jobs },
      { filename: 'orders.json', data: orders },
    ]);
    return jobs[idx];
  });

  if (!result) return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  return NextResponse.json({ job: result });
}
