import { NextRequest, NextResponse } from 'next/server';
import {
  calculateCommerceTotals,
  resolveAndPriceCustomConfig,
} from '../../../../server/commerceCalculations';
import { loadCustomTailoringContext, readRmColors, readRmImages, readRmProducts, readRmSizes, readRmVariants } from '../../../../server/commerceDb';
import { CorruptedDataError, getStorageMode } from '../../../../server/jsonDb';
import type { CommerceQuoteResponse, DirectCheckoutPayload } from '../../../../domain/commerce';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const storageMode = getStorageMode();
  const cacheControl =
    storageMode === 'ephemeral_memory_demo'
      ? 'public, max-age=0, s-maxage=30, stale-while-revalidate=60'
      : 'no-store';
  try {
    const ctx = await loadCustomTailoringContext();
    const countryFilter = req.nextUrl.searchParams.get('country_id')?.trim();
    const fabricFilter = req.nextUrl.searchParams.get('fabric_id')?.trim();

    const activeFabrics = ctx.fabrics.filter((f) => f.is_active);
    const countries = ctx.countries
      .filter((c) => c.is_active)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => {
        const countryFabrics = activeFabrics.filter((f) => f.country_id === c.id);
        return {
          ...c,
          fabric_count: countryFabrics.length,
          hero_image:
            c.hero_image ||
            countryFabrics.find((f) => Boolean(f.image_url))?.image_url ||
            '/assets/fabrics/25-editorial-jamdani-emerald.jpg',
        };
      });

    const fabrics = activeFabrics
      .filter((f) => !countryFilter || f.country_id === countryFilter)
      .map((f) => ({
        ...f,
        variants: ctx.fabricVariants.filter((v) => v.fabric_id === f.id && v.is_active),
        compatible_garment_ids: ctx.compat
          .filter((cm) => cm.fabric_id === f.id)
          .map((cm) => cm.garment_type_id),
      }));

    const allowedGarmentIds = fabricFilter
      ? new Set(ctx.compat.filter((cm) => cm.fabric_id === fabricFilter).map((cm) => cm.garment_type_id))
      : null;

    const garments = ctx.garments
      .filter((g) => g.is_active && (!allowedGarmentIds || allowedGarmentIds.has(g.id)))
      .sort((a, b) => a.sort_order - b.sort_order);

    return NextResponse.json(
      {
        countries,
        fabrics,
        garments,
        compat: ctx.compat,
        options: ctx.options.filter((o) => o.is_active).sort((a, b) => a.sort_order - b.sort_order),
        values: ctx.values.filter((v) => v.is_active).sort((a, b) => a.sort_order - b.sort_order),
        compat_rules: ctx.compatRules.filter((r) => r.is_active),
        settings: ctx.settings,
        templates: ctx.templates,
        rules: ctx.rules,
        charges: ctx.charges.filter((c) => c.is_active),
        storage_mode: storageMode,
      },
      {
        headers: {
          'Cache-Control': cacheControl,
          'X-BT-Storage-Mode': storageMode,
        },
      },
    );
  } catch (err) {
    if (err instanceof CorruptedDataError) {
      return NextResponse.json(
        { error: 'Storage integrity error' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return NextResponse.json(
      { error: 'Failed to load custom tailoring catalog' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}

/**
 * POST /api/commerce/custom-tailoring
 * Computes authoritative server-side price quote for Readymade and/or Custom Tailoring items.
 * Never trusts any client-supplied price or total.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      readymade_items?: DirectCheckoutPayload['readymade_items'];
      custom_config?: DirectCheckoutPayload['custom_config'];
      delivery_method?: 'pickup' | 'courier_narayanganj' | 'courier_bd';
      discount_code?: string;
    };

    const deliveryMethod =
      body.delivery_method === 'pickup' ||
      body.delivery_method === 'courier_narayanganj' ||
      body.delivery_method === 'courier_bd'
        ? body.delivery_method
        : 'courier_narayanganj';

    const items: CommerceQuoteResponse['items'] = [];
    let subtotal = 0;

    if (Array.isArray(body.readymade_items) && body.readymade_items.length > 0) {
      const [products, variants, colors, sizes, images] = await Promise.all([
        readRmProducts(),
        readRmVariants(),
        readRmColors(),
        readRmSizes(),
        readRmImages(),
      ]);
      const prodMap = new Map(products.map((p) => [p.id, p]));
      const colorMap = new Map(colors.map((c) => [c.id, c]));
      const sizeMap = new Map(sizes.map((s) => [s.id, s]));

      for (const reqItem of body.readymade_items) {
        const qty = Math.max(1, Math.min(20, Math.floor(Number(reqItem.qty) || 0)));
        const variant = variants.find((v) => v.id === reqItem.variant_id && v.is_active);
        if (!variant) {
          return NextResponse.json({ error: 'Selected readymade variant is unavailable' }, { status: 400 });
        }
        if (variant.stock_qty < qty) {
          return NextResponse.json({ error: `Insufficient stock for ${variant.sku}` }, { status: 409 });
        }
        const product = prodMap.get(variant.product_id);
        const color = colorMap.get(variant.color_id);
        const size = sizeMap.get(variant.size_id);
        if (!product || !product.is_active || !color || !size) {
          return NextResponse.json({ error: 'Product metadata missing' }, { status: 400 });
        }
        const img =
          images.find((i) => i.product_id === product.id && i.color_id === color.id)?.url ??
          images.find((i) => i.product_id === product.id)?.url ??
          '/assets/tailoring/panjabi-forest-cotton.jpg';
        const lineTotal = variant.price_bdt * qty;
        subtotal += lineTotal;
        items.push({
          item_type: 'READYMADE',
          qty,
          unit_price_bdt: variant.price_bdt,
          line_total_bdt: lineTotal,
          summary_bn: `${product.name_bn} — ${color.name_bn} / ${size.code}`,
          summary_en: `${product.name_en} — ${color.name_en} / ${size.code}`,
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
      const ctx = await loadCustomTailoringContext();
      const qty = Math.max(1, Math.min(10, Math.floor(Number(body.custom_config.qty) || 1)));
      const priced = resolveAndPriceCustomConfig(body.custom_config, ctx);
      if (!priced.ok) {
        return NextResponse.json({ error: priced.error }, { status: 400 });
      }
      const fVariant = ctx.fabricVariants.find((v) => v.id === priced.snapshot.fabric_variant_id);
      if (!fVariant || fVariant.stock_yards < priced.required_yards * qty) {
        return NextResponse.json(
          { error: 'Insufficient fabric stock for the required yardage' },
          { status: 409 },
        );
      }
      const lineTotal = priced.unit_price_bdt * qty;
      subtotal += lineTotal;
      items.push({
        item_type: 'CUSTOM',
        qty,
        unit_price_bdt: priced.unit_price_bdt,
        line_total_bdt: lineTotal,
        summary_bn: `কাস্টম ${priced.snapshot.garment_name_bn} — ${priced.snapshot.fabric_name_bn} (${priced.snapshot.fabric_color_bn})`,
        summary_en: `Custom ${priced.snapshot.garment_name_en} — ${priced.snapshot.fabric_name_en} (${priced.snapshot.fabric_color_en})`,
        custom_snapshot: priced.snapshot,
      });
    }

    if (items.length === 0) {
      return NextResponse.json({ error: 'No items provided for quote' }, { status: 400 });
    }

    const totals = calculateCommerceTotals({
      subtotalBdt: subtotal,
      deliveryMethod,
      discountCode: body.discount_code,
    });

    const response: CommerceQuoteResponse = {
      currency: 'BDT',
      items,
      ...totals,
      is_demo_pricing: true,
    };
    return NextResponse.json(response);
  } catch (err) {
    if (err instanceof CorruptedDataError) {
      return NextResponse.json({ error: 'Storage integrity error' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Failed to compute quote' }, { status: 500 });
  }
}
