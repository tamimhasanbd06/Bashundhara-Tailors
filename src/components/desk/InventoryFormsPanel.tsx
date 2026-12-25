'use client';

import { FormEvent, useMemo, useState } from 'react';
import { PackagePlus, RotateCcw, Scissors } from 'lucide-react';
import { formatNumberBn } from '../../domain/format';
import {
  CustodyItem,
  Fabric,
  OrderRecord,
  RollRecord,
  SupplierRecord,
} from '../../domain/types';
import {
  AdjustRollStockInput,
  CreateRollInput,
  RecordCustodyInput,
  ReturnCustodyInput,
} from '../../services/contracts';
import { CustomInput, CustomSelect, sanitizeTextInput } from '../forms';
import {
  DeskPermissions,
  computeAvailableRollYards,
  computeCustodyRemainingYards,
  validateCustodyEntryInput,
  validateCustodyReturnInput,
  validateNewRollInput,
} from './deskHelpers';

export interface InventoryFormsPanelProps {
  orders: OrderRecord[];
  fabrics: Fabric[];
  suppliers: SupplierRecord[];
  rolls: RollRecord[];
  custody: CustodyItem[];
  permissions: DeskPermissions;
  onRecordCustody: (input: RecordCustodyInput) => Promise<void>;
  onReturnCustody: (input: ReturnCustodyInput) => Promise<void>;
  onCreateRoll: (input: CreateRollInput) => Promise<void>;
  onAdjustRoll: (input: AdjustRollStockInput) => Promise<void>;
}

const UOM_OPTIONS = [
  { value: 'yd', labelBn: 'গজ (yd)' },
  { value: 'm', labelBn: 'মিটার (m)' },
] as const;

/**
 * মজুত ও হেফাজত পরিচালনার কাস্টম ফর্ম প্যানেল।
 * - ক্রেতার কাপড় হেফাজত এন্ট্রি/ট্যাগিং (দোকানের মজুতে যুক্ত হয় না)
 * - অবশিষ্ট কাপড় ফেরত ও অপচয় হিসাব
 * - নতুন রোল এন্ট্রি (owner/manager/warehouse)
 * - রোল স্টক সমন্বয় (owner/manager/warehouse/cutting)
 */
export function InventoryFormsPanel({
  orders,
  fabrics,
  suppliers,
  rolls,
  custody,
  permissions,
  onRecordCustody,
  onReturnCustody,
  onCreateRoll,
  onAdjustRoll,
}: InventoryFormsPanelProps) {
  // Custody Entry state
  const [cuOrderId, setCuOrderId] = useState(orders[0]?.id ?? '');
  const [cuPieceId, setCuPieceId] = useState(orders[0]?.pieces[0]?.id ?? '');
  const [cuTag, setCuTag] = useState('');
  const [cuDesc, setCuDesc] = useState('');
  const [cuYards, setCuYards] = useState('');
  const [cuUom, setCuUom] = useState<'yd' | 'm'>('yd');
  const [cuError, setCuError] = useState<string | null>(null);
  const [savingCu, setSavingCu] = useState(false);

  // Custody Return state
  const [retCustodyId, setRetCustodyId] = useState(custody[0]?.id ?? '');
  const [retYards, setRetYards] = useState('');
  const [retWaste, setRetWaste] = useState('');
  const [retError, setRetError] = useState<string | null>(null);
  const [savingRet, setSavingRet] = useState(false);

  // New Roll state
  const [rlCode, setRlCode] = useState('');
  const [rlFabricId, setRlFabricId] = useState(fabrics[0]?.id ?? '');
  const [rlSupplierId, setRlSupplierId] = useState(suppliers[0]?.id ?? '');
  const [rlColor, setRlColor] = useState('');
  const [rlWidth, setRlWidth] = useState('44');
  const [rlYards, setRlYards] = useState('');
  const [rlUom, setRlUom] = useState<'yd' | 'm'>('yd');
  const [rlRate, setRlRate] = useState('');
  const [rlThreshold, setRlThreshold] = useState('5');
  const [rlError, setRlError] = useState<string | null>(null);
  const [savingRl, setSavingRl] = useState(false);

  // Roll Stock Adjustment state
  const [adjRollId, setAdjRollId] = useState(rolls[0]?.id ?? '');
  const [adjTotal, setAdjTotal] = useState('');
  const [adjUsed, setAdjUsed] = useState('');
  const [adjWaste, setAdjWaste] = useState('');
  const [adjReserved, setAdjReserved] = useState('');
  const [adjError, setAdjError] = useState<string | null>(null);
  const [savingAdj, setSavingAdj] = useState(false);

  const orderOptions = useMemo(
    () =>
      orders.map((o) => ({
        value: o.id,
        labelBn: `${o.id} — ${o.customerNameBn}`,
      })),
    [orders],
  );

  const selectedCuOrder = useMemo(
    () => orders.find((o) => o.id === cuOrderId) ?? orders[0],
    [orders, cuOrderId],
  );

  const pieceOptions = useMemo(
    () =>
      (selectedCuOrder?.pieces ?? []).map((p) => ({
        value: p.id,
        labelBn: `${p.pieceNo} — ${p.productNameBn}`,
        descriptionBn: p.fabricSource === 'customer' ? 'নিজস্ব কাপড়' : 'দোকানের কাপড়',
      })),
    [selectedCuOrder],
  );

  const custodyOptions = useMemo(
    () =>
      custody.map((c) => ({
        value: c.id,
        labelBn: `${c.tag} — ${c.customerNameBn}`,
        descriptionBn: `অবশিষ্ট: ${formatNumberBn(computeCustodyRemainingYards(c), 2)} ${
          c.uom === 'm' ? 'মিটার' : 'গজ'
        }`,
      })),
    [custody],
  );

  const selectedCustody = useMemo(
    () => custody.find((c) => c.id === retCustodyId) ?? custody[0],
    [custody, retCustodyId],
  );

  const fabricOptions = useMemo(
    () => fabrics.map((f) => ({ value: f.id, labelBn: `${f.code} — ${f.nameBn}` })),
    [fabrics],
  );

  const supplierOptions = useMemo(
    () => suppliers.map((s) => ({ value: s.id, labelBn: s.nameBn })),
    [suppliers],
  );

  const rollOptions = useMemo(
    () =>
      rolls.map((r) => ({
        value: r.id,
        labelBn: `${r.code} — ${r.fabricNameBn}`,
        descriptionBn: `বিক্রয়যোগ্য: ${formatNumberBn(computeAvailableRollYards(r), 2)} ${
          r.uom === 'm' ? 'মিটার' : 'গজ'
        }`,
      })),
    [rolls],
  );

  const handleCustodySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingCu) return;
    setCuError(null);
    const activeOrderId = cuOrderId || orders[0]?.id || '';
    const activePieceId = cuPieceId || selectedCuOrder?.pieces[0]?.id || '';
    const check = validateCustodyEntryInput({
      orderId: activeOrderId,
      pieceId: activePieceId,
      descriptionBn: sanitizeTextInput(cuDesc, { maxLength: 160 }),
      receivedYards: cuYards,
    });
    if (!check.valid) {
      setCuError(check.error);
      return;
    }
    setSavingCu(true);
    try {
      await onRecordCustody({
        orderId: activeOrderId,
        pieceId: activePieceId,
        tag: sanitizeTextInput(cuTag, { maxLength: 24 }) || undefined,
        descriptionBn: sanitizeTextInput(cuDesc, { maxLength: 160 }),
        receivedYards: String(check.yards),
        uom: cuUom,
      });
      setCuTag('');
      setCuDesc('');
      setCuYards('');
    } catch (err) {
      setCuError(err instanceof Error ? err.message : 'হেফাজত এন্ট্রি সংরক্ষণ করা যায়নি');
    } finally {
      setSavingCu(false);
    }
  };

  const handleReturnSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingRet) return;
    setRetError(null);
    const check = validateCustodyReturnInput({
      item: selectedCustody,
      returnedYards: retYards,
      wasteYards: retWaste,
    });
    if (!check.valid || !selectedCustody) {
      setRetError(check.error);
      return;
    }
    setSavingRet(true);
    try {
      await onReturnCustody({
        custodyId: selectedCustody.id,
        returnedYards: String(check.returned),
        wasteYards: String(check.waste),
      });
      setRetYards('');
      setRetWaste('');
    } catch (err) {
      setRetError(err instanceof Error ? err.message : 'ফেরত তথ্য সংরক্ষণ করা যায়নি');
    } finally {
      setSavingRet(false);
    }
  };

  const handleCreateRollSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingRl) return;
    setRlError(null);
    const activeFabricId = rlFabricId || fabrics[0]?.id || '';
    const activeSupplierId = rlSupplierId || suppliers[0]?.id || '';
    const check = validateNewRollInput({
      fabricId: activeFabricId,
      supplierId: activeSupplierId,
      widthIn: rlWidth,
      totalYards: rlYards,
      purchaseRateBdt: rlRate,
    });
    if (!check.valid) {
      setRlError(check.error);
      return;
    }
    setSavingRl(true);
    try {
      await onCreateRoll({
        code: sanitizeTextInput(rlCode, { maxLength: 24 }) || undefined,
        fabricId: activeFabricId,
        supplierId: activeSupplierId,
        colorBn: sanitizeTextInput(rlColor, { maxLength: 40 }),
        widthIn: rlWidth,
        totalYards: rlYards,
        uom: rlUom,
        purchaseRateMinor: check.purchaseRateMinor,
        lowStockThreshold: rlThreshold || '5',
      });
      setRlCode('');
      setRlColor('');
      setRlYards('');
      setRlRate('');
    } catch (err) {
      setRlError(err instanceof Error ? err.message : 'নতুন রোল যুক্ত করা যায়নি');
    } finally {
      setSavingRl(false);
    }
  };

  const handleAdjustSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingAdj) return;
    setAdjError(null);
    const activeRollId = adjRollId || rolls[0]?.id || '';
    if (!activeRollId) {
      setAdjError('রোল নির্বাচন করুন।');
      return;
    }
    setSavingAdj(true);
    try {
      await onAdjustRoll({
        rollId: activeRollId,
        addedTotalYards: adjTotal || undefined,
        usedDeltaYards: adjUsed || undefined,
        wasteDeltaYards: adjWaste || undefined,
        reservedDeltaYards: adjReserved || undefined,
      });
      setAdjTotal('');
      setAdjUsed('');
      setAdjWaste('');
      setAdjReserved('');
    } catch (err) {
      setAdjError(err instanceof Error ? err.message : 'স্টক সমন্বয় করা যায়নি');
    } finally {
      setSavingAdj(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {permissions.canManageCustody && (
        <form
          onSubmit={(e) => void handleCustodySubmit(e)}
          noValidate
          className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-4"
        >
          <div>
            <h3 className="font-display text-lg font-semibold text-ink">
              গ্রাহকের কাপড় হেফাজত এন্ট্রি ও ট্যাগিং
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              গ্রাহকের নিজস্ব কাপড় কেবল হেফাজত খাতায় থাকবে, দোকানের মজুতে নয়।
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomSelect
              id="cu-order"
              label="অর্ডার"
              required
              value={cuOrderId || orders[0]?.id || ''}
              options={orderOptions}
              onChange={(next) => {
                setCuOrderId(next);
                const ord = orders.find((o) => o.id === next);
                setCuPieceId(ord?.pieces[0]?.id ?? '');
                setCuError(null);
              }}
            />
            <CustomSelect
              id="cu-piece"
              label="পোশাক"
              required
              value={cuPieceId || selectedCuOrder?.pieces[0]?.id || ''}
              options={pieceOptions}
              onChange={(next) => {
                setCuPieceId(next);
                setCuError(null);
              }}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <CustomInput
              id="cu-tag"
              label="ট্যাগ (ঐচ্ছিক)"
              value={cuTag}
              placeholder="যেমন: CUST-105"
              onValueChange={setCuTag}
            />
            <CustomInput
              id="cu-yards"
              label="গৃহীত পরিমাণ"
              required
              inputMode="decimal"
              value={cuYards}
              placeholder="যেমন: ৩.৫"
              onValueChange={(v) => {
                setCuYards(v);
                if (cuError) setCuError(null);
              }}
            />
            <CustomSelect
              id="cu-uom"
              label="একক"
              value={cuUom}
              options={UOM_OPTIONS}
              onChange={(next) => setCuUom(next as 'yd' | 'm')}
            />
          </div>
          <CustomInput
            id="cu-desc"
            label="কাপড়ের বিবরণ"
            required
            value={cuDesc}
            placeholder="যেমন: হালকা নীল কটন পিস"
            onValueChange={(v) => {
              setCuDesc(v);
              if (cuError) setCuError(null);
            }}
          />
          {cuError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {cuError}
            </p>
          )}
          <button
            type="submit"
            disabled={savingCu || orders.length === 0}
            className="w-full bg-forest hover:bg-forest-hover text-white min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer disabled:opacity-60"
          >
            {savingCu ? 'সংরক্ষণ হচ্ছে...' : 'হেফাজত এন্ট্রি যুক্ত করুন'}
          </button>
        </form>
      )}

      {permissions.canReturnCustody && (
        <form
          onSubmit={(e) => void handleReturnSubmit(e)}
          noValidate
          className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-4"
        >
          <div>
            <h3 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-forest" aria-hidden="true" />
              <span>অবশিষ্ট কাপড় ফেরত ও অপচয়</span>
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              অবশিষ্ট পরিমাণের বেশি ফেরত বা অপচয় নথিভুক্ত করা যাবে না।
            </p>
          </div>
          <CustomSelect
            id="ret-custody"
            label="হেফাজত ট্যাগ নির্বাচন করুন"
            required
            value={retCustodyId || custody[0]?.id || ''}
            options={custodyOptions}
            onChange={(next) => {
              setRetCustodyId(next);
              setRetError(null);
            }}
          />
          {selectedCustody && (
            <div className="bg-ivory border border-line rounded-[10px] p-3 text-xs text-ink-muted">
              বর্তমান অবশিষ্ট:{' '}
              <span className="font-semibold text-forest tabular-nums">
                {formatNumberBn(computeCustodyRemainingYards(selectedCustody), 2)}{' '}
                {selectedCustody.uom === 'm' ? 'মিটার' : 'গজ'}
              </span>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomInput
              id="ret-yards"
              label="ফেরত পরিমাণ"
              inputMode="decimal"
              value={retYards}
              placeholder="যেমন: ০.৫"
              onValueChange={(v) => {
                setRetYards(v);
                if (retError) setRetError(null);
              }}
            />
            <CustomInput
              id="ret-waste"
              label="অপচয় পরিমাণ (ঐচ্ছিক)"
              inputMode="decimal"
              value={retWaste}
              placeholder="যেমন: ০.২"
              onValueChange={(v) => {
                setRetWaste(v);
                if (retError) setRetError(null);
              }}
            />
          </div>
          {retError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {retError}
            </p>
          )}
          <button
            type="submit"
            disabled={savingRet || custody.length === 0}
            className="w-full border border-forest text-forest bg-white hover:bg-forest-soft min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer disabled:opacity-60"
          >
            {savingRet ? 'হালনাগাদ হচ্ছে...' : 'ফেরত ও অপচয় সংরক্ষণ করুন'}
          </button>
        </form>
      )}

      {permissions.canCreateRoll && permissions.canSeeSuppliers && (
        <form
          onSubmit={(e) => void handleCreateRollSubmit(e)}
          noValidate
          className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-4"
        >
          <div>
            <h3 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
              <PackagePlus className="w-4 h-4 text-forest" aria-hidden="true" />
              <span>নতুন কাপড়ের রোল এন্ট্রি</span>
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              কেবল মালিক, ম্যানেজার ও গুদাম কর্মীর জন্য অনুমোদিত।
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomSelect
              id="rl-fabric"
              label="কাপড়"
              required
              value={rlFabricId || fabrics[0]?.id || ''}
              options={fabricOptions}
              onChange={setRlFabricId}
            />
            <CustomSelect
              id="rl-supplier"
              label="সরবরাহকারী"
              required
              value={rlSupplierId || suppliers[0]?.id || ''}
              options={supplierOptions}
              onChange={setRlSupplierId}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <CustomInput
              id="rl-code"
              label="রোল কোড (ঐচ্ছিক)"
              value={rlCode}
              placeholder="RL-105"
              onValueChange={setRlCode}
            />
            <CustomInput
              id="rl-color"
              label="রং (ঐচ্ছিক)"
              value={rlColor}
              placeholder="যেমন: অফ-হোয়াইট"
              onValueChange={setRlColor}
            />
            <CustomInput
              id="rl-width"
              label="বহর (ইঞ্চি)"
              required
              inputMode="decimal"
              value={rlWidth}
              onValueChange={setRlWidth}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <CustomInput
              id="rl-yards"
              label="মোট পরিমাণ"
              required
              inputMode="decimal"
              value={rlYards}
              placeholder="৪০"
              onValueChange={(v) => {
                setRlYards(v);
                if (rlError) setRlError(null);
              }}
            />
            <CustomSelect
              id="rl-uom"
              label="একক"
              value={rlUom}
              options={UOM_OPTIONS}
              onChange={(next) => setRlUom(next as 'yd' | 'm')}
            />
            <CustomInput
              id="rl-rate"
              label="ক্রয়দর (টাকা)"
              required
              inputMode="decimal"
              value={rlRate}
              placeholder="৩২০"
              onValueChange={(v) => {
                setRlRate(v);
                if (rlError) setRlError(null);
              }}
            />
            <CustomInput
              id="rl-threshold"
              label="সতর্কতা সীমা"
              inputMode="decimal"
              value={rlThreshold}
              onValueChange={setRlThreshold}
            />
          </div>
          {rlError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {rlError}
            </p>
          )}
          <button
            type="submit"
            disabled={savingRl || fabrics.length === 0 || suppliers.length === 0}
            className="w-full bg-forest hover:bg-forest-hover text-white min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer disabled:opacity-60"
          >
            {savingRl ? 'যুক্ত হচ্ছে...' : 'নতুন রোল যুক্ত করুন'}
          </button>
        </form>
      )}

      {permissions.canAdjustRoll && (
        <form
          onSubmit={(e) => void handleAdjustSubmit(e)}
          noValidate
          className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-4"
        >
          <div>
            <h3 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
              <Scissors className="w-4 h-4 text-forest" aria-hidden="true" />
              <span>রোল স্টক সমন্বয়</span>
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              নতুন যোগ, ব্যবহার, অপচয় বা সংরক্ষণ পরিবর্তন করুন (ঋণাত্মক মান বা অতিরিক্ত কাটাকাটি ব্লক)।
            </p>
          </div>
          <CustomSelect
            id="adj-roll"
            label="রোল নির্বাচন করুন"
            required
            value={adjRollId || rolls[0]?.id || ''}
            options={rollOptions}
            onChange={(next) => {
              setAdjRollId(next);
              setAdjError(null);
            }}
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <CustomInput
              id="adj-total"
              label="মোট +/-"
              inputMode="decimal"
              value={adjTotal}
              placeholder="০"
              onValueChange={setAdjTotal}
            />
            <CustomInput
              id="adj-used"
              label="ব্যবহৃত +"
              inputMode="decimal"
              value={adjUsed}
              placeholder="০"
              onValueChange={setAdjUsed}
            />
            <CustomInput
              id="adj-waste"
              label="অপচয় +"
              inputMode="decimal"
              value={adjWaste}
              placeholder="০"
              onValueChange={setAdjWaste}
            />
            <CustomInput
              id="adj-reserved"
              label="সংরক্ষিত +"
              inputMode="decimal"
              value={adjReserved}
              placeholder="০"
              onValueChange={setAdjReserved}
            />
          </div>
          {adjError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {adjError}
            </p>
          )}
          <button
            type="submit"
            disabled={savingAdj || rolls.length === 0}
            className="w-full border border-forest text-forest bg-white hover:bg-forest-soft min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer disabled:opacity-60"
          >
            {savingAdj ? 'সমন্বয় হচ্ছে...' : 'স্টক সমন্বয় সংরক্ষণ করুন'}
          </button>
        </form>
      )}
    </div>
  );
}
