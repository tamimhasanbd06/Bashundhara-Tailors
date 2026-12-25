/**
 * বসুন্ধরা টেইলার্স — ০৭-ডেস্ক বিশুদ্ধ সহায়ক ফাংশনসমূহ
 * একক উৎস: নমুনা-তথ্য.json ও মাপের-ছক.json (tailorService এর মাধ্যমে)।
 * বাসায় গিয়ে মাপ নেওয়া (L05) স্থায়ীভাবে বাদ; কেবল অনলাইনে নিজে বা দোকানে এসে।
 */

import { parseLocaleDecimal } from '../../domain/format';
import {
  MeasurementMode,
  OrderRecord,
  OrderState,
  PaymentMethod,
  PieceStatus,
  RollRecord,
  UserRole,
} from '../../domain/types';

export const PIECE_STATUS_OPTIONS: readonly PieceStatus[] = [
  'PendingMeasurement',
  'MeasurementVerified',
  'PendingFabric',
  'ReadyToCut',
  'Cutting',
  'Sewing',
  'Trial',
  'Alteration',
  'QualityCheck',
  'Ready',
  'Delivered',
];

export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'cash',
  'bkash',
  'nagad',
  'rocket',
  'card',
  'bank',
];

export const DESK_ORDER_STATE_FILTERS: readonly (OrderState | 'ALL')[] = [
  'ALL',
  'Requested',
  'UnderReview',
  'Confirmed',
  'InProduction',
  'PartiallyDelivered',
  'Completed',
  'Cancelled',
];

export interface DeskPermissions {
  isStaff: boolean;
  canRecordPayment: boolean;
  canSeeSuppliers: boolean;
  canSeePurchaseRates: boolean;
}

export function getDeskPermissions(role: UserRole): DeskPermissions {
  const isStaff = role !== 'guest' && role !== 'customer';
  const canRecordPayment =
    role === 'owner' ||
    role === 'manager' ||
    role === 'cashier' ||
    role === 'accountant';
  const canSeeSuppliers =
    role === 'owner' ||
    role === 'manager' ||
    role === 'warehouse';
  const canSeePurchaseRates =
    role === 'owner' ||
    role === 'manager' ||
    role === 'accountant' ||
    role === 'warehouse';

  return {
    isStaff,
    canRecordPayment,
    canSeeSuppliers,
    canSeePurchaseRates,
  };
}

export function computeAvailableRollYards(roll: RollRecord): number {
  const total = Number.parseFloat(roll.totalYards) || 0;
  const reserved = Number.parseFloat(roll.reservedYards) || 0;
  const used = Number.parseFloat(roll.usedYards) || 0;
  const waste = Number.parseFloat(roll.wasteYards) || 0;
  return Math.max(0, Math.round((total - reserved - used - waste) * 100) / 100);
}

export function validatePaymentInput(input: {
  orderId: string;
  amountText: string;
  dueMinor: number | null;
}): {
  valid: boolean;
  amountMinor: number;
  error: string | null;
} {
  if (!input.orderId.trim()) {
    return { valid: false, amountMinor: 0, error: 'অর্ডার নির্বাচন করুন।' };
  }
  const parsed = parseLocaleDecimal(input.amountText);
  if (parsed === null || !Number.isFinite(parsed) || parsed <= 0) {
    return { valid: false, amountMinor: 0, error: 'সঠিক ধনাত্মক জমার পরিমাণ লিখুন।' };
  }
  const amountMinor = Math.round(parsed * 100);
  if (input.dueMinor !== null && input.dueMinor <= 0) {
    return { valid: false, amountMinor: 0, error: 'এই অর্ডারে কোনো বকেয়া নেই।' };
  }
  if (input.dueMinor !== null && amountMinor > input.dueMinor) {
    return {
      valid: false,
      amountMinor: 0,
      error: 'বকেয়ার চেয়ে বেশি টাকা জমা দেওয়া যাবে না।',
    };
  }
  return { valid: true, amountMinor, error: null };
}

export function filterDeskOrders(
  orders: OrderRecord[],
  query: string,
  stateFilter: OrderState | 'ALL',
): OrderRecord[] {
  const q = query.trim().toLowerCase();
  return orders.filter((ord) => {
    if (stateFilter !== 'ALL' && ord.state !== stateFilter) return false;
    if (!q) return true;
    const matchesOrder =
      ord.id.toLowerCase().includes(q) ||
      ord.customerNameBn.toLowerCase().includes(q) ||
      ord.customerMobileMasked.toLowerCase().includes(q);
    if (matchesOrder) return true;
    return ord.pieces.some(
      (p) =>
        p.pieceNo.toLowerCase().includes(q) ||
        p.productNameBn.toLowerCase().includes(q) ||
        p.wearerNameBn.toLowerCase().includes(q) ||
        (p.custodyTag?.toLowerCase().includes(q) ?? false),
    );
  });
}

export function getPieceMeasurementModeNoteBn(mode: MeasurementMode): string {
  if (mode === 'shop') return 'দোকানে এসে মাপ';
  if (mode === 'previous') return 'অনলাইনে আগের মাপ';
  return 'অনলাইনে নতুন মাপ';
}
