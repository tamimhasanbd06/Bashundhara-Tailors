import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { readSessionFromRequest } from '../../../../server/auth';
import { validateMeasurementsAgainstTemplate } from '../../../../server/commerceCalculations';
import {
  readCtMeasurementProfiles,
  readCtMeasurementTemplates,
  writeCtMeasurementProfiles,
} from '../../../../server/commerceDb';
import { assertRecordVersion, bumpRecordVersion, withDbLock } from '../../../../server/jsonDb';
import type { CtMeasurementProfile, MeasurementUnit } from '../../../../domain/commerce';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Customer Measurement Profiles — Strictly private per authenticated owner.
 * Admin/staff may inspect profiles via optional customer_id query for tailoring fulfillment.
 */
export async function GET(req: NextRequest) {
  const user = await readSessionFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const requestedCustomer = req.nextUrl.searchParams.get('customer_id')?.trim();
  const garmentFilter = req.nextUrl.searchParams.get('garment_type_id')?.trim();

  const isStaff = user.role_group === 'admin' || user.role_group === 'employee';
  const ownerId = user.customer_id ?? user.id;

  if (requestedCustomer && requestedCustomer !== ownerId && !isStaff) {
    return NextResponse.json(
      { error: 'Forbidden: cannot access another customer measurement profile' },
      { status: 403 },
    );
  }

  const targetOwner = requestedCustomer && isStaff ? requestedCustomer : isStaff && !user.customer_id ? null : ownerId;
  const all = await readCtMeasurementProfiles();
  const filtered = all.filter((p) => {
    if (targetOwner && p.customer_id !== targetOwner) return false;
    if (garmentFilter && p.garment_type_id !== garmentFilter) return false;
    return true;
  });

  return NextResponse.json({ profiles: filtered });
}

export async function POST(req: NextRequest) {
  const user = await readSessionFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const ownerId = user.customer_id ?? user.id;

  try {
    const body = (await req.json()) as {
      label?: string;
      garment_type_id?: string;
      unit?: MeasurementUnit;
      values_in?: Record<string, number>;
      notes?: string;
    };

    const label = String(body.label ?? '').trim().slice(0, 80);
    const garmentId = String(body.garment_type_id ?? '').trim();
    if (!label || !garmentId) {
      return NextResponse.json({ error: 'Profile label and garment type are required' }, { status: 400 });
    }

    const templates = await readCtMeasurementTemplates();
    const template = templates.find((t) => t.garment_type_id === garmentId);
    if (!template) {
      return NextResponse.json({ error: 'Unknown garment measurement template' }, { status: 400 });
    }

    const check = validateMeasurementsAgainstTemplate(template, body.values_in ?? {});
    if (!check.valid) {
      return NextResponse.json({ error: check.errors.join(' ') }, { status: 400 });
    }

    const created = await withDbLock('ct_measurement_profiles', async () => {
      const list = await readCtMeasurementProfiles();
      const now = new Date().toISOString();
      const profile: CtMeasurementProfile = {
        id: `MP-${randomUUID().slice(0, 8).toUpperCase()}`,
        customer_id: ownerId,
        label,
        garment_type_id: garmentId,
        unit: body.unit === 'cm' ? 'cm' : 'in',
        values_in: check.normalized_in,
        notes: String(body.notes ?? '').trim().slice(0, 240),
        created_at: now,
        updated_at: now,
        _version: 1,
      };
      list.unshift(profile);
      await writeCtMeasurementProfiles(list);
      return profile;
    });

    return NextResponse.json({ profile: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to save measurement profile' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const user = await readSessionFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const ownerId = user.customer_id ?? user.id;
  const isStaff = user.role_group === 'admin' || user.role_group === 'employee';

  try {
    const body = (await req.json()) as {
      id?: string;
      label?: string;
      unit?: MeasurementUnit;
      values_in?: Record<string, number>;
      notes?: string;
      _version?: number;
    };
    const id = String(body.id ?? '').trim();
    if (!id) return NextResponse.json({ error: 'Profile id is required' }, { status: 400 });

    const templates = await readCtMeasurementTemplates();

    const result = await withDbLock('ct_measurement_profiles', async () => {
      const list = await readCtMeasurementProfiles();
      const idx = list.findIndex((p) => p.id === id);
      if (idx < 0) return { status: 404 as const, error: 'Measurement profile not found' };
      const existing = list[idx];
      if (existing.customer_id !== ownerId && !isStaff) {
        return { status: 403 as const, error: 'Forbidden: cannot modify another customer profile' };
      }
      assertRecordVersion(existing.id, existing._version, body._version);

      const template = templates.find((t) => t.garment_type_id === existing.garment_type_id);
      if (!template) return { status: 400 as const, error: 'Template missing' };

      const nextValues = body.values_in
        ? validateMeasurementsAgainstTemplate(template, body.values_in)
        : { valid: true, normalized_in: existing.values_in, errors: [] };
      if (!nextValues.valid) {
        return { status: 400 as const, error: nextValues.errors.join(' ') };
      }

      const updated: CtMeasurementProfile = bumpRecordVersion({
        ...existing,
        label: body.label ? String(body.label).trim().slice(0, 80) : existing.label,
        unit: body.unit === 'cm' || body.unit === 'in' ? body.unit : existing.unit,
        values_in: nextValues.normalized_in,
        notes: body.notes !== undefined ? String(body.notes).trim().slice(0, 240) : existing.notes,
        updated_at: new Date().toISOString(),
      });
      list[idx] = updated;
      await writeCtMeasurementProfiles(list);
      return { status: 200 as const, profile: updated };
    });

    if (result.status !== 200) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ profile: result.profile });
  } catch {
    return NextResponse.json({ error: 'Failed to update measurement profile' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await readSessionFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const ownerId = user.customer_id ?? user.id;
  const isStaff = user.role_group === 'admin' || user.role_group === 'employee';
  const id = req.nextUrl.searchParams.get('id')?.trim();
  if (!id) return NextResponse.json({ error: 'Profile id is required' }, { status: 400 });

  const result = await withDbLock('ct_measurement_profiles', async () => {
    const list = await readCtMeasurementProfiles();
    const existing = list.find((p) => p.id === id);
    if (!existing) return { status: 404 as const, error: 'Profile not found' };
    if (existing.customer_id !== ownerId && !isStaff) {
      return { status: 403 as const, error: 'Forbidden' };
    }
    await writeCtMeasurementProfiles(list.filter((p) => p.id !== id));
    return { status: 200 as const };
  });

  if (result.status !== 200) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ deleted: true });
}
