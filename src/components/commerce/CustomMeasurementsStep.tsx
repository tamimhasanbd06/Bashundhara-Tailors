'use client';

import { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  Edit3,
  Ruler,
  Store,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type {
  CtMeasurementProfile,
  CtMeasurementTemplate,
  CtSettings,
  MeasurementMethod,
  MeasurementUnit,
} from '../../domain/commerce';
import {
  displayInchesNumeric,
  formatInchesForUnit,
  parseMeasurementToCanonicalInches,
} from '../../services/measurementUnits';
import { t, type AppLocale } from '../../services/i18n';

interface CustomMeasurementsStepProps {
  locale: AppLocale;
  template: CtMeasurementTemplate;
  settings?: CtSettings;
  method: MeasurementMethod;
  onMethodChange: (m: MeasurementMethod) => void;
  unit: MeasurementUnit;
  onUnitChange: (u: MeasurementUnit) => void;
  measurementsIn: Record<string, number>;
  onMeasurementsChange: (next: Record<string, number>) => void;
  measurementProfileId?: string;
  onSelectProfileId: (id?: string) => void;
  savedProfiles: CtMeasurementProfile[];
  onRefreshProfiles: () => Promise<void>;
  isGuest: boolean;
  onSignIn: () => void;
  onOpenGuide: () => void;
  qty: number;
  onQtyChange: (q: number) => void;
  confirmed: boolean;
  onConfirmedChange: (c: boolean) => void;
  validationErrors: string[];
  showToast: (msg: string) => void;
}

export function CustomMeasurementsStep({
  locale,
  template,
  settings,
  method,
  onMethodChange,
  unit,
  onUnitChange,
  measurementsIn,
  onMeasurementsChange,
  measurementProfileId,
  onSelectProfileId,
  savedProfiles,
  onRefreshProfiles,
  isGuest,
  onSignIn,
  onOpenGuide,
  qty,
  onQtyChange,
  confirmed,
  onConfirmedChange,
  validationErrors,
  showToast,
}: CustomMeasurementsStepProps) {
  const [focusedFieldKey, setFocusedFieldKey] = useState<string | null>(null);
  const [profileLabel, setProfileLabel] = useState('');
  const [profileNotes, setProfileNotes] = useState('');
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const showroomEnabled = settings?.showroom_measurement_enabled ?? true;
  const focusedField = template.fields.find((f) => f.key === focusedFieldKey);

  const handleSaveOrUpdateProfile = async () => {
    if (isGuest) {
      onSignIn();
      return;
    }
    const clean = profileLabel.trim();
    if (!clean || validationErrors.length > 0) return;
    setSavingProfile(true);
    try {
      const existing = editingProfileId
        ? savedProfiles.find((p) => p.id === editingProfileId)
        : undefined;
      const res = await fetch('/api/commerce/measurements', {
        method: existing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
        },
        body: JSON.stringify(
          existing
            ? {
                id: existing.id,
                label: clean,
                unit,
                values_in: measurementsIn,
                notes: profileNotes.trim(),
                _version: existing._version,
              }
            : {
                label: clean,
                garment_type_id: template.garment_type_id,
                unit,
                values_in: measurementsIn,
                notes: profileNotes.trim(),
              },
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'save failed');
      onSelectProfileId(data.profile.id);
      setProfileLabel('');
      setProfileNotes('');
      setEditingProfileId(null);
      await onRefreshProfiles();
      showToast(
        existing
          ? t(locale, 'মাপের প্রোফাইল আপডেট হয়েছে।', 'Measurement profile updated.')
          : t(locale, 'মাপের প্রোফাইল সংরক্ষিত হয়েছে।', 'Measurement profile saved.'),
      );
    } catch {
      showToast(t(locale, 'মাপ সংরক্ষণ করা যায়নি।', 'Failed to save measurement profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeleteProfile = async (profileId: string) => {
    setSavingProfile(true);
    try {
      const res = await fetch(`/api/commerce/measurements?id=${encodeURIComponent(profileId)}`, {
        method: 'DELETE',
        headers: { 'X-Requested-With': 'bt-web' },
      });
      if (!res.ok) throw new Error('delete failed');
      if (measurementProfileId === profileId) {
        onSelectProfileId(undefined);
      }
      if (editingProfileId === profileId) {
        setEditingProfileId(null);
        setProfileLabel('');
        setProfileNotes('');
      }
      await onRefreshProfiles();
      showToast(t(locale, 'মাপের প্রোফাইল মুছে ফেলা হয়েছে।', 'Measurement profile deleted.'));
    } catch {
      showToast(t(locale, 'প্রোফাইল মোছা যায়নি।', 'Failed to delete profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const availableMethods: Array<{
    id: MeasurementMethod;
    titleBn: string;
    titleEn: string;
    descBn: string;
    descEn: string;
    icon: typeof Ruler;
  }> = [
    {
      id: 'new',
      titleBn: 'নতুন মাপ দিন',
      titleEn: 'Enter New Measurements',
      descBn: 'ইঞ্চি বা সেমিতে সরাসরি শরীরের মাপ লিখুন।',
      descEn: 'Type exact measurements in inches or cm.',
      icon: Ruler,
    },
    {
      id: 'profile',
      titleBn: 'সংরক্ষিত প্রোফাইল',
      titleEn: 'Saved Profile',
      descBn: 'আপনার ব্যক্তিগত সংরক্ষিত মাপ ব্যবহার বা সম্পাদনা করুন।',
      descEn: 'Reuse or edit a private saved fit profile.',
      icon: UserCheck,
    },
    ...(showroomEnabled
      ? [
          {
            id: 'showroom' as MeasurementMethod,
            titleBn: 'শোরুমে মাপ দিন',
            titleEn: 'Showroom Measurement',
            descBn: 'মাদানী নগর ওয়ার্কশপে সরাসরি মাপ দিন (মাপ অপেক্ষমাণ থাকবে)।',
            descEn: 'Measure in-store; order waits for staff approval.',
            icon: Store,
          },
        ]
      : []),
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            {t(locale, 'ধাপ ৫ • মাপ দেওয়ার পদ্ধতি ও তথ্য', 'Step 5 • Measurement Method & Fit')}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {locale === 'en' ? template.title_en : template.title_bn}
          </p>
        </div>

        {method !== 'showroom' && (
          <div
            className="inline-flex rounded-[10px] border border-line bg-ivory-surface p-1"
            role="group"
            aria-label={t(locale, 'মাপের একক', 'Measurement unit')}
          >
            {(['in', 'cm'] as MeasurementUnit[]).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onUnitChange(u)}
                className={`min-h-[38px] px-4 rounded-[8px] text-xs font-semibold cursor-pointer transition-colors ${
                  unit === u ? 'bg-forest text-ivory' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {u === 'in'
                  ? t(locale, 'ইঞ্চি (in)', 'Inches (in)')
                  : t(locale, 'সেমি (cm)', 'Centimeters (cm)')}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3-Mode Measurement Selector */}
      <div
        className={`grid grid-cols-1 gap-3 ${
          availableMethods.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
        }`}
      >
        {availableMethods.map((m) => {
          const Icon = m.icon;
          const active = method === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                onMethodChange(m.id);
                if (m.id === 'showroom') {
                  onConfirmedChange(true);
                } else {
                  onConfirmedChange(false);
                }
              }}
              className={`text-left rounded-[14px] border p-4 transition-all cursor-pointer flex flex-col gap-1.5 ${
                active
                  ? 'border-forest bg-forest-soft/60 ring-2 ring-forest/30 shadow-[var(--shadow-card)]'
                  : 'border-line bg-ivory-surface hover:border-gold-border'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Icon className={`w-4 h-4 ${active ? 'text-forest' : 'text-gold-dark'}`} aria-hidden="true" />
                {active && (
                  <span className="w-5 h-5 rounded-full bg-forest text-ivory inline-flex items-center justify-center">
                    <Check className="w-3 h-3" aria-hidden="true" />
                  </span>
                )}
              </div>
              <span className="text-sm font-semibold text-ink">
                {locale === 'en' ? m.titleEn : m.titleBn}
              </span>
              <span className="text-xs text-ink-muted leading-snug">
                {locale === 'en' ? m.descEn : m.descBn}
              </span>
            </button>
          );
        })}
      </div>

      {/* Showroom Mode Details */}
      {method === 'showroom' ? (
        <div className="rounded-[14px] border border-gold-border bg-ivory-surface p-5 sm:p-6 space-y-3">
          <div className="flex items-start gap-3">
            <Store className="w-5 h-5 text-forest shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-2">
              <h3 className="font-serif text-xl font-semibold text-ink">
                {t(locale, 'ওয়ার্কশপে সরাসরি মাপ নেওয়া হবে', 'In-Store Workshop Measurement')}
              </h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                {locale === 'en'
                  ? settings?.showroom_note_en ||
                    'Visit our workshop in Madani Nagar, Siddhirganj, Narayanganj so our master cutter can record your exact measurements.'
                  : settings?.showroom_note_bn ||
                    'মাদানী নগর, সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ ওয়ার্কশপে সরাসরি এসে অভিজ্ঞ মাস্টার কাটারের মাধ্যমে মাপ দিন।'}
              </p>
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-[10px] p-3 leading-relaxed">
                {t(
                  locale,
                  'গুরুত্বপূর্ণ: মাপ অনুমোদনের আগ পর্যন্ত অর্ডারটি “মাপ অপেক্ষমাণ” অবস্থায় থাকবে এবং দেখানো মূল্যটি আনুমানিক। আমাদের কর্মী মাপ রেকর্ড ও অনুমোদন করার পরই কাটিং শুরু ও চূড়ান্ত মূল্য নিশ্চিত হবে।',
                  'Important: Your order will stay in Measurement Pending status with an estimated price. Cutting and final price confirmation are locked until authorized staff record and approve your measurements.',
                )}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Saved Profiles Panel (Highlighted in profile mode, also accessible in new mode for saving) */}
          <div className="rounded-[14px] border border-gold-border/60 bg-ivory-surface p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink inline-flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-forest" aria-hidden="true" />
                {t(locale, 'ব্যক্তিগত মাপের প্রোফাইলসমূহ', 'Private Saved Measurement Profiles')}
              </p>
              {isGuest && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="text-xs font-semibold text-forest hover:underline cursor-pointer"
                >
                  {t(locale, 'লগইন করে সংরক্ষণ করুন', 'Sign in to access saved profiles')}
                </button>
              )}
            </div>

            {isGuest && method === 'profile' ? (
              <p className="text-xs text-ink-muted py-2">
                {t(
                  locale,
                  'সংরক্ষিত প্রোফাইল দেখতে বা তৈরি করতে গ্রাহক অ্যাকাউন্টে লগইন করুন। প্রতিটি প্রোফাইল কেবল মালিক ও অনুমোদিত কর্মীদের জন্য সংরক্ষিত।',
                  'Sign in to view or reuse your private measurement profiles. Profiles are restricted strictly to their owner and authorized tailoring staff.',
                )}
              </p>
            ) : savedProfiles.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {savedProfiles.map((prof) => {
                  const active = measurementProfileId === prof.id;
                  return (
                    <div
                      key={prof.id}
                      className={`rounded-[12px] border p-3 flex items-center justify-between gap-2 ${
                        active
                          ? 'border-forest bg-forest-soft/50'
                          : 'border-line bg-ivory'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onMeasurementsChange({ ...prof.values_in });
                          onSelectProfileId(prof.id);
                          onConfirmedChange(false);
                          showToast(t(locale, `${prof.label} লোড হয়েছে।`, `Loaded ${prof.label}.`));
                        }}
                        className="text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <p className="text-xs font-semibold text-ink truncate">{prof.label}</p>
                        <p className="text-[11px] text-ink-muted tabular-nums">
                          {Object.keys(prof.values_in).length} {t(locale, 'টি মাপ', 'fields')} ·{' '}
                          {prof.unit.toUpperCase()}
                          {prof.notes ? ` · ${prof.notes}` : ''}
                        </p>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={t(locale, 'সম্পাদনা', 'Edit profile')}
                          onClick={() => {
                            setEditingProfileId(prof.id);
                            setProfileLabel(prof.label);
                            setProfileNotes(prof.notes || '');
                            onMeasurementsChange({ ...prof.values_in });
                            onSelectProfileId(prof.id);
                          }}
                          className="w-8 h-8 rounded-[8px] border border-line bg-ivory-surface text-ink hover:border-forest inline-flex items-center justify-center cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={savingProfile}
                          aria-label={t(locale, 'মুছে ফেলুন', 'Delete profile')}
                          onClick={() => void handleDeleteProfile(prof.id)}
                          className="w-8 h-8 rounded-[8px] border border-line bg-ivory-surface text-red-700 hover:border-red-400 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : !isGuest ? (
              <p className="text-xs text-ink-muted">
                {t(
                  locale,
                  'এই পোশাকের জন্য এখনো কোনো প্রোফাইল সংরক্ষিত নেই। নিচের মাপ দিয়ে নতুন প্রোফাইল সংরক্ষণ করুন।',
                  'No saved profile for this garment yet. Enter measurements below and save your first fit profile.',
                )}
              </p>
            ) : null}

            {!isGuest && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                <input
                  type="text"
                  value={profileLabel}
                  onChange={(e) => setProfileLabel(e.target.value)}
                  placeholder={t(locale, 'প্রোফাইলের নাম (যেমন: আমার ঈদের মাপ)', 'Profile name (e.g., My Eid Fit)')}
                  className="sm:col-span-5 min-h-[44px] px-3.5 rounded-[10px] border border-line bg-ivory text-xs sm:text-sm text-ink"
                />
                <input
                  type="text"
                  value={profileNotes}
                  onChange={(e) => setProfileNotes(e.target.value)}
                  placeholder={t(locale, 'ঐচ্ছিক নোট (যেমন: হালকা ঢিলে)', 'Optional note (e.g., relaxed)')}
                  className="sm:col-span-4 min-h-[44px] px-3.5 rounded-[10px] border border-line bg-ivory text-xs sm:text-sm text-ink"
                />
                <button
                  type="button"
                  disabled={!profileLabel.trim() || savingProfile || validationErrors.length > 0}
                  onClick={() => void handleSaveOrUpdateProfile()}
                  className="sm:col-span-3 min-h-[44px] px-4 rounded-[10px] bg-forest text-ivory text-xs font-semibold disabled:opacity-45 cursor-pointer"
                >
                  {savingProfile
                    ? t(locale, 'সংরক্ষণ…', 'Saving…')
                    : editingProfileId
                      ? t(locale, 'প্রোফাইল আপডেট', 'Update Profile')
                      : t(locale, 'প্রোফাইল সংরক্ষণ', 'Save Profile')}
                </button>
              </div>
            )}
          </div>

          {/* Illustrated Measurement Guide */}
          <div className="rounded-[14px] border border-gold-border/55 bg-ivory-surface p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5 bg-ivory rounded-[12px] border border-line/80 p-3 flex items-center justify-center">
              <img
                src="/assets/tailoring/craft-measurement-guide.svg"
                alt={t(locale, 'পোশাকের মাপ নেওয়ার নির্দেশিকা চিত্র', 'Garment measurement guide illustration')}
                className="w-full max-w-[260px] h-auto"
              />
            </div>
            <div className="md:col-span-7 space-y-2.5">
              <p className="text-xs font-semibold text-forest uppercase tracking-wider">
                {focusedField
                  ? `${t(locale, 'সক্রিয় মাপ:', 'Active Field:')} ${locale === 'en' ? focusedField.label_en : focusedField.label_bn}`
                  : t(locale, 'মাপ নেওয়ার সহজ নির্দেশিকা', 'Quick Measuring Guide')}
              </p>
              <h3 className="font-serif text-lg font-semibold text-ink">
                {focusedField
                  ? locale === 'en'
                    ? focusedField.guide_en
                    : focusedField.guide_bn
                  : t(locale, 'নিখুঁত ফিটিংয়ের জন্য ফিতা সোজা রেখে মাপ নিন', 'Keep the measuring tape level and relaxed')}
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                {t(
                  locale,
                  'ইঞ্চি ও সেমি পরিবর্তন করলে অভ্যন্তরীণ মান নিখুঁত থাকে (কোনো রাউন্ডিং ক্ষতি হয় না)। ব্যক্তিগত মাপ পাবলিক লোকালস্টোরেজে রাখা হয় না।',
                  'Switching between inches and cm preserves exact precision internally. Entered measurements stay strictly out of public localStorage and logs.',
                )}
              </p>
              <button
                type="button"
                onClick={onOpenGuide}
                className="text-xs font-semibold text-forest hover:underline inline-flex items-center gap-1 cursor-pointer pt-1"
              >
                {t(locale, 'বিস্তারিত মাপ গাইড খুলুন', 'Open Full Measurement Guide')}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Template Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {template.fields.map((field) => {
              const valIn = measurementsIn[field.key] ?? field.default_in;
              const displayVal = formatInchesForUnit(valIn, unit);
              const minDisp = displayInchesNumeric(field.min_in, unit);
              const maxDisp = displayInchesNumeric(field.max_in, unit);
              const invalid = !Number.isFinite(valIn) || valIn < field.min_in || valIn > field.max_in;

              return (
                <div
                  key={field.key}
                  className={`rounded-[14px] border p-4 bg-ivory-surface transition-colors ${
                    invalid
                      ? 'border-red-400'
                      : focusedFieldKey === field.key
                        ? 'border-forest ring-1 ring-forest/25'
                        : 'border-line'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor={`meas-${field.key}`}
                      className="text-sm font-semibold text-ink inline-flex items-center gap-1.5"
                    >
                      <Ruler className="w-3.5 h-3.5 text-gold-dark" aria-hidden="true" />
                      {locale === 'en' ? field.label_en : field.label_bn}
                    </label>
                    <span className="text-[11px] text-ink-muted tabular-nums">
                      {minDisp}–{maxDisp} {unit}
                    </span>
                  </div>
                  <input
                    id={`meas-${field.key}`}
                    type="number"
                    step={unit === 'cm' ? '0.5' : '0.25'}
                    value={displayVal}
                    onFocus={() => setFocusedFieldKey(field.key)}
                    onChange={(e) => {
                      const nextIn = parseMeasurementToCanonicalInches(e.target.value, unit);
                      onMeasurementsChange({ ...measurementsIn, [field.key]: nextIn });
                      onSelectProfileId(undefined);
                      onConfirmedChange(false);
                    }}
                    className="w-full min-h-[44px] px-3.5 rounded-[10px] border border-line bg-ivory text-sm font-semibold text-ink tabular-nums focus:outline-none focus:border-forest"
                  />
                  <p className="mt-2 text-xs text-ink-muted leading-snug">
                    {locale === 'en' ? field.guide_en : field.guide_bn}
                  </p>
                </div>
              );
            })}
          </div>

          {validationErrors.length > 0 && (
            <div className="rounded-[12px] border border-red-200 bg-red-50 p-4 text-xs text-red-900 space-y-1">
              {validationErrors.map((e, i) => (
                <p key={i}>• {e}</p>
              ))}
            </div>
          )}

          {/* Explicit Measurement Confirmation */}
          <label className="flex items-start gap-3 rounded-[12px] border border-gold-border/60 bg-ivory-surface p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => onConfirmedChange(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#0F3D2E] cursor-pointer"
            />
            <span className="text-xs sm:text-sm text-ink leading-snug">
              {t(
                locale,
                'আমি নিশ্চিত করছি যে উপরের মাপগুলো সঠিক এবং এই মাপ অনুযায়ী কাটিং করা যাবে।',
                'I confirm these measurements are accurate and ready for cutting.',
              )}
            </span>
          </label>
        </>
      )}

      {/* Quantity */}
      <div className="flex items-center gap-4">
        <span className="text-sm font-semibold text-ink">
          {t(locale, 'পোশাকের সংখ্যা:', 'Quantity:')}
        </span>
        <div className="inline-flex items-center border border-line rounded-[10px] bg-ivory-surface">
          <button
            type="button"
            onClick={() => onQtyChange(Math.max(1, qty - 1))}
            className="w-11 h-11 text-lg cursor-pointer"
          >
            −
          </button>
          <span className="w-10 text-center text-sm font-semibold tabular-nums">{qty}</span>
          <button
            type="button"
            onClick={() => onQtyChange(Math.min(10, qty + 1))}
            className="w-11 h-11 text-lg cursor-pointer"
          >
            +
          </button>
        </div>
      </div>
    </section>
  );
}
