/**
 * বসুন্ধরা টেইলার্স — ০৭-ডেস্ক বিশুদ্ধ সহায়ক ফাংশনসমূহ
 * একক উৎস: নমুনা-তথ্য.json ও মাপের-ছক.json (tailorService এর মাধ্যমে)।
 * বাসায় গিয়ে মাপ নেওয়া (L05) স্থায়ীভাবে বাদ; কেবল অনলাইনে নিজে বা দোকানে এসে।
 */

import { parseLocaleDecimal } from '../../domain/format';
import {
  CustodyItem,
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
  canVerifyMeasurement: boolean;
  canManageCustody: boolean;
  canReturnCustody: boolean;
  canCreateRoll: boolean;
  canAdjustRoll: boolean;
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
  const canVerifyMeasurement =
    role === 'owner' ||
    role === 'manager' ||
    role === 'master';
  const canManageCustody =
    role === 'owner' ||
    role === 'manager' ||
    role === 'warehouse' ||
    role === 'sales' ||
    role === 'master';
  const canReturnCustody =
    role === 'owner' ||
    role === 'manager' ||
    role === 'warehouse' ||
    role === 'delivery';
  const canCreateRoll =
    role === 'owner' ||
    role === 'manager' ||
    role === 'warehouse';
  const canAdjustRoll =
    role === 'owner' ||
    role === 'manager' ||
    role === 'warehouse' ||
    role === 'cutting';

  return {
    isStaff,
    canRecordPayment,
    canSeeSuppliers,
    canSeePurchaseRates,
    canVerifyMeasurement,
    canManageCustody,
    canReturnCustody,
    canCreateRoll,
    canAdjustRoll,
  };
}

export function computeAvailableRollYards(roll: RollRecord): number {
  const total = Number.parseFloat(roll.totalYards) || 0;
  const reserved = Number.parseFloat(roll.reservedYards) || 0;
  const used = Number.parseFloat(roll.usedYards) || 0;
  const waste = Number.parseFloat(roll.wasteYards) || 0;
  return Math.max(0, Math.round((total - reserved - used - waste) * 100) / 100);
}

export function computeCustodyRemainingYards(item: CustodyItem): number {
  const received = Number.parseFloat(item.receivedYards) || 0;
  const used = Number.parseFloat(item.usedYards) || 0;
  const waste = Number.parseFloat(item.wasteYards) || 0;
  const returned = Number.parseFloat(item.returnedYards) || 0;
  return Math.max(0, Math.round((received - used - waste - returned) * 100) / 100);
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

export function validateCustodyEntryInput(input: {
  orderId: string;
  pieceId: string;
  descriptionBn: string;
  receivedYards: string;
}): { valid: boolean; yards: number; error: string | null } {
  if (!input.orderId.trim() || !input.pieceId.trim()) {
    return { valid: false, yards: 0, error: 'অর্ডার ও পোশাক নির্বাচন করুন।' };
  }
  const desc = input.descriptionBn.trim();
  if (desc.length < 2) {
    return { valid: false, yards: 0, error: 'কাপড়ের বিবরণ কমপক্ষে ২ অক্ষরের হতে হবে।' };
  }
  const parsed = parseLocaleDecimal(input.receivedYards);
  if (parsed === null || !Number.isFinite(parsed) || parsed <= 0 || parsed > 200) {
    return { valid: false, yards: 0, error: 'সঠিক ধনাত্মক কাপড়ের পরিমাণ (গজ/মিটার) লিখুন।' };
  }
  return { valid: true, yards: Math.round(parsed * 100) / 100, error: null };
}

export function validateCustodyReturnInput(input: {
  item: CustodyItem | undefined;
  returnedYards: string;
  wasteYards: string;
}): { valid: boolean; returned: number; waste: number; error: string | null } {
  if (!input.item) {
    return { valid: false, returned: 0, waste: 0, error: 'হেফাজত এন্ট্রি নির্বাচন করুন।' };
  }
  const retVal = input.returnedYards.trim() ? parseLocaleDecimal(input.returnedYards) : 0;
  const wasteVal = input.wasteYards.trim() ? parseLocaleDecimal(input.wasteYards) : 0;
  if (retVal === null || !Number.isFinite(retVal) || retVal < 0) {
    return { valid: false, returned: 0, waste: 0, error: 'ফেরতের পরিমাণ সঠিক নয়।' };
  }
  if (wasteVal === null || !Number.isFinite(wasteVal) || wasteVal < 0) {
    return { valid: false, returned: 0, waste: 0, error: 'অপচয়ের পরিমাণ সঠিক নয়।' };
  }
  if (retVal === 0 && wasteVal === 0) {
    return { valid: false, returned: 0, waste: 0, error: 'ফেরত অথবা অপচয়ের মান দিন।' };
  }
  const remaining = computeCustodyRemainingYards(input.item);
  if (retVal + wasteVal > remaining + 0.0001) {
    return {
      valid: false,
      returned: 0,
      waste: 0,
      error: 'ফেরত ও অপচয়ের যোগফল অবশিষ্ট কাপড়ের চেয়ে বেশি হতে পারবে না।',
    };
  }
  return { valid: true, returned: retVal, waste: wasteVal, error: null };
}

export function validateNewRollInput(input: {
  fabricId: string;
  supplierId: string;
  widthIn: string;
  totalYards: string;
  purchaseRateBdt: string;
}): { valid: boolean; purchaseRateMinor: number; error: string | null } {
  if (!input.fabricId.trim()) {
    return { valid: false, purchaseRateMinor: 0, error: 'কাপড় নির্বাচন করুন।' };
  }
  if (!input.supplierId.trim()) {
    return { valid: false, purchaseRateMinor: 0, error: 'সরবরাহকারী নির্বাচন করুন।' };
  }
  const widthVal = parseLocaleDecimal(input.widthIn);
  if (widthVal === null || !Number.isFinite(widthVal) || widthVal <= 0 || widthVal > 120) {
    return { valid: false, purchaseRateMinor: 0, error: 'সঠিক বহর (ইঞ্চি) লিখুন।' };
  }
  const totalVal = parseLocaleDecimal(input.totalYards);
  if (totalVal === null || !Number.isFinite(totalVal) || totalVal <= 0 || totalVal > 5000) {
    return { valid: false, purchaseRateMinor: 0, error: 'সঠিক মোট পরিমাণ লিখুন।' };
  }
  const rateVal = parseLocaleDecimal(input.purchaseRateBdt);
  if (rateVal === null || !Number.isFinite(rateVal) || rateVal < 0) {
    return { valid: false, purchaseRateMinor: 0, error: 'ক্রয়দর ঋণাত্মক হতে পারবে না।' };
  }
  return { valid: true, purchaseRateMinor: Math.round(rateVal * 100), error: null };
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
