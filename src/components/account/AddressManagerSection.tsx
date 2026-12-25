import { FormEvent, useMemo, useState } from 'react';
import { Check, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { Address } from '../../domain/types';
import { SaveAddressInput } from '../../services/contracts';
import { ConfirmDialog } from '../DesignPrimitives';
import {
  CustomInput,
  CustomSelect,
  CustomTextarea,
  maskBangladeshMobile,
  validateBangladeshMobile,
} from '../forms';
import {
  AddressFormErrors,
  BD_DISTRICT_OPTIONS,
  validateAddressForm,
} from './accountHelpers';

export interface AddressManagerSectionProps {
  addresses: Address[];
  onSave: (input: SaveAddressInput) => Promise<void>;
  onDelete: (addressId: string) => Promise<void>;
}

const EMPTY_FORM: SaveAddressInput = {
  recipient: '',
  phone: '',
  district: 'ঢাকা',
  area: '',
  details: '',
  isPrimary: false,
};

/**
 * গ্রাহকের ডেলিভারি ঠিকানা ব্যবস্থাপনা — যোগ, সম্পাদনা, মুছে ফেলা ও প্রধান ঠিকানা নির্ধারণ।
 * কাস্টম ফর্ম কিট ও কঠোর ভ্যালিডেশন ব্যবহৃত; প্রতিটি গ্রাহকের ঠিকানা সম্পূর্ণ বিচ্ছিন্ন।
 */
export function AddressManagerSection({
  addresses,
  onSave,
  onDelete,
}: AddressManagerSectionProps) {
  const [form, setForm] = useState<SaveAddressInput>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<AddressFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Address | null>(null);

  const mobilePreview = useMemo(() => {
    if (!form.phone.trim()) return null;
    const res = validateBangladeshMobile(form.phone);
    return res.valid ? maskBangladeshMobile(res.normalized) : null;
  }, [form.phone]);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setSubmitError(null);
  };

  const handleEdit = (addr: Address) => {
    setEditingId(addr.id);
    setForm({
      id: addr.id,
      recipient: addr.recipient,
      phone: addr.phone,
      district: addr.district,
      area: addr.area,
      details: addr.details,
      isPrimary: addr.isPrimary,
    });
    setErrors({});
    setSubmitError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSubmitError(null);
    const check = validateAddressForm({
      recipient: form.recipient,
      phone: form.phone,
      district: form.district,
      area: form.area,
      details: form.details,
      isPrimary: form.isPrimary,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await onSave({
        id: editingId ?? undefined,
        ...check.sanitized,
      });
      resetForm();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'ঠিকানা সংরক্ষণ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const handleSetPrimary = async (addr: Address) => {
    if (saving || addr.isPrimary) return;
    setSaving(true);
    setSubmitError(null);
    try {
      await onSave({
        id: addr.id,
        recipient: addr.recipient,
        phone: addr.phone,
        district: addr.district,
        area: addr.area,
        details: addr.details,
        isPrimary: true,
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'প্রধান ঠিকানা পরিবর্তন করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || saving) return;
    const targetId = deleteTarget.id;
    setSaving(true);
    try {
      await onDelete(targetId);
      if (editingId === targetId) resetForm();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'ঠিকানা মুছে ফেলা যায়নি।');
    } finally {
      setDeleteTarget(null);
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      <div className="lg:col-span-2 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-ink">সংরক্ষিত ডেলিভারি ঠিকানা</h2>
          <span className="text-xs text-ink-muted">কেবল আপনার অ্যাকাউন্টেই দৃশ্যমান</span>
        </div>

        {addresses.length === 0 ? (
          <div className="border border-line rounded-[14px] bg-ivory-surface p-8 text-center text-sm text-ink-muted">
            এখনো কোনো ডেলিভারি ঠিকানা সংরক্ষিত নেই। পাশের ফর্ম থেকে নতুন ঠিকানা যোগ করুন।
          </div>
        ) : (
          <div className="space-y-3">
            {addresses.map((addr) => (
              <article
                key={addr.id}
                className={`border rounded-[14px] bg-ivory-surface p-5 space-y-3 ${
                  addr.isPrimary ? 'border-forest' : 'border-line'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <MapPin className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                      <span className="font-semibold text-ink">{addr.recipient}</span>
                      {addr.isPrimary && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-forest bg-forest-soft px-2 py-0.5 rounded-[6px]">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>প্রধান ঠিকানা</span>
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-ink-muted tabular-nums">
                      মোবাইল: {maskBangladeshMobile(addr.phone) || addr.phone}
                    </div>
                    <div className="text-sm text-ink">
                      {addr.details}
                    </div>
                    <div className="text-xs text-ink-muted">
                      এলাকা: {addr.area} · জেলা: {addr.district}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    {!addr.isPrimary && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleSetPrimary(addr)}
                        className="border border-forest text-forest bg-white hover:bg-forest-soft px-3 min-h-[40px] rounded-[10px] text-xs font-medium cursor-pointer disabled:opacity-60"
                      >
                        প্রধান করুন
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleEdit(addr)}
                      aria-label={`${addr.recipient}-এর ঠিকানা সম্পাদনা`}
                      className="inline-flex items-center gap-1 border border-line-strong text-ink bg-white hover:bg-forest-soft px-3 min-h-[40px] rounded-[10px] text-xs font-medium cursor-pointer disabled:opacity-60"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>সম্পাদনা</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setDeleteTarget(addr)}
                      aria-label={`${addr.recipient}-এর ঠিকানা মুছুন`}
                      className="inline-flex items-center gap-1 border border-danger/40 text-danger bg-white hover:bg-danger-soft px-3 min-h-[40px] rounded-[10px] text-xs font-medium cursor-pointer disabled:opacity-60"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>মুছুন</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        noValidate
        className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
            <Plus className="w-4 h-4 text-forest" aria-hidden="true" />
            <span>{editingId ? 'ঠিকানা সম্পাদনা করুন' : 'নতুন ঠিকানা যোগ করুন'}</span>
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-ink-muted hover:text-ink underline cursor-pointer"
            >
              বাতিল
            </button>
          )}
        </div>

        <CustomInput
          id="addr-recipient"
          label="প্রাপকের নাম"
          required
          clearable
          value={form.recipient}
          error={errors.recipient}
          placeholder="যেমন: রাহুল আহমেদ"
          onValueChange={(next) => {
            setForm((prev) => ({ ...prev, recipient: next }));
            if (errors.recipient) setErrors((prev) => ({ ...prev, recipient: undefined }));
          }}
        />

        <CustomInput
          id="addr-phone"
          label="মোবাইল নম্বর"
          type="tel"
          required
          clearable
          value={form.phone}
          maskedPreview={mobilePreview}
          error={errors.phone}
          placeholder="যেমন: ০১৭XXXXXXXX"
          onValueChange={(next) => {
            setForm((prev) => ({ ...prev, phone: next }));
            if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
          }}
        />

        <CustomSelect
          id="addr-district"
          label="জেলা"
          required
          value={form.district}
          options={BD_DISTRICT_OPTIONS}
          error={errors.district}
          onChange={(next) => {
            setForm((prev) => ({ ...prev, district: next }));
            if (errors.district) setErrors((prev) => ({ ...prev, district: undefined }));
          }}
        />

        <CustomInput
          id="addr-area"
          label="এলাকা / থানা"
          required
          clearable
          value={form.area}
          error={errors.area}
          placeholder="যেমন: ডেমরা / সিদ্ধিরগঞ্জ"
          onValueChange={(next) => {
            setForm((prev) => ({ ...prev, area: next }));
            if (errors.area) setErrors((prev) => ({ ...prev, area: undefined }));
          }}
        />

        <CustomTextarea
          id="addr-details"
          label="বিস্তারিত ঠিকানা"
          required
          rows={3}
          maxChars={260}
          value={form.details}
          error={errors.details}
          placeholder="বাড়ি/ফ্ল্যাট নম্বর, সড়ক ও পরিচিত নিশানা লিখুন"
          onValueChange={(next) => {
            setForm((prev) => ({ ...prev, details: next }));
            if (errors.details) setErrors((prev) => ({ ...prev, details: undefined }));
          }}
        />

        <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer min-h-[40px]">
          <input
            type="checkbox"
            checked={Boolean(form.isPrimary)}
            onChange={(e) => setForm((prev) => ({ ...prev, isPrimary: e.target.checked }))}
            className="w-4 h-4 accent-forest cursor-pointer"
          />
          <span>এটিকে প্রধান ডেলিভারি ঠিকানা হিসেবে রাখুন</span>
        </label>

        {submitError && (
          <p role="alert" className="text-xs font-medium text-danger">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-forest hover:bg-forest-hover text-white min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer disabled:opacity-60"
        >
          {saving
            ? 'সংরক্ষণ হচ্ছে...'
            : editingId
            ? 'পরিবর্তন সংরক্ষণ করুন'
            : 'ঠিকানা সংরক্ষণ করুন'}
        </button>
      </form>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="ঠিকানা মুছে ফেলবেন?"
        description={
          deleteTarget
            ? `"${deleteTarget.recipient} — ${deleteTarget.area}, ${deleteTarget.district}" ঠিকানাটি আপনার তালিকা থেকে মুছে ফেলা হবে।`
            : ''
        }
        confirmLabel="হ্যাঁ, মুছুন"
        cancelLabel="না, থাক"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
