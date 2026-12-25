/**
 * বসুন্ধরা টেইলার্স — ০৪-কাস্টম-অর্ডার বিশুদ্ধ সহায়ক ফাংশনসমূহ
 * একক উৎস: নমুনা-তথ্য.json ও মাপের-ছক.json (tailorService এর মাধ্যমে)।
 * বাসায় গিয়ে মাপ নেওয়া (L05) স্থায়ীভাবে বাদ; কেবল ২টি অনুমোদিত পথ:
 *   ১) অনলাইনে নিজে মাপ দিন (আগের সংরক্ষিত মাপ বা নতুন মাপ)
 *   ২) সরাসরি দোকানে এসে মাপ দিন
 */

import { fromMm, parseLocaleDecimal, toBnDigits, toMm } from '../../domain/format';
import {
  DesignOption,
  Fabric,
  FabricSource,
  MeasurementDimension,
  MeasurementMode,
  MeasurementTemplate,
  MeasurementUnit,
  MeasurementValue,
  Product,
} from '../../domain/types';

export const ALLOWED_PHOTO_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export interface CustomOrderModeOption {
  mode: MeasurementMode;
  policyGroupBn: 'অনলাইনে নিজে' | 'দোকানে এসে';
  titleBn: string;
  descBn: string;
}

export const APPROVED_CUSTOM_ORDER_MODES: readonly CustomOrderModeOption[] = [
  {
    mode: 'previous',
    policyGroupBn: 'অনলাইনে নিজে',
    titleBn: 'আগের মাপ',
    descBn: 'সংরক্ষিত মাপের ইতিহাস ব্যবহার করুন',
  },
  {
    mode: 'new',
    policyGroupBn: 'অনলাইনে নিজে',
    titleBn: 'নতুন মাপ',
    descBn: 'ইঞ্চি বা সেমিতে নিজে মাপ লিখুন',
  },
  {
    mode: 'shop',
    policyGroupBn: 'দোকানে এসে',
    titleBn: 'দোকানে মাপ দেব',
    descBn: 'মাপ বাকি থাকবে; দোকানে যাচাইয়ের পর কাটিং শুরু হবে',
  },
];

export interface CustomOrderTotals {
  stitchingMinor: number;
  fabricMinor: number;
  extrasMinor: number;
  grandTotalMinor: number;
  yards: number;
}

export function isOrderFabricSelectable(fabric: Fabric): boolean {
  if (!fabric.published) return false;
  const yards = Number.parseFloat(fabric.availableYards);
  return Number.isFinite(yards) && yards > 0;
}

export function validateReferencePhoto(file: {
  type: string;
  size: number;
}): { valid: boolean; error: string | null } {
  if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
    return { valid: false, error: 'শুধু JPEG, PNG অথবা WebP ছবি দিন।' };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'খালি ফাইল গ্রহণযোগ্য নয়।' };
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return { valid: false, error: 'ছবির আকার সর্বোচ্চ ৫ এমবি হতে পারবে।' };
  }
  return { valid: true, error: null };
}

export function computeCustomOrderTotals(input: {
  product: Product | undefined;
  fabric: Fabric | undefined;
  fabricSource: FabricSource;
  design: Record<string, string>;
  options: DesignOption[];
}): CustomOrderTotals {
  const stitchingMinor = input.product?.stitchingMinor ?? 0;
  const parsedYards = Number.parseFloat(input.product?.requiredFabricYards ?? '2.5');
  const yards = Number.isFinite(parsedYards) && parsedYards > 0 ? parsedYards : 2.5;

  let extrasMinor = 0;
  for (const [group, label] of Object.entries(input.design)) {
    const found = input.options.find((o) => o.group === group && o.labelBn === label);
    if (found) extrasMinor += found.feeMinor;
  }

  const fabricMinor =
    input.fabricSource === 'shop' && input.fabric
      ? Math.round(input.fabric.pricePerYardMinor * yards)
      : 0;

  return {
    stitchingMinor,
    fabricMinor,
    extrasMinor,
    grandTotalMinor: stitchingMinor + fabricMinor + extrasMinor,
    yards,
  };
}

export function formatDimensionRangeBn(dim: MeasurementDimension, unit: MeasurementUnit): string {
  if (unit === 'in') {
    return `${toBnDigits(dim.minIn)}–${toBnDigits(dim.maxIn)} ইঞ্চি`;
  }
  const minCm = fromMm(toMm(dim.minIn, 'in'), 'cm');
  const maxCm = fromMm(toMm(dim.maxIn, 'in'), 'cm');
  return `${toBnDigits(minCm)}–${toBnDigits(maxCm)} সেমি`;
}

export function convertMeasurementInputs(
  inputs: Record<string, string>,
  fromUnit: MeasurementUnit,
  toUnit: MeasurementUnit,
): Record<string, string> {
  if (fromUnit === toUnit) return { ...inputs };
  const next: Record<string, string> = {};
  for (const [code, val] of Object.entries(inputs)) {
    const parsed = parseLocaleDecimal(val);
    if (parsed !== null && parsed > 0) {
      const mm = toMm(parsed, fromUnit);
      next[code] = String(fromMm(mm, toUnit));
    } else {
      next[code] = val;
    }
  }
  return next;
}

export function validateMeasurementInputs(
  template: MeasurementTemplate,
  inputs: Record<string, string>,
  unit: MeasurementUnit,
): {
  values: Record<string, MeasurementValue>;
  fieldErrors: Record<string, string>;
  firstError: string | null;
} {
  const values: Record<string, MeasurementValue> = {};
  const fieldErrors: Record<string, string> = {};
  let firstError: string | null = null;

  for (const dim of template.dimensions) {
    const raw = (inputs[dim.code] ?? '').trim();
    if (!raw) {
      if (dim.required) {
        const msg = `${dim.labelBn} এর সঠিক মাপ লিখুন।`;
        fieldErrors[dim.code] = msg;
        if (!firstError) firstError = msg;
      }
      continue;
    }

    const parsed = parseLocaleDecimal(raw);
    if (parsed === null || !Number.isFinite(parsed) || parsed <= 0) {
      const msg = `${dim.labelBn} এর মান শূন্য বা ঋণাত্মক হতে পারবে না।`;
      fieldErrors[dim.code] = msg;
      if (!firstError) firstError = msg;
      continue;
    }

    const canonicalMm = toMm(parsed, unit);
    const minMm = toMm(dim.minIn, 'in');
    const maxMm = toMm(dim.maxIn, 'in');

    if (canonicalMm < minMm || canonicalMm > maxMm) {
      const msg = `${dim.labelBn} এর সাধারণ সীমা ${formatDimensionRangeBn(dim, unit)}।`;
      fieldErrors[dim.code] = msg;
      if (!firstError) firstError = msg;
      continue;
    }

    values[dim.code] = {
      code: dim.code,
      rawInput: raw,
      unit,
      canonicalMm,
    };
  }

  return { values, fieldErrors, firstError };
}
