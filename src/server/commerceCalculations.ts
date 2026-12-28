import {
  CtConfigurationSnapshot,
  CtConsumptionRule,
  CtDesignCompatRule,
  CtDesignOption,
  CtDesignValue,
  CtFabric,
  CtFabricCountry,
  CtFabricGarmentCompat,
  CtFabricVariant,
  CtGarmentType,
  CtMeasurementTemplate,
  CtSettings,
  CtTailoringCharge,
  MeasurementMethod,
  MeasurementUnit,
} from '../domain/commerce';
import {
  displayInchesNumeric,
  INCH_TO_CM,
  parseMeasurementToCanonicalInches,
} from '../services/measurementUnits';

export { INCH_TO_CM };

export function toInches(value: number, unit: MeasurementUnit): number {
  const res = parseMeasurementToCanonicalInches(value, unit);
  return Number.isFinite(res) ? res : 0;
}

export function fromInches(valueIn: number, unit: MeasurementUnit): number {
  return displayInchesNumeric(valueIn, unit);
}

/**
 * Evaluates a configurable fabric consumption rule from DB.
 * Uses explicit rule parameters (no opaque hardcoded production formulas).
 */
export function calculateRequiredFabricYards(
  rule: CtConsumptionRule,
  fabricWidthIn: number,
  measurementsIn: Record<string, number>,
): number {
  const safeWidth = Math.max(28, Number(fabricWidthIn) || rule.reference_width_in);
  // Adjust gently when chosen fabric width differs from the rule's reference width
  const widthFactor = Math.max(0.75, Math.min(1.35, rule.reference_width_in / safeWidth));
  const lengthVal = Number(measurementsIn[rule.length_key] ?? rule.reference_length_in);
  const chestVal = Number(measurementsIn[rule.chest_key] ?? rule.reference_chest_in);

  const extraLen = Math.max(0, lengthVal - rule.reference_length_in);
  const extraChest = Math.max(0, chestVal - rule.reference_chest_in);

  const raw =
    (rule.base_yards +
      extraLen * rule.per_extra_length_in_yards +
      extraChest * rule.per_extra_chest_in_yards) *
    widthFactor;

  const step = rule.rounding_step_yards > 0 ? rule.rounding_step_yards : 0.25;
  const rounded = Math.ceil(raw / step) * step;
  const clamped = Math.max(rule.min_yards, Math.min(rule.max_yards, rounded));
  return Number(clamped.toFixed(2));
}

export function validateMeasurementsAgainstTemplate(
  template: CtMeasurementTemplate,
  rawMeasurementsIn: Record<string, number>,
): { valid: boolean; normalized_in: Record<string, number>; errors: string[] } {
  const normalized_in: Record<string, number> = {};
  const errors: string[] = [];

  for (const field of template.fields) {
    const val = Number(rawMeasurementsIn[field.key]);
    if (!Number.isFinite(val)) {
      if (field.required) {
        errors.push(`${field.label_en} is required.`);
      }
      continue;
    }
    if (val < field.min_in || val > field.max_in) {
      errors.push(
        `${field.label_en} must be between ${field.min_in}" and ${field.max_in}".`,
      );
    } else {
      normalized_in[field.key] = Number(val.toFixed(4));
    }
  }

  return { valid: errors.length === 0, normalized_in, errors };
}

export interface CustomConfigValidationInput {
  country_id: string;
  fabric_id: string;
  fabric_variant_id: string;
  garment_type_id: string;
  option_selections: Record<string, string>;
  measurement_method?: MeasurementMethod;
  measurement_unit: MeasurementUnit;
  measurements_in: Record<string, number>;
  measurement_profile_id?: string;
}

export interface CustomConfigContext {
  countries: CtFabricCountry[];
  fabrics: CtFabric[];
  fabricVariants: CtFabricVariant[];
  garments: CtGarmentType[];
  compat: CtFabricGarmentCompat[];
  options: CtDesignOption[];
  values: CtDesignValue[];
  templates: CtMeasurementTemplate[];
  rules: CtConsumptionRule[];
  charges: CtTailoringCharge[];
  compatRules?: CtDesignCompatRule[];
  settings?: CtSettings;
}

export function resolveAndPriceCustomConfig(
  input: CustomConfigValidationInput,
  ctx: CustomConfigContext,
): { ok: true; snapshot: CtConfigurationSnapshot; unit_price_bdt: number; required_yards: number } | { ok: false; error: string } {
  const country = ctx.countries.find((c) => c.id === input.country_id && c.is_active);
  if (!country) return { ok: false, error: 'Selected fabric country is unavailable.' };

  const fabric = ctx.fabrics.find((f) => f.id === input.fabric_id && f.is_active);
  if (!fabric) return { ok: false, error: 'Selected fabric is unavailable.' };
  if (fabric.country_id !== country.id) {
    return { ok: false, error: 'Selected fabric does not belong to the chosen country.' };
  }

  const variant = ctx.fabricVariants.find(
    (v) => v.id === input.fabric_variant_id && v.fabric_id === fabric.id && v.is_active,
  );
  if (!variant) return { ok: false, error: 'Selected fabric color is unavailable.' };

  const garment = ctx.garments.find((g) => g.id === input.garment_type_id && g.is_active);
  if (!garment) return { ok: false, error: 'Selected garment type is unavailable.' };

  const compatible = ctx.compat.some(
    (c) => c.fabric_id === fabric.id && c.garment_type_id === garment.id,
  );
  if (!compatible) {
    return { ok: false, error: 'This garment type is not compatible with the selected fabric.' };
  }

  const garmentOptions = ctx.options
    .filter((o) => o.garment_type_id === garment.id && o.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  const selected_options: CtConfigurationSnapshot['selected_options'] = [];
  let customization_cost_bdt = 0;

  for (const opt of garmentOptions) {
    const chosenValId = input.option_selections?.[opt.id];
    const optValues = ctx.values.filter((v) => v.option_id === opt.id && v.is_active);
    const chosenVal = chosenValId
      ? optValues.find((v) => v.id === chosenValId)
      : opt.required
        ? optValues.find((v) => v.is_default) ?? optValues[0]
        : undefined;

    if (opt.required && !chosenVal) {
      return { ok: false, error: `Please choose a valid option for ${opt.label_en}.` };
    }
    if (chosenVal) {
      const extra = Math.max(0, Math.round(chosenVal.extra_price_bdt));
      customization_cost_bdt += extra;
      selected_options.push({
        option_id: opt.id,
        group_key: opt.group_key,
        label_bn: opt.label_bn,
        label_en: opt.label_en,
        value_id: chosenVal.id,
        value_code: chosenVal.code,
        value_label_bn: chosenVal.label_bn,
        value_label_en: chosenVal.label_en,
        extra_price_bdt: extra,
      });
    }
  }

  // Enforce design option compatibility rules server-side
  const activeCompatRules = (ctx.compatRules ?? []).filter(
    (r) => r.is_active && r.garment_type_id === garment.id,
  );
  const selectedValueIds = new Set(selected_options.map((s) => s.value_id));
  for (const rule of activeCompatRules) {
    if (selectedValueIds.has(rule.source_value_id) && selectedValueIds.has(rule.incompatible_value_id)) {
      return { ok: false, error: rule.reason_en || 'Selected design options are incompatible.' };
    }
  }

  const template = ctx.templates.find((t) => t.garment_type_id === garment.id);
  if (!template) return { ok: false, error: 'Measurement template missing for this garment.' };

  const measurementMethod: MeasurementMethod =
    input.measurement_method === 'showroom'
      ? 'showroom'
      : input.measurement_method === 'profile'
        ? 'profile'
        : 'new';

  let normalizedMeasurementsIn: Record<string, number> = {};
  let measurementStatus: CtConfigurationSnapshot['measurement_status'] = 'provided';
  let priceIsEstimate = false;

  if (measurementMethod === 'showroom') {
    const showroomAllowed = ctx.settings?.showroom_measurement_enabled ?? true;
    if (!showroomAllowed) {
      return { ok: false, error: 'Showroom measurement booking is currently disabled.' };
    }
    measurementStatus = 'pending_showroom';
    priceIsEstimate = true;
    // Use reference defaults solely to calculate an initial estimated yardage & price
    for (const f of template.fields) {
      normalizedMeasurementsIn[f.key] = f.default_in;
    }
  } else {
    const validation = validateMeasurementsAgainstTemplate(template, input.measurements_in ?? {});
    if (!validation.valid) {
      return { ok: false, error: validation.errors.join(' ') };
    }
    normalizedMeasurementsIn = validation.normalized_in;
  }

  const rule = ctx.rules.find((r) => r.garment_type_id === garment.id);
  if (!rule) return { ok: false, error: 'Fabric consumption rule missing for this garment.' };

  const charge = ctx.charges.find((c) => c.garment_type_id === garment.id && c.is_active);
  if (!charge) return { ok: false, error: 'Tailoring charge not configured for this garment.' };

  const required_yards = calculateRequiredFabricYards(rule, fabric.width_in, normalizedMeasurementsIn);
  const fabric_cost_bdt = Math.round(required_yards * fabric.price_per_unit_bdt);
  const tailoring_charge_bdt = Math.round(charge.base_charge_bdt);
  const unit_price_bdt = fabric_cost_bdt + tailoring_charge_bdt + customization_cost_bdt;

  return {
    ok: true,
    unit_price_bdt,
    required_yards,
    snapshot: {
      country_id: country.id,
      country_name_bn: country.name_bn,
      country_name_en: country.name_en,
      fabric_id: fabric.id,
      fabric_name_bn: fabric.name_bn,
      fabric_name_en: fabric.name_en,
      fabric_variant_id: variant.id,
      fabric_color_bn: variant.color_name_bn,
      fabric_color_en: variant.color_name_en,
      fabric_color_hex: variant.hex,
      fabric_width_in: fabric.width_in,
      fabric_price_per_yard_bdt: fabric.price_per_unit_bdt,
      garment_type_id: garment.id,
      garment_name_bn: garment.name_bn,
      garment_name_en: garment.name_en,
      selected_options,
      measurement_method: measurementMethod,
      measurement_status: measurementStatus,
      measurement_unit: input.measurement_unit === 'cm' ? 'cm' : 'in',
      measurements_in: measurementMethod === 'showroom' ? {} : normalizedMeasurementsIn,
      measurement_profile_id: measurementMethod === 'showroom' ? undefined : input.measurement_profile_id,
      required_yards,
      consumption_rule_id: rule.id,
      fabric_cost_bdt,
      tailoring_charge_bdt,
      customization_cost_bdt,
      price_is_estimate: priceIsEstimate,
      is_demo_formula: rule.is_demo_rule,
    },
  };
}

export function calculateDeliveryFeeBdt(
  method: 'pickup' | 'courier_narayanganj' | 'courier_bd',
  subtotalBdt: number,
): number {
  if (method === 'pickup') return 0;
  if (subtotalBdt >= 12000) return 0;
  return method === 'courier_narayanganj' ? 80 : 140;
}

const VALID_DEMO_COUPONS: Readonly<Record<string, { rate: number; maxDiscountBdt: number; minSubtotalBdt: number }>> = {
  HERITAGE5: { rate: 0.05, maxDiscountBdt: 1500, minSubtotalBdt: 3000 },
  EID10: { rate: 0.1, maxDiscountBdt: 2500, minSubtotalBdt: 6000 },
};

export function calculateCommerceDiscountBdt(
  subtotalBdt: number,
  discountCode?: string | null,
): { discount_bdt: number; applied_code?: string } {
  const clean = discountCode?.trim().toUpperCase();
  if (!clean) return { discount_bdt: 0 };
  const coupon = VALID_DEMO_COUPONS[clean];
  if (!coupon || subtotalBdt < coupon.minSubtotalBdt) {
    return { discount_bdt: 0 };
  }
  const raw = Math.round(subtotalBdt * coupon.rate);
  return { discount_bdt: Math.min(raw, coupon.maxDiscountBdt), applied_code: clean };
}

export function calculateCommerceTotals(params: {
  subtotalBdt: number;
  deliveryMethod: 'pickup' | 'courier_narayanganj' | 'courier_bd';
  discountCode?: string | null;
  taxRate?: number;
}): {
  subtotal_bdt: number;
  discount_bdt: number;
  discount_code?: string;
  tax_bdt: number;
  delivery_fee_bdt: number;
  total_bdt: number;
} {
  const subtotal_bdt = Math.max(0, Math.round(params.subtotalBdt));
  const { discount_bdt, applied_code } = calculateCommerceDiscountBdt(subtotal_bdt, params.discountCode);
  const taxable = Math.max(0, subtotal_bdt - discount_bdt);
  const safeTaxRate = Math.max(0, Math.min(0.25, params.taxRate ?? 0));
  const tax_bdt = Math.round(taxable * safeTaxRate);
  const delivery_fee_bdt = calculateDeliveryFeeBdt(params.deliveryMethod, taxable);
  const total_bdt = taxable + tax_bdt + delivery_fee_bdt;

  return {
    subtotal_bdt,
    discount_bdt,
    discount_code: applied_code,
    tax_bdt,
    delivery_fee_bdt,
    total_bdt,
  };
}
