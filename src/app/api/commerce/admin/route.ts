import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '../../../../server/auth';
import {
  readCommerceOrderHistory,
  readCommerceOrderItems,
  readCommerceOrders,
  readCommerceStockMovements,
  readCtConsumptionRules,
  readCtCountries,
  readCtDesignOptions,
  readCtDesignValues,
  readCtFabricGarmentCompat,
  readCtFabrics,
  readCtFabricVariants,
  readCtGarmentTypes,
  readCtMeasurementTemplates,
  readCtTailoringCharges,
  readRmCategories,
  readRmColors,
  readRmImages,
  readRmProducts,
  readRmSizes,
  readRmVariants,
  writeCommerceStockMovements,
  writeCtConsumptionRules,
  writeCtCountries,
  writeCtFabricGarmentCompat,
  writeCtFabrics,
  writeCtFabricVariants,
  writeCtTailoringCharges,
  writeRmProducts,
  writeRmVariants,
} from '../../../../server/commerceDb';
import { bumpRecordVersion, withDbLock } from '../../../../server/jsonDb';

export const dynamic = 'force-dynamic';

/**
 * Admin-only Commerce Management API (strict 401/403).
 * Manages Readymade products/variants/stock, Custom Tailoring countries/fabrics/compatibility,
 * consumption rules, tailoring charges, and commerce orders.
 */
export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  const [
    rmCategories,
    rmProducts,
    rmColors,
    rmSizes,
    rmImages,
    rmVariants,
    ctCountries,
    ctFabrics,
    ctFabricVariants,
    ctGarments,
    ctCompat,
    ctOptions,
    ctValues,
    ctTemplates,
    ctRules,
    ctCharges,
    orders,
    orderItems,
    orderHistory,
  ] = await Promise.all([
    readRmCategories(),
    readRmProducts(),
    readRmColors(),
    readRmSizes(),
    readRmImages(),
    readRmVariants(),
    readCtCountries(),
    readCtFabrics(),
    readCtFabricVariants(),
    readCtGarmentTypes(),
    readCtFabricGarmentCompat(),
    readCtDesignOptions(),
    readCtDesignValues(),
    readCtMeasurementTemplates(),
    readCtConsumptionRules(),
    readCtTailoringCharges(),
    readCommerceOrders(),
    readCommerceOrderItems(),
    readCommerceOrderHistory(),
  ]);

  return NextResponse.json({
    readymade: {
      categories: rmCategories,
      products: rmProducts,
      colors: rmColors,
      sizes: rmSizes,
      images: rmImages,
      variants: rmVariants,
    },
    custom_tailoring: {
      countries: ctCountries,
      fabrics: ctFabrics,
      fabric_variants: ctFabricVariants,
      garments: ctGarments,
      compat: ctCompat,
      options: ctOptions,
      values: ctValues,
      templates: ctTemplates,
      rules: ctRules,
      charges: ctCharges,
    },
    orders: orders.map((o) => ({
      ...o,
      items: orderItems.filter((i) => i.order_id === o.id),
      history: orderHistory
        .filter((h) => h.order_id === o.id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    })),
  });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  try {
    const body = (await req.json()) as {
      entity?: string;
      id?: string;
      payload?: Record<string, unknown>;
    };

    const entity = String(body.entity ?? '').trim();
    const id = String(body.id ?? '').trim();
    const payload = body.payload ?? {};

    if (!entity || !id) {
      return NextResponse.json({ error: 'Entity and id are required' }, { status: 400 });
    }

    if (entity === 'rm_variant') {
      const updated = await withDbLock('rm_variants', async () => {
        const list = await readRmVariants();
        const idx = list.findIndex((v) => v.id === id);
        if (idx < 0) return null;
        const curr = list[idx];
        const nextStock =
          payload.stock_qty !== undefined
            ? Math.max(0, Math.floor(Number(payload.stock_qty)))
            : curr.stock_qty;
        const nextPrice =
          payload.price_bdt !== undefined
            ? Math.max(0, Math.round(Number(payload.price_bdt)))
            : curr.price_bdt;
        const nextActive =
          payload.is_active !== undefined ? Boolean(payload.is_active) : curr.is_active;

        const delta = nextStock - curr.stock_qty;
        list[idx] = bumpRecordVersion({
          ...curr,
          stock_qty: nextStock,
          price_bdt: nextPrice,
          is_active: nextActive,
        });
        await writeRmVariants(list);

        if (delta !== 0) {
          const moves = await readCommerceStockMovements();
          moves.unshift({
            id: `CMOV-${randomUUID().slice(0, 8).toUpperCase()}`,
            target_type: 'READYMADE_VARIANT',
            target_id: id,
            delta,
            reason: 'admin_adjustment',
            note: `Admin updated stock for ${curr.sku}`,
            created_by: admin.id,
            created_at: new Date().toISOString(),
          });
          await writeCommerceStockMovements(moves);
        }
        return list[idx];
      });
      if (!updated) return NextResponse.json({ error: 'Variant not found' }, { status: 404 });
      return NextResponse.json({ updated });
    }

    if (entity === 'rm_product') {
      const updated = await withDbLock('rm_products', async () => {
        const list = await readRmProducts();
        const idx = list.findIndex((p) => p.id === id);
        if (idx < 0) return null;
        const curr = list[idx];
        list[idx] = bumpRecordVersion({
          ...curr,
          name_bn: payload.name_bn ? String(payload.name_bn).trim().slice(0, 120) : curr.name_bn,
          name_en: payload.name_en ? String(payload.name_en).trim().slice(0, 120) : curr.name_en,
          base_price_bdt:
            payload.base_price_bdt !== undefined
              ? Math.max(0, Math.round(Number(payload.base_price_bdt)))
              : curr.base_price_bdt,
          is_active: payload.is_active !== undefined ? Boolean(payload.is_active) : curr.is_active,
          featured: payload.featured !== undefined ? Boolean(payload.featured) : curr.featured,
        });
        await writeRmProducts(list);
        return list[idx];
      });
      if (!updated) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      return NextResponse.json({ updated });
    }

    if (entity === 'ct_fabric') {
      const updated = await withDbLock('ct_fabrics', async () => {
        const list = await readCtFabrics();
        const idx = list.findIndex((f) => f.id === id);
        if (idx < 0) return null;
        const curr = list[idx];
        list[idx] = bumpRecordVersion({
          ...curr,
          price_per_unit_bdt:
            payload.price_per_unit_bdt !== undefined
              ? Math.max(0, Math.round(Number(payload.price_per_unit_bdt)))
              : curr.price_per_unit_bdt,
          stock_yards:
            payload.stock_yards !== undefined
              ? Math.max(0, Number(Number(payload.stock_yards).toFixed(2)))
              : curr.stock_yards,
          is_active: payload.is_active !== undefined ? Boolean(payload.is_active) : curr.is_active,
        });
        await writeCtFabrics(list);
        return list[idx];
      });
      if (!updated) return NextResponse.json({ error: 'Fabric not found' }, { status: 404 });
      return NextResponse.json({ updated });
    }

    if (entity === 'ct_fabric_variant') {
      const updated = await withDbLock('ct_fabric_variants', async () => {
        const list = await readCtFabricVariants();
        const idx = list.findIndex((v) => v.id === id);
        if (idx < 0) return null;
        const curr = list[idx];
        const nextYards =
          payload.stock_yards !== undefined
            ? Math.max(0, Number(Number(payload.stock_yards).toFixed(2)))
            : curr.stock_yards;
        list[idx] = bumpRecordVersion({
          ...curr,
          stock_yards: nextYards,
          is_active: payload.is_active !== undefined ? Boolean(payload.is_active) : curr.is_active,
        });
        await writeCtFabricVariants(list);
        return list[idx];
      });
      if (!updated) return NextResponse.json({ error: 'Fabric variant not found' }, { status: 404 });
      return NextResponse.json({ updated });
    }

    if (entity === 'ct_country') {
      const updated = await withDbLock('ct_fabric_countries', async () => {
        const list = await readCtCountries();
        const idx = list.findIndex((c) => c.id === id);
        if (idx < 0) return null;
        const curr = list[idx];
        list[idx] = bumpRecordVersion({
          ...curr,
          is_active: payload.is_active !== undefined ? Boolean(payload.is_active) : curr.is_active,
        });
        await writeCtCountries(list);
        return list[idx];
      });
      if (!updated) return NextResponse.json({ error: 'Country not found' }, { status: 404 });
      return NextResponse.json({ updated });
    }

    if (entity === 'ct_consumption_rule') {
      const updated = await withDbLock('ct_consumption_rules', async () => {
        const list = await readCtConsumptionRules();
        const idx = list.findIndex((r) => r.id === id);
        if (idx < 0) return null;
        const curr = list[idx];
        list[idx] = bumpRecordVersion({
          ...curr,
          base_yards:
            payload.base_yards !== undefined
              ? Math.max(0.5, Number(payload.base_yards))
              : curr.base_yards,
          min_yards:
            payload.min_yards !== undefined
              ? Math.max(0.5, Number(payload.min_yards))
              : curr.min_yards,
          max_yards:
            payload.max_yards !== undefined
              ? Math.max(1, Number(payload.max_yards))
              : curr.max_yards,
          reference_width_in:
            payload.reference_width_in !== undefined
              ? Math.max(28, Number(payload.reference_width_in))
              : curr.reference_width_in,
          is_demo_rule: false,
        });
        await writeCtConsumptionRules(list);
        return list[idx];
      });
      if (!updated) return NextResponse.json({ error: 'Rule not found' }, { status: 404 });
      return NextResponse.json({ updated });
    }

    if (entity === 'ct_tailoring_charge') {
      const updated = await withDbLock('ct_tailoring_charges', async () => {
        const list = await readCtTailoringCharges();
        const idx = list.findIndex((c) => c.id === id);
        if (idx < 0) return null;
        const curr = list[idx];
        list[idx] = bumpRecordVersion({
          ...curr,
          base_charge_bdt:
            payload.base_charge_bdt !== undefined
              ? Math.max(0, Math.round(Number(payload.base_charge_bdt)))
              : curr.base_charge_bdt,
          is_active: payload.is_active !== undefined ? Boolean(payload.is_active) : curr.is_active,
        });
        await writeCtTailoringCharges(list);
        return list[idx];
      });
      if (!updated) return NextResponse.json({ error: 'Tailoring charge not found' }, { status: 404 });
      return NextResponse.json({ updated });
    }

    return NextResponse.json({ error: 'Unsupported entity type' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Failed to update commerce entity' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (admin instanceof NextResponse) return admin;

  try {
    const body = (await req.json()) as {
      action?: string;
      fabric_id?: string;
      garment_type_id?: string;
    };

    if (body.action === 'toggle_compat' && body.fabric_id && body.garment_type_id) {
      const list = await withDbLock('ct_fabric_garment_compat', async () => {
        const existing = await readCtFabricGarmentCompat();
        const foundIdx = existing.findIndex(
          (c) => c.fabric_id === body.fabric_id && c.garment_type_id === body.garment_type_id,
        );
        if (foundIdx >= 0) {
          const next = existing.filter((_, idx) => idx !== foundIdx);
          await writeCtFabricGarmentCompat(next);
          return next;
        }
        const next = [
          ...existing,
          {
            id: `CFGC-${randomUUID().slice(0, 6).toUpperCase()}`,
            fabric_id: body.fabric_id!,
            garment_type_id: body.garment_type_id!,
            is_recommended: false,
          },
        ];
        await writeCtFabricGarmentCompat(next);
        return next;
      });
      return NextResponse.json({ compat: list });
    }

    return NextResponse.json({ error: 'Unsupported admin action' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Admin action failed' }, { status: 500 });
  }
}
