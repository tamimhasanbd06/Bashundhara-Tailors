import type { MeasurementUnit } from '../domain/commerce';

/**
 * Lossless canonical-inch measurement conversion utilities.
 * Measurements are stored internally in inches with 4-decimal precision so that
 * toggling in -> cm -> in never drifts or loses user-entered precision.
 */
export const INCH_TO_CM = 2.54;

export function parseMeasurementToCanonicalInches(rawValue: string | number, unit: MeasurementUnit): number {
  const num = typeof rawValue === 'number' ? rawValue : parseFloat(String(rawValue).trim());
  if (!Number.isFinite(num)) return NaN;
  const inches = unit === 'cm' ? num / INCH_TO_CM : num;
  return Number(inches.toFixed(4));
}

export function formatInchesForUnit(valueIn: number, unit: MeasurementUnit): string {
  if (!Number.isFinite(valueIn)) return '';
  if (unit === 'cm') {
    const cm = valueIn * INCH_TO_CM;
    return Number(cm.toFixed(1)).toString();
  }
  return Number(valueIn.toFixed(2)).toString();
}

export function displayInchesNumeric(valueIn: number, unit: MeasurementUnit): number {
  if (!Number.isFinite(valueIn)) return 0;
  return unit === 'cm'
    ? Number((valueIn * INCH_TO_CM).toFixed(1))
    : Number(valueIn.toFixed(2));
}

export function normalizeCanonicalInches(rawMeasurementsIn: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [key, val] of Object.entries(rawMeasurementsIn)) {
    const num = Number(val);
    if (Number.isFinite(num)) {
      out[key] = Number(num.toFixed(4));
    }
  }
  return out;
}
