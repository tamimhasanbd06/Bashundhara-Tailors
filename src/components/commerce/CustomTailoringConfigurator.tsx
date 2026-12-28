'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Edit3,
  Globe2,
  Maximize2,
  Ruler,
  Scissors,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CommerceQuoteResponse,
  CtConsumptionRule,
  CtDesignOption,
  CtDesignValue,
  CtFabric,
  CtFabricCountry,
  CtFabricGarmentCompat,
  CtFabricVariant,
  CtGarmentType,
  CtMeasurementProfile,
  CtMeasurementTemplate,
  CtTailoringCharge,
  MeasurementUnit,
} from '../../domain/commerce';
import {
  getCustomTailoringDraft,
  saveCustomTailoringDraft,
  setDirectCheckout,
} from '../../services/commerceClient';
import { formatMoneyLocale, t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';

const INCH_TO_CM = 2.54;
const fmtNum = (val: number, unit: MeasurementUnit) =>
  unit === 'cm' ? Number((val * INCH_TO_CM).toFixed(1)) : Number(val.toFixed(1));

interface CatalogPayload {
  countries: Array<CtFabricCountry & { fabric_count: number }>;
  fabrics: Array<CtFabric & { variants: CtFabricVariant[]; compatible_garment_ids: string[] }>;
  garments: CtGarmentType[];
  compat: CtFabricGarmentCompat[];
  options: CtDesignOption[];
  values: CtDesignValue[];
  templates: CtMeasurementTemplate[];
  rules: CtConsumptionRule[];
  charges: CtTailoringCharge[];
}

const STEPS = [
  { num: 1, bn: 'দেশ নির্বাচন', en: 'Origin Country' },
  { num: 2, bn: 'কাপড় বাছাই', en: 'Fabric' },
  { num: 3, bn: 'পোশাকের ধরন', en: 'Garment' },
  { num: 4, bn: 'ডিজাইন কাস্টমাইজ', en: 'Design Options' },
  { num: 5, bn: 'মাপ ও প্রোফাইল', en: 'Measurements' },
  { num: 6, bn: 'রিভিউ ও হিসাব', en: 'Review' },
  { num: 7, bn: 'সরাসরি চেকআউট', en: 'Checkout' },
] as const;

export function CustomTailoringConfigurator() {
  const { locale, navigate, session, showToast } = useApp();
  const [catalog, setCatalog] = useState<CatalogPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [step, setStep] = useState(1);
  const [countryId, setCountryId] = useState('');
  const [fabricId, setFabricId] = useState('');
  const [fabricVariantId, setFabricVariantId] = useState('');
  const [garmentId, setGarmentId] = useState('');
  const [optionSelections, setOptionSelections] = useState<Record<string, string>>({});
  const [unit, setUnit] = useState<MeasurementUnit>('in');
  const [measurementsIn, setMeasurementsIn] = useState<Record<string, number>>({});
  const [measurementProfileId, setMeasurementProfileId] = useState<string | undefined>(undefined);
  const [qty, setQty] = useState(1);
  const [invalidationNotice, setInvalidationNotice] = useState<string | null>(null);

  const [savedProfiles, setSavedProfiles] = useState<CtMeasurementProfile[]>([]);
  const [profileLabel, setProfileLabel] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [zoomFabric, setZoomFabric] = useState<{ url: string; title: string; note: string } | null>(null);
  const [quote, setQuote] = useState<CommerceQuoteResponse | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoting, setQuoting] = useState(false);

  // Load configurator catalog + restore draft
  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/commerce/custom-tailoring', { cache: 'no-store' });
        if (!res.ok) throw new Error('load failed');
        const data = (await res.json()) as CatalogPayload;
        if (!active) return;
        setCatalog(data);

        const draft = getCustomTailoringDraft();
        if (draft) {
          const validCountry = data.countries.find((c) => c.id === draft.country_id);
          if (validCountry) {
            setCountryId(validCountry.id);
            const validFabric = data.fabrics.find(
              (f) => f.id === draft.fabric_id && f.country_id === validCountry.id,
            );
            if (validFabric) {
              setFabricId(validFabric.id);
              const validVar =
                validFabric.variants.find((v) => v.id === draft.fabric_variant_id) ??
                validFabric.variants[0];
              if (validVar) setFabricVariantId(validVar.id);
              const isCompat = data.compat.some(
                (cm) => cm.fabric_id === validFabric.id && cm.garment_type_id === draft.garment_type_id,
              );
              if (isCompat) {
                setGarmentId(draft.garment_type_id);
                setOptionSelections(draft.option_selections ?? {});
                setMeasurementsIn(draft.measurements_in ?? {});
                setMeasurementProfileId(draft.measurement_profile_id);
              }
            }
          }
          setUnit(draft.measurement_unit === 'cm' ? 'cm' : 'in');
          setQty(Math.max(1, Math.min(10, draft.qty || 1)));
          setStep(Math.max(1, Math.min(6, draft.step || 1)));
        }
      } catch {
        if (!active) return;
        setError(
          t(
            locale,
            'কাস্টম টেইলারিং তথ্য লোড করা যায়নি।',
            'Failed to load custom tailoring catalog.',
          ),
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [locale]);

  // Persist draft via centralized localStorageStore wrapper
  useEffect(() => {
    if (!catalog) return;
    saveCustomTailoringDraft({
      step,
      country_id: countryId,
      fabric_id: fabricId,
      fabric_variant_id: fabricVariantId,
      garment_type_id: garmentId,
      option_selections: optionSelections,
      measurement_unit: unit,
      measurements_in: measurementsIn,
      measurement_profile_id: measurementProfileId,
      qty,
      updated_at: new Date().toISOString(),
    });
  }, [
    catalog,
    step,
    countryId,
    fabricId,
    fabricVariantId,
    garmentId,
    optionSelections,
    unit,
    measurementsIn,
    measurementProfileId,
    qty,
  ]);

  // Load saved customer profiles when authenticated
  const refreshProfiles = useCallback(async () => {
    if (session.role === 'guest') {
      setSavedProfiles([]);
      return;
    }
    try {
      const res = await fetch('/api/commerce/measurements', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { profiles: CtMeasurementProfile[] };
      setSavedProfiles(data.profiles ?? []);
    } catch {
      // ignore quietly
    }
  }, [session.role]);

  useEffect(() => {
    refreshProfiles();
  }, [refreshProfiles]);

  useEffect(() => {
    if (!zoomFabric) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomFabric(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomFabric]);

  const selectedCountry = useMemo(
    () => catalog?.countries.find((c) => c.id === countryId),
    [catalog, countryId],
  );
  const countryFabrics = useMemo(
    () => (catalog?.fabrics ?? []).filter((f) => f.country_id === countryId),
    [catalog, countryId],
  );
  const selectedFabric = useMemo(
    () => catalog?.fabrics.find((f) => f.id === fabricId),
    [catalog, fabricId],
  );
  const selectedFabricVariant = useMemo(
    () => selectedFabric?.variants.find((v) => v.id === fabricVariantId),
    [selectedFabric, fabricVariantId],
  );
  const compatibleGarments = useMemo(() => {
    if (!catalog || !selectedFabric) return [];
    const allowed = new Set(
      catalog.compat
        .filter((c) => c.fabric_id === selectedFabric.id)
        .map((c) => c.garment_type_id),
    );
    return catalog.garments.filter((g) => allowed.has(g.id));
  }, [catalog, selectedFabric]);

  const selectedGarment = useMemo(
    () => catalog?.garments.find((g) => g.id === garmentId),
    [catalog, garmentId],
  );
  const garmentOptions = useMemo(
    () => (catalog?.options ?? []).filter((o) => o.garment_type_id === garmentId),
    [catalog, garmentId],
  );
  const currentTemplate = useMemo(
    () => catalog?.templates.find((tpl) => tpl.garment_type_id === garmentId),
    [catalog, garmentId],
  );
  const currentRule = useMemo(
    () => catalog?.rules.find((r) => r.garment_type_id === garmentId),
    [catalog, garmentId],
  );
  const currentCharge = useMemo(
    () => catalog?.charges.find((c) => c.garment_type_id === garmentId),
    [catalog, garmentId],
  );

  // Initialize defaults whenever garment changes
  const ensureGarmentDefaults = useCallback(
    (gId: string) => {
      if (!catalog) return;
      const opts = catalog.options.filter((o) => o.garment_type_id === gId);
      const nextSelections: Record<string, string> = {};
      for (const opt of opts) {
        const vals = catalog.values.filter((v) => v.option_id === opt.id);
        const def = vals.find((v) => v.is_default) ?? vals[0];
        if (def) nextSelections[opt.id] = def.id;
      }
      setOptionSelections(nextSelections);

      const tpl = catalog.templates.find((t) => t.garment_type_id === gId);
      const nextMeas: Record<string, number> = {};
      if (tpl) {
        for (const f of tpl.fields) {
          nextMeas[f.key] = f.default_in;
        }
      }
      setMeasurementsIn(nextMeas);
      setMeasurementProfileId(undefined);
    },
    [catalog],
  );

  // Downstream invalidation on earlier step change
  const handleSelectCountry = (nextCountryId: string) => {
    if (nextCountryId === countryId) return;
    if (fabricId) {
      setInvalidationNotice(
        t(
          locale,
          'দেশ পরিবর্তন করায় পূর্বের কাপড় ও পোশাকের নির্বাচন রিসেট করা হয়েছে।',
          'Country changed — previous fabric and garment selections were cleared.',
        ),
      );
    } else {
      setInvalidationNotice(null);
    }
    setCountryId(nextCountryId);
    setFabricId('');
    setFabricVariantId('');
    setGarmentId('');
    setOptionSelections({});
    setMeasurementsIn({});
    setQuote(null);
  };

  const handleSelectFabric = (nextFabricId: string) => {
    if (!catalog) return;
    const fab = catalog.fabrics.find((f) => f.id === nextFabricId);
    if (!fab) return;
    setFabricId(nextFabricId);
    const defaultVar = fab.variants.find((v) => v.stock_yards > 0) ?? fab.variants[0];
    setFabricVariantId(defaultVar?.id ?? '');

    if (garmentId) {
      const stillCompat = catalog.compat.some(
        (c) => c.fabric_id === nextFabricId && c.garment_type_id === garmentId,
      );
      if (!stillCompat) {
        setGarmentId('');
        setOptionSelections({});
        setMeasurementsIn({});
        setInvalidationNotice(
          t(
            locale,
            'নতুন কাপড়টির সাথে আগের পোশাকটি মানানসই না হওয়ায় পোশাক ও ডিজাইন নির্বাচন রিসেট হয়েছে।',
            'Your previous garment was incompatible with this fabric and has been reset.',
          ),
        );
      } else {
        setInvalidationNotice(null);
      }
    }
    setQuote(null);
  };

  const handleSelectGarment = (nextGarmentId: string) => {
    setGarmentId(nextGarmentId);
    ensureGarmentDefaults(nextGarmentId);
    setInvalidationNotice(null);
    setQuote(null);
  };

  // Client preview estimate before server quote
  const estimatePreview = useMemo(() => {
    if (!selectedFabric || !selectedGarment || !currentRule || !currentCharge) return null;
    const widthFactor = Math.max(
      0.75,
      Math.min(1.35, currentRule.reference_width_in / Math.max(28, selectedFabric.width_in)),
    );
    const lenVal = Number(measurementsIn[currentRule.length_key] ?? currentRule.reference_length_in);
    const chestVal = Number(measurementsIn[currentRule.chest_key] ?? currentRule.reference_chest_in);
    const raw =
      (currentRule.base_yards +
        Math.max(0, lenVal - currentRule.reference_length_in) * currentRule.per_extra_length_in_yards +
        Math.max(0, chestVal - currentRule.reference_chest_in) * currentRule.per_extra_chest_in_yards) *
      widthFactor;
    const stepSize = currentRule.rounding_step_yards || 0.25;
    const yards = Math.max(
      currentRule.min_yards,
      Math.min(currentRule.max_yards, Math.ceil(raw / stepSize) * stepSize),
    );
    const fabricCost = Math.round(yards * selectedFabric.price_per_unit_bdt);
    let extras = 0;
    if (catalog) {
      for (const opt of garmentOptions) {
        const vid = optionSelections[opt.id];
        const vObj = catalog.values.find((v) => v.id === vid);
        if (vObj) extras += vObj.extra_price_bdt;
      }
    }
    const baseTailoring = Math.round(currentCharge.base_charge_bdt);
    const unitTotal = fabricCost + baseTailoring + extras;
    return {
      yards: Number(yards.toFixed(2)),
      fabricCost,
      baseTailoring,
      extras,
      unitTotal,
      lineTotal: unitTotal * qty,
    };
  }, [
    selectedFabric,
    selectedGarment,
    currentRule,
    currentCharge,
    measurementsIn,
    catalog,
    garmentOptions,
    optionSelections,
    qty,
  ]);

  // Fetch authoritative server quote when entering Step 6 (Review)
  const fetchServerQuote = useCallback(async () => {
    if (!countryId || !fabricId || !fabricVariantId || !garmentId) return;
    setQuoting(true);
    setQuoteError(null);
    try {
      const res = await fetch('/api/commerce/custom-tailoring', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
        },
        body: JSON.stringify({
          custom_config: {
            country_id: countryId,
            fabric_id: fabricId,
            fabric_variant_id: fabricVariantId,
            garment_type_id: garmentId,
            option_selections: optionSelections,
            measurement_unit: unit,
            measurements_in: measurementsIn,
            measurement_profile_id: measurementProfileId,
            qty,
          },
          delivery_method: 'courier_narayanganj',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuote(null);
        setQuoteError(data.error ?? 'Failed to compute server quote');
      } else {
        setQuote(data as CommerceQuoteResponse);
      }
    } catch {
      setQuoteError(t(locale, 'হিসাব আনতে সমস্যা হয়েছে।', 'Unable to fetch price quote.'));
    } finally {
      setQuoting(false);
    }
  }, [
    countryId,
    fabricId,
    fabricVariantId,
    garmentId,
    optionSelections,
    unit,
    measurementsIn,
    measurementProfileId,
    qty,
    locale,
  ]);

  useEffect(() => {
    if (step === 6) {
      fetchServerQuote();
    }
  }, [step, fetchServerQuote]);

  const measurementValidationErrors = useMemo(() => {
    if (!currentTemplate) return [];
    const errs: string[] = [];
    for (const f of currentTemplate.fields) {
      const v = Number(measurementsIn[f.key]);
      if (!Number.isFinite(v)) {
        errs.push(locale === 'en' ? `${f.label_en} is required.` : `${f.label_bn} পূরণ করুন।`);
      } else if (v < f.min_in || v > f.max_in) {
        errs.push(
          locale === 'en'
            ? `${f.label_en} must be ${f.min_in}"–${f.max_in}".`
            : `${f.label_bn} অবশ্যই ${f.min_in}"–${f.max_in}" এর মধ্যে হতে হবে।`,
        );
      }
    }
    return errs;
  }, [currentTemplate, measurementsIn, locale]);

  const handleSaveMeasurementProfile = async () => {
    if (session.role === 'guest') {
      navigate('/login/customer');
      return;
    }
    const clean = profileLabel.trim();
    if (!clean || !garmentId || measurementValidationErrors.length > 0) return;
    setSavingProfile(true);
    try {
      const res = await fetch('/api/commerce/measurements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bt-web',
        },
        body: JSON.stringify({
          label: clean,
          garment_type_id: garmentId,
          unit,
          values_in: measurementsIn,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'save failed');
      setMeasurementProfileId(data.profile.id);
      setProfileLabel('');
      await refreshProfiles();
      showToast(t(locale, 'মাপের প্রোফাইল সংরক্ষিত হয়েছে।', 'Measurement profile saved.'));
    } catch {
      showToast(t(locale, 'মাপ সংরক্ষণ করা যায়নি।', 'Failed to save measurement profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const canAdvance = useMemo(() => {
    if (step === 1) return Boolean(countryId);
    if (step === 2) return Boolean(fabricId && fabricVariantId);
    if (step === 3) return Boolean(garmentId);
    if (step === 4) {
      return garmentOptions.every((o) => !o.required || Boolean(optionSelections[o.id]));
    }
    if (step === 5) return measurementValidationErrors.length === 0;
    if (step === 6) return Boolean(quote && !quoteError);
    return false;
  }, [
    step,
    countryId,
    fabricId,
    fabricVariantId,
    garmentId,
    garmentOptions,
    optionSelections,
    measurementValidationErrors,
    quote,
    quoteError,
  ]);

  const handleProceedToCheckout = () => {
    if (!countryId || !fabricId || !fabricVariantId || !garmentId) return;
    setDirectCheckout({
      source: 'custom_tailoring',
      created_at: new Date().toISOString(),
      custom_config: {
        country_id: countryId,
        fabric_id: fabricId,
        fabric_variant_id: fabricVariantId,
        garment_type_id: garmentId,
        option_selections: optionSelections,
        measurement_unit: unit,
        measurements_in: measurementsIn,
        measurement_profile_id: measurementProfileId,
        qty,
      },
    });
    navigate('/commerce-checkout');
  };

  if (loading) {
    return (
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-16">
        <div className="h-64 rounded-[16px] bg-forest-soft/50 animate-pulse" />
      </div>
    );
  }

  if (error || !catalog) {
    return (
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-20 text-center">
        <p className="text-base text-red-800 font-medium">{error}</p>
      </div>
    );
  }

  const garmentProfiles = savedProfiles.filter((p) => p.garment_type_id === garmentId);
  const customSnap = quote?.items[0]?.custom_snapshot;

  return (
    <div className="bg-ivory min-h-[80vh] pb-20">
      {/* Header Band */}
      <section className="bg-midnight text-ivory border-b border-gold-border/35">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 md:py-14">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-gold-light inline-flex items-center gap-2 mb-3">
            <Scissors className="w-3.5 h-3.5" aria-hidden="true" />
            {t(locale, '৭ ধাপে কাস্টম টেইলারিং', '7-STEP BESPOKE CONFIGURATOR')}
          </p>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-ivory leading-tight">
                {t(
                  locale,
                  'নিজের পছন্দে ও মাপে পোশাক তৈরি করুন',
                  'Craft Your Custom Tailored Garment',
                )}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-ivory/80 leading-relaxed">
                {t(
                  locale,
                  'কাপড়ের দেশ থেকে শুরু করে ডিজাইন অপশন ও ব্যক্তিগত মাপ পর্যন্ত প্রতিটি ধাপ আপনার পছন্দমতো সাজিয়ে নিন। আপনার ড্রাফট স্বয়ংক্রিয়ভাবে সংরক্ষিত থাকে।',
                  'Select origin country, fabric, compatible garment, bespoke design details, and exact measurements with live draft persistence.',
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/readymade')}
              className="min-h-[44px] px-5 rounded-[10px] border border-gold-light/60 text-gold-light hover:bg-gold-light hover:text-midnight text-sm font-semibold transition-colors cursor-pointer shrink-0"
            >
              {t(locale, 'রেডিমেড পোশাক দেখুন', 'Browse Readymade')}
            </button>
          </div>
        </div>
      </section>

      {/* Progress Stepper */}
      <div className="bg-ivory-surface border-b border-line sticky top-[60px] lg:top-[var(--header-height)] z-30">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-3 overflow-x-auto">
          <ol className="flex items-center gap-2 min-w-max">
            {STEPS.map((s) => {
              const isCurrent = step === s.num;
              const isDone = step > s.num;
              const clickable =
                s.num === 1 ||
                (s.num === 2 && Boolean(countryId)) ||
                (s.num === 3 && Boolean(fabricId && fabricVariantId)) ||
                (s.num === 4 && Boolean(garmentId)) ||
                (s.num === 5 && Boolean(garmentId)) ||
                (s.num === 6 && Boolean(garmentId && measurementValidationErrors.length === 0));

              return (
                <li key={s.num}>
                  <button
                    type="button"
                    disabled={!clickable && s.num !== 7}
                    onClick={() => {
                      if (s.num === 7) {
                        if (canAdvance && step === 6) handleProceedToCheckout();
                        return;
                      }
                      if (clickable) setStep(s.num);
                    }}
                    className={`inline-flex items-center gap-2 min-h-[40px] px-3 rounded-[999px] text-xs font-semibold transition-colors whitespace-nowrap ${
                      isCurrent
                        ? 'bg-forest text-ivory cursor-pointer'
                        : isDone
                          ? 'bg-forest-soft text-forest border border-forest/30 cursor-pointer'
                          : clickable
                            ? 'bg-ivory text-ink-muted border border-line hover:border-forest cursor-pointer'
                            : 'bg-ivory/50 text-ink-muted/50 border border-line/60 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-bold ${
                        isCurrent ? 'bg-gold text-midnight' : isDone ? 'bg-forest text-ivory' : 'bg-line/70 text-ink-muted'
                      }`}
                    >
                      {isDone ? <Check className="w-3 h-3" aria-hidden="true" /> : s.num}
                    </span>
                    <span>{locale === 'en' ? s.en : s.bn}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 pt-8">
        {invalidationNotice && (
          <div className="mb-6 rounded-[12px] border border-amber-300 bg-amber-50 px-4 py-3 flex items-start gap-2.5 text-sm text-amber-950">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{invalidationNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Active Step Panel */}
          <div key={step} className="lg:col-span-8 space-y-6 bt-fade-in">
            {/* STEP 1: FABRIC COUNTRY */}
            {step === 1 && (
              <section className="space-y-4">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                    {t(locale, 'ধাপ ১ • কাপড়ের উৎস দেশ নির্বাচন করুন', 'Step 1 • Select Fabric Origin Country')}
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {t(
                      locale,
                      'প্রতিটি দেশের নিজস্ব বুনন ঐতিহ্য, GSM ও প্রস্থের বৈশিষ্ট্য রয়েছে।',
                      'Explore heritage weaves and cloth characteristics by country of origin.',
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {catalog.countries.map((c) => {
                    const active = c.id === countryId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectCountry(c.id)}
                        className={`group text-left rounded-[14px] overflow-hidden border transition-all cursor-pointer flex flex-col bg-ivory-surface ${
                          active
                            ? 'border-forest ring-2 ring-forest/35 shadow-[var(--shadow-elevated)]'
                            : 'border-line hover:border-gold-border shadow-[var(--shadow-card)]'
                        }`}
                      >
                        <div className="relative h-44 w-full overflow-hidden bg-forest-soft/30">
                          <img
                            src={c.hero_image}
                            alt={locale === 'en' ? c.name_en : c.name_bn}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-midnight/80 via-midnight/25 to-transparent" />
                          {active && (
                            <span
                              aria-label={t(locale, 'নির্বাচিত', 'Selected')}
                              className="absolute top-3 right-3 w-7 h-7 rounded-full bg-gold text-midnight inline-flex items-center justify-center shadow"
                            >
                              <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                            </span>
                          )}
                          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-ivory">
                            <div>
                              <p className="text-[11px] uppercase tracking-wider text-gold-light font-semibold inline-flex items-center gap-1">
                                <Globe2 className="w-3 h-3" aria-hidden="true" />
                                {c.code}
                              </p>
                              <h3 className="font-serif text-xl font-semibold">
                                {locale === 'en' ? c.name_en : c.name_bn}
                              </h3>
                            </div>
                            <span className="px-2.5 py-1 rounded-[6px] text-[11px] font-semibold bg-ivory/90 text-midnight tabular-nums">
                              {t(locale, `${c.fabric_count}টি কাপড়`, `${c.fabric_count} fabrics`)}
                            </span>
                          </div>
                        </div>
                        <div className="p-4 flex-1 flex flex-col">
                          <p className="text-xs font-semibold text-forest">
                            {locale === 'en' ? c.origin_region_en : c.origin_region_bn}
                          </p>
                          <p className="mt-1.5 text-xs sm:text-sm text-ink-muted leading-relaxed">
                            {locale === 'en' ? c.summary_en : c.summary_bn}
                          </p>
                          <p className="mt-auto pt-3 text-[11px] font-semibold text-gold-dark">
                            {locale === 'en' ? c.specialty_en : c.specialty_bn}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* STEP 2: FABRIC SELECTION */}
            {step === 2 && (
              <section className="space-y-4">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                    {t(locale, 'ধাপ ২ • কাপড় ও রঙ নির্বাচন করুন', 'Step 2 • Choose Fabric & Color')}
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {selectedCountry
                      ? t(
                          locale,
                          `${selectedCountry.name_bn} থেকে উপলব্ধ কাপড়সমূহ প্রদর্শিত হচ্ছে।`,
                          `Showing fabrics available from ${selectedCountry.name_en}.`,
                        )
                      : ''}
                  </p>
                </div>

                <div className="space-y-5">
                  {countryFabrics.map((fab) => {
                    const active = fab.id === fabricId;
                    return (
                      <article
                        key={fab.id}
                        className={`rounded-[14px] border bg-ivory-surface overflow-hidden transition-all ${
                          active
                            ? 'border-forest ring-2 ring-forest/30 shadow-[var(--shadow-elevated)]'
                            : 'border-line shadow-[var(--shadow-card)]'
                        }`}
                      >
                        <div className="grid grid-cols-1 md:grid-cols-12">
                          <div className="md:col-span-4 relative min-h-[210px] bg-forest-soft/30">
                            <img
                              src={fab.image_url}
                              alt={locale === 'en' ? fab.name_en : fab.name_bn}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setZoomFabric({
                                  url: fab.image_url,
                                  title: locale === 'en' ? fab.name_en : fab.name_bn,
                                  note: locale === 'en' ? fab.texture_note_en : fab.texture_note_bn,
                                })
                              }
                              aria-label={t(locale, 'টেক্সচার জুম করুন', 'Zoom fabric texture')}
                              className="absolute right-2.5 bottom-2.5 w-10 h-10 rounded-[8px] bg-midnight/80 text-ivory inline-flex items-center justify-center cursor-pointer"
                            >
                              <Maximize2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="md:col-span-8 p-5 flex flex-col gap-3">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <p className="text-[11px] font-mono text-ink-muted">{fab.code}</p>
                                <h3 className="font-serif text-xl font-semibold text-ink">
                                  {locale === 'en' ? fab.name_en : fab.name_bn}
                                </h3>
                              </div>
                              <p className="text-lg font-bold text-forest tabular-nums">
                                {formatMoneyLocale(fab.price_per_unit_bdt, locale)}
                                <span className="text-xs font-normal text-ink-muted">
                                  /{t(locale, 'গজ', 'yd')}
                                </span>
                              </p>
                            </div>

                            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                              {locale === 'en' ? fab.description_en : fab.description_bn}
                            </p>

                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted tabular-nums">
                              <span className="font-medium text-ink">
                                {locale === 'en' ? fab.composition_en : fab.composition_bn}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{locale === 'en' ? fab.weave_en : fab.weave_bn}</span>
                              <span aria-hidden="true">·</span>
                              <span>{fab.gsm} GSM</span>
                              <span aria-hidden="true">·</span>
                              <span>{t(locale, `পানা: ${fab.width_in}"`, `Width: ${fab.width_in}"`)}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-forest">
                                {t(locale, `মজুত: ${fab.stock_yards} গজ`, `Stock: ${fab.stock_yards} yd`)}
                              </span>
                            </div>

                            <div className="pt-2 border-t border-line/70">
                              <p className="text-xs font-semibold text-ink mb-2">
                                {t(locale, 'রঙ বেছে নিন:', 'Select Color Shade:')}
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {fab.variants.map((fv) => {
                                  const varActive = active && fabricVariantId === fv.id;
                                  const out = fv.stock_yards <= 0;
                                  return (
                                    <button
                                      key={fv.id}
                                      type="button"
                                      disabled={out}
                                      onClick={() => {
                                        handleSelectFabric(fab.id);
                                        setFabricVariantId(fv.id);
                                      }}
                                      className={`inline-flex items-center gap-2 min-h-[42px] px-3 rounded-[10px] border text-xs transition-all ${
                                        out
                                          ? 'opacity-45 cursor-not-allowed border-line'
                                          : varActive
                                            ? 'border-forest bg-forest text-ivory font-semibold cursor-pointer'
                                            : 'border-line bg-ivory hover:border-forest text-ink cursor-pointer'
                                      }`}
                                    >
                                      <span
                                        className="w-4 h-4 rounded-full border border-white/50 shrink-0"
                                        style={{ backgroundColor: fv.hex }}
                                      />
                                      <span>{locale === 'en' ? fv.color_name_en : fv.color_name_bn}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* STEP 3: COMPATIBLE GARMENT SELECTION */}
            {step === 3 && (
              <section className="space-y-4">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                    {t(locale, 'ধাপ ৩ • মানানসই পোশাক নির্বাচন করুন', 'Step 3 • Choose Compatible Garment')}
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {t(
                      locale,
                      `শুধুমাত্র নির্বাচিত কাপড়ের (${selectedFabric?.name_bn ?? ''}) সাথে ডাটাবেজে অনুমোদিত পোশাকগুলো দেখানো হচ্ছে।`,
                      `Only garment types verified compatible with ${selectedFabric?.name_en ?? 'selected fabric'} are shown.`,
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {compatibleGarments.map((g) => {
                    const active = g.id === garmentId;
                    const chg = catalog.charges.find((c) => c.garment_type_id === g.id);
                    const recommended = catalog.compat.some(
                      (cm) =>
                        cm.fabric_id === fabricId &&
                        cm.garment_type_id === g.id &&
                        cm.is_recommended,
                    );
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => handleSelectGarment(g.id)}
                        className={`text-left rounded-[14px] overflow-hidden border bg-ivory-surface flex flex-col cursor-pointer transition-all ${
                          active
                            ? 'border-forest ring-2 ring-forest/35 shadow-[var(--shadow-elevated)]'
                            : 'border-line hover:border-gold-border shadow-[var(--shadow-card)]'
                        }`}
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-sand/30">
                          <img
                            src={g.image_url}
                            alt={locale === 'en' ? g.name_en : g.name_bn}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top transition-transform duration-500 hover:scale-105"
                          />
                          {recommended && (
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-[6px] text-[11px] font-semibold bg-gold text-midnight">
                              {t(locale, 'সুপারিশকৃত', 'Recommended')}
                            </span>
                          )}
                          {active && (
                            <span
                              aria-label={t(locale, 'নির্বাচিত', 'Selected')}
                              className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-forest text-ivory inline-flex items-center justify-center shadow"
                            >
                              <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                        <div className="p-4 flex-1 flex flex-col">
                          <h3 className="font-serif text-lg font-semibold text-ink">
                            {locale === 'en' ? g.name_en : g.name_bn}
                          </h3>
                          <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                            {locale === 'en' ? g.description_en : g.description_bn}
                          </p>
                          <div className="mt-auto pt-3 flex items-center justify-between text-xs border-t border-line/60">
                            <span className="font-semibold text-forest tabular-nums">
                              {chg ? formatMoneyLocale(chg.base_charge_bdt, locale) : '—'}{' '}
                              <span className="font-normal text-ink-muted">
                                {t(locale, 'মজুরি', 'making')}
                              </span>
                            </span>
                            <span className="text-ink-muted tabular-nums">
                              ~{g.lead_days} {t(locale, 'দিন', 'days')}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* STEP 4: DESIGN CUSTOMIZATION */}
            {step === 4 && (
              <section className="space-y-6">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                    {t(locale, 'ধাপ ৪ • ডিজাইন কাস্টমাইজ করুন', 'Step 4 • Customize Design Details')}
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {t(
                      locale,
                      `${selectedGarment?.name_bn ?? ''}-এর জন্য কলার, স্লিভ, পকেট, বোতাম ও ফিনিশিং বেছে নিন।`,
                      `Tailor every detail of your ${selectedGarment?.name_en ?? 'garment'}.`,
                    )}
                  </p>
                </div>

                {garmentOptions.map((opt) => {
                  const vals = catalog.values.filter((v) => v.option_id === opt.id);
                  const chosen = optionSelections[opt.id];
                  return (
                    <div
                      key={opt.id}
                      className="rounded-[14px] border border-line bg-ivory-surface p-5 space-y-3"
                    >
                      <h3 className="text-base font-semibold text-ink flex items-center justify-between">
                        <span>{locale === 'en' ? opt.label_en : opt.label_bn}</span>
                        {opt.required && (
                          <span className="text-[11px] font-medium text-forest">
                            {t(locale, 'আবশ্যক', 'Required')}
                          </span>
                        )}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {vals.map((val) => {
                          const active = chosen === val.id;
                          return (
                            <button
                              key={val.id}
                              type="button"
                              onClick={() =>
                                setOptionSelections((prev) => ({ ...prev, [opt.id]: val.id }))
                              }
                              className={`text-left p-3.5 rounded-[12px] border transition-all cursor-pointer flex flex-col gap-1 ${
                                active
                                  ? 'border-forest bg-forest-soft/60 ring-1 ring-forest'
                                  : 'border-line bg-ivory hover:border-gold-border'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-sm font-semibold text-ink flex items-center gap-2">
                                  {val.preview_swatch_hex && (
                                    <span
                                      className="w-3.5 h-3.5 rounded-full border border-ink/20 shrink-0"
                                      style={{ backgroundColor: val.preview_swatch_hex }}
                                    />
                                  )}
                                  {locale === 'en' ? val.label_en : val.label_bn}
                                </span>
                                {active && <Check className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />}
                              </div>
                              <p className="text-xs text-ink-muted leading-snug">
                                {locale === 'en' ? val.description_en : val.description_bn}
                              </p>
                              <p className="mt-auto pt-1 text-xs font-semibold text-forest tabular-nums">
                                {val.extra_price_bdt > 0
                                  ? `+${formatMoneyLocale(val.extra_price_bdt, locale)}`
                                  : t(locale, 'অন্তর্ভুক্ত', 'Included')}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </section>
            )}

            {/* STEP 5: MEASUREMENTS & SAVED PROFILES */}
            {step === 5 && currentTemplate && (
              <section className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                      {t(locale, 'ধাপ ৫ • আপনার মাপ দিন', 'Step 5 • Enter Measurements')}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      {locale === 'en' ? currentTemplate.title_en : currentTemplate.title_bn}
                    </p>
                  </div>

                  {/* Inch / CM Toggle */}
                  <div className="inline-flex rounded-[10px] border border-line bg-ivory-surface p-1">
                    {(['in', 'cm'] as MeasurementUnit[]).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUnit(u)}
                        className={`min-h-[38px] px-4 rounded-[8px] text-xs font-semibold cursor-pointer transition-colors ${
                          unit === u ? 'bg-forest text-ivory' : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        {u === 'in' ? t(locale, 'ইঞ্চি (in)', 'Inches (in)') : t(locale, 'সেমি (cm)', 'Centimeters (cm)')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Saved Profiles */}
                <div className="rounded-[14px] border border-gold-border/60 bg-ivory-surface p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-ink inline-flex items-center gap-2">
                      <Bookmark className="w-4 h-4 text-forest" aria-hidden="true" />
                      {t(locale, 'সংরক্ষিত মাপের প্রোফাইল', 'Saved Measurement Profiles')}
                    </p>
                    {session.role === 'guest' && (
                      <button
                        type="button"
                        onClick={() => navigate('/login/customer')}
                        className="text-xs font-semibold text-forest hover:underline cursor-pointer"
                      >
                        {t(locale, 'লগইন করে সংরক্ষণ করুন', 'Sign in to save')}
                      </button>
                    )}
                  </div>

                  {garmentProfiles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {garmentProfiles.map((prof) => (
                        <button
                          key={prof.id}
                          type="button"
                          onClick={() => {
                            setMeasurementsIn(prof.values_in);
                            setMeasurementProfileId(prof.id);
                            showToast(t(locale, `${prof.label} লোড হয়েছে।`, `Loaded ${prof.label}.`));
                          }}
                          className={`min-h-[40px] px-3.5 rounded-[10px] border text-xs font-semibold cursor-pointer ${
                            measurementProfileId === prof.id
                              ? 'bg-forest text-ivory border-forest'
                              : 'bg-ivory border-line text-ink hover:border-forest'
                          }`}
                        >
                          {prof.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {session.role !== 'guest' && (
                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input
                        type="text"
                        value={profileLabel}
                        onChange={(e) => setProfileLabel(e.target.value)}
                        placeholder={t(locale, 'যেমন: আমার ঈদের মাপ', 'e.g., My Eid Fit')}
                        className="flex-1 min-h-[44px] px-3.5 rounded-[10px] border border-line bg-ivory text-sm text-ink"
                      />
                      <button
                        type="button"
                        disabled={!profileLabel.trim() || savingProfile || measurementValidationErrors.length > 0}
                        onClick={handleSaveMeasurementProfile}
                        className="min-h-[44px] px-4 rounded-[10px] bg-forest text-ivory text-xs font-semibold disabled:opacity-45 cursor-pointer shrink-0"
                      >
                        {savingProfile
                          ? t(locale, 'সংরক্ষণ হচ্ছে...', 'Saving...')
                          : t(locale, 'প্রোফাইল সংরক্ষণ', 'Save Profile')}
                      </button>
                    </div>
                  )}
                </div>

                {/* Visual Measurement Guide Illustration */}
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
                      {t(locale, 'মাপ নেওয়ার সহজ নির্দেশিকা', 'Quick Measuring Guide')}
                    </p>
                    <h3 className="font-serif text-lg font-semibold text-ink">
                      {t(locale, 'নিখুঁত ফিটিংয়ের জন্য ফিতা সোজা রেখে মাপ নিন', 'Keep the measuring tape level and relaxed')}
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-ink-muted leading-relaxed">
                      <li>• <strong className="text-ink">{t(locale, 'বুক:', 'Chest:')}</strong> {t(locale, 'সবচেয়ে চওড়া অংশে সোজা মাপ।', 'Fullest part across chest.')}</li>
                      <li>• <strong className="text-ink">{t(locale, 'কাঁধ:', 'Shoulder:')}</strong> {t(locale, 'পিছনে এক হাড় থেকে অন্য হাড়।', 'Bone edge to edge on back.')}</li>
                      <li>• <strong className="text-ink">{t(locale, 'হাতা:', 'Sleeve:')}</strong> {t(locale, 'কাঁধের সেলাই থেকে কবজি।', 'Shoulder seam to wrist bone.')}</li>
                      <li>• <strong className="text-ink">{t(locale, 'লম্বা:', 'Length:')}</strong> {t(locale, 'কাঁধের শীর্ষ থেকে নিচ পর্যন্ত।', 'Highest shoulder point to hem.')}</li>
                    </ul>
                    <button
                      type="button"
                      onClick={() => navigate('/measurement-guide')}
                      className="text-xs font-semibold text-forest hover:underline inline-flex items-center gap-1 cursor-pointer pt-1"
                    >
                      {t(locale, 'বিস্তারিত মাপ গাইড খুলুন', 'Open Full Measurement Guide')}
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Template Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {currentTemplate.fields.map((field) => {
                    const valIn = measurementsIn[field.key] ?? field.default_in;
                    const displayVal = fmtNum(valIn, unit);
                    const minDisp = fmtNum(field.min_in, unit);
                    const maxDisp = fmtNum(field.max_in, unit);
                    const invalid = valIn < field.min_in || valIn > field.max_in || !Number.isFinite(valIn);

                    return (
                      <div
                        key={field.key}
                        className={`rounded-[14px] border p-4 bg-ivory-surface ${
                          invalid ? 'border-red-400' : 'border-line'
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
                          step="0.5"
                          value={Number.isFinite(displayVal) ? displayVal : ''}
                          onChange={(e) => {
                            const raw = parseFloat(e.target.value);
                            const nextIn = Number.isFinite(raw)
                              ? unit === 'cm'
                                ? Number((raw / INCH_TO_CM).toFixed(2))
                                : Number(raw.toFixed(2))
                              : NaN;
                            setMeasurementsIn((prev) => ({ ...prev, [field.key]: nextIn }));
                            setMeasurementProfileId(undefined);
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

                {measurementValidationErrors.length > 0 && (
                  <div className="rounded-[12px] border border-red-200 bg-red-50 p-4 text-xs text-red-900 space-y-1">
                    {measurementValidationErrors.map((e, i) => (
                      <p key={i}>• {e}</p>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-4">
                  <span className="text-sm font-semibold text-ink">
                    {t(locale, 'পোশাকের সংখ্যা:', 'Quantity:')}
                  </span>
                  <div className="inline-flex items-center border border-line rounded-[10px] bg-ivory-surface">
                    <button
                      type="button"
                      onClick={() => setQty((p) => Math.max(1, p - 1))}
                      className="w-11 h-11 text-lg cursor-pointer"
                    >
                      −
                    </button>
                    <span className="w-10 text-center text-sm font-semibold tabular-nums">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((p) => Math.min(10, p + 1))}
                      className="w-11 h-11 text-lg cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* STEP 6: REVIEW */}
            {step === 6 && (
              <section className="space-y-5">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                    {t(locale, 'ধাপ ৬ • চূড়ান্ত রিভিউ ও সার্ভার মূল্য যাচাই', 'Step 6 • Review & Verified Quote')}
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {t(
                      locale,
                      'যেকোনো অংশ পরিবর্তন করতে “সম্পাদনা” চাপুন। নিচের মূল্য সরাসরি সার্ভার থেকে হিসাবকৃত।',
                      'Edit any section before checkout. Pricing and fabric yardage are verified by the server.',
                    )}
                  </p>
                </div>

                {quoting ? (
                  <div className="rounded-[14px] border border-line bg-ivory-surface p-10 text-center text-sm text-ink-muted">
                    {t(locale, 'সার্ভারে মূল্য ও কাপড়ের পরিমাণ হিসাব হচ্ছে…', 'Calculating verified quote…')}
                  </div>
                ) : quoteError ? (
                  <div className="rounded-[14px] border border-red-200 bg-red-50 p-6 text-sm text-red-900">
                    {quoteError}
                  </div>
                ) : customSnap && quote ? (
                  <div className="space-y-4">
                    <div className="rounded-[14px] border border-gold-border/60 bg-ivory-surface divide-y divide-line">
                      <div className="p-4 flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs text-ink-muted">{t(locale, 'উৎস দেশ ও কাপড়', 'Origin & Fabric')}</p>
                          <p className="text-sm font-semibold text-ink mt-0.5">
                            {locale === 'en' ? customSnap.country_name_en : customSnap.country_name_bn} —{' '}
                            {locale === 'en' ? customSnap.fabric_name_en : customSnap.fabric_name_bn}
                          </p>
                          <p className="text-xs text-ink-muted mt-0.5 flex items-center gap-1.5">
                            <span
                              className="w-3 h-3 rounded-full border border-ink/20 inline-block"
                              style={{ backgroundColor: customSnap.fabric_color_hex }}
                            />
                            {locale === 'en' ? customSnap.fabric_color_en : customSnap.fabric_color_bn} ·{' '}
                            {customSnap.fabric_width_in}" {t(locale, 'পানা', 'width')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="text-xs font-semibold text-forest inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          {t(locale, 'সম্পাদনা', 'Edit')}
                        </button>
                      </div>

                      <div className="p-4 flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs text-ink-muted">{t(locale, 'পোশাক ও ডিজাইন', 'Garment & Design')}</p>
                          <p className="text-sm font-semibold text-ink mt-0.5">
                            {locale === 'en' ? customSnap.garment_name_en : customSnap.garment_name_bn} × {qty}
                          </p>
                          <ul className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-ink-muted">
                            {customSnap.selected_options.map((o) => (
                              <li key={o.option_id}>
                                <span className="font-medium text-ink">
                                  {locale === 'en' ? o.label_en : o.label_bn}:
                                </span>{' '}
                                {locale === 'en' ? o.value_label_en : o.value_label_bn}
                                {o.extra_price_bdt > 0 && ` (+${formatMoneyLocale(o.extra_price_bdt, locale)})`}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep(4)}
                          className="text-xs font-semibold text-forest inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          {t(locale, 'সম্পাদনা', 'Edit')}
                        </button>
                      </div>

                      <div className="p-4 flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs text-ink-muted">
                            {t(locale, `মাপ (${unit})`, `Measurements (${unit})`)}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-2">
                            {Object.entries(customSnap.measurements_in).map(([k, v]) => (
                              <span
                                key={k}
                                className="px-2.5 py-1 rounded-[6px] bg-ivory border border-line text-xs font-medium tabular-nums"
                              >
                                {k}: {fmtNum(v, unit)} {unit}
                              </span>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep(5)}
                          className="text-xs font-semibold text-forest inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          {t(locale, 'সম্পাদনা', 'Edit')}
                        </button>
                      </div>
                    </div>

                    <div className="rounded-[14px] border border-gold-border bg-forest-soft/35 p-4 text-xs text-ink-muted flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {t(
                          locale,
                          `প্রয়োজনীয় আনুমানিক কাপড়: ${customSnap.required_yards} গজ (এডিটেবল ব্যবসায়িক নিয়ম — কাটিংয়ের আগে মাস্টার নিশ্চিত করবেন)।`,
                          `Estimated fabric required: ${customSnap.required_yards} yards (configurable demo rule — verified by master cutter prior to cutting).`,
                        )}
                      </span>
                    </div>
                  </div>
                ) : null}
              </section>
            )}

            {/* Step Navigation Footer */}
            <div className="pt-4 border-t border-line flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="min-h-[48px] px-5 rounded-[10px] border border-line bg-ivory-surface text-ink text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                {t(locale, 'পূর্ববর্তী ধাপ', 'Back')}
              </button>

              {step < 6 ? (
                <button
                  type="button"
                  disabled={!canAdvance}
                  onClick={() => setStep((s) => Math.min(6, s + 1))}
                  className="min-h-[48px] px-6 rounded-[10px] bg-forest hover:bg-forest-hover text-ivory text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {t(locale, 'পরবর্তী ধাপ', 'Continue')}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canAdvance || quoting}
                  onClick={handleProceedToCheckout}
                  className="min-h-[48px] px-6 rounded-[10px] bg-midnight hover:bg-forest text-ivory text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-45 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-gold-light" aria-hidden="true" />
                  {t(locale, 'সরাসরি চেকআউটে যান', 'Proceed to Checkout')}
                </button>
              )}
            </div>
          </div>

          {/* Sticky Price & Selection Summary */}
          <aside className="lg:col-span-4 lg:sticky lg:top-[150px] space-y-4">
            <div className="rounded-[16px] border border-gold-border/60 bg-ivory-surface shadow-[var(--shadow-card)] overflow-hidden">
              <div className="bg-midnight text-ivory px-5 py-4">
                <p className="text-[11px] uppercase tracking-[0.16em] text-gold-light font-semibold">
                  {t(locale, 'লাইভ অর্ডার সারাংশ', 'LIVE SUMMARY')}
                </p>
                <h3 className="font-serif text-lg font-semibold mt-0.5">
                  {selectedGarment
                    ? locale === 'en'
                      ? selectedGarment.name_en
                      : selectedGarment.name_bn
                    : t(locale, 'আপনার কাস্টম পোশাক', 'Your Bespoke Garment')}
                </h3>
              </div>

              <div className="p-5 space-y-3 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">{t(locale, 'দেশ', 'Country')}</span>
                  <span className="font-medium text-ink text-right">
                    {selectedCountry
                      ? locale === 'en'
                        ? selectedCountry.name_en
                        : selectedCountry.name_bn
                      : '—'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-muted">{t(locale, 'কাপড়', 'Fabric')}</span>
                  <span className="font-medium text-ink text-right line-clamp-1">
                    {selectedFabric
                      ? locale === 'en'
                        ? selectedFabric.name_en
                        : selectedFabric.name_bn
                      : '—'}
                  </span>
                </div>
                {selectedFabricVariant && (
                  <div className="flex justify-between gap-2 items-center">
                    <span className="text-ink-muted">{t(locale, 'রঙ', 'Shade')}</span>
                    <span className="font-medium text-ink inline-flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full border border-ink/20"
                        style={{ backgroundColor: selectedFabricVariant.hex }}
                      />
                      {locale === 'en'
                        ? selectedFabricVariant.color_name_en
                        : selectedFabricVariant.color_name_bn}
                    </span>
                  </div>
                )}

                <div className="border-t border-line pt-3 space-y-2 tabular-nums">
                  {quote && customSnap ? (
                    <>
                      <div className="flex justify-between text-xs">
                        <span className="text-ink-muted">
                          {t(locale, `কাপড় (${customSnap.required_yards} গজ)`, `Fabric (${customSnap.required_yards} yd)`)}
                        </span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(customSnap.fabric_cost_bdt * qty, locale)}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-ink-muted">{t(locale, 'টেইলারিং মজুরি', 'Tailoring Charge')}</span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(customSnap.tailoring_charge_bdt * qty, locale)}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-ink-muted">{t(locale, 'ডিজাইন অতিরিক্ত', 'Customization')}</span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(customSnap.customization_cost_bdt * qty, locale)}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-ink-muted">{t(locale, 'ডেলিভারি (আনুমানিক)', 'Delivery')}</span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(quote.delivery_fee_bdt, locale)}
                        </span>
                      </div>
                      <div className="border-t border-line pt-3 flex justify-between items-baseline">
                        <span className="font-semibold text-ink">{t(locale, 'মোট (যাচাইকৃত)', 'Verified Total')}</span>
                        <span className="text-xl font-bold text-forest">
                          {formatMoneyLocale(quote.total_bdt, locale)}
                        </span>
                      </div>
                    </>
                  ) : estimatePreview ? (
                    <>
                      <div className="flex justify-between text-xs">
                        <span className="text-ink-muted">
                          {t(locale, `কাপড় (~${estimatePreview.yards} গজ)`, `Fabric (~${estimatePreview.yards} yd)`)}
                        </span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(estimatePreview.fabricCost * qty, locale)}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-ink-muted">{t(locale, 'টেইলারিং মজুরি', 'Tailoring Charge')}</span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(estimatePreview.baseTailoring * qty, locale)}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-ink-muted">{t(locale, 'ডিজাইন অতিরিক্ত', 'Customization')}</span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(estimatePreview.extras * qty, locale)}
                        </span>
                      </div>
                      <div className="border-t border-line pt-3 flex justify-between items-baseline">
                        <span className="font-semibold text-ink">{t(locale, 'আনুমানিক মোট', 'Estimated Total')}</span>
                        <span className="text-xl font-bold text-forest">
                          {formatMoneyLocale(estimatePreview.lineTotal, locale)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-ink-muted py-2">
                      {t(
                        locale,
                        'দেশ, কাপড় ও পোশাক বেছে নিলে এখানে তাৎক্ষণিক মূল্য দেখাবে।',
                        'Select country, fabric, and garment to view live pricing breakdown.',
                      )}
                    </p>
                  )}
                </div>

                <p className="text-[11px] text-ink-muted leading-snug pt-1">
                  {t(
                    locale,
                    'পেমেন্ট সিমুলেশন • বাস্তব লেনদেন নয়। চূড়ান্ত মূল্য অর্ডার নিশ্চিতের সময় সার্ভার যাচাই করে।',
                    'Demo pricing • Final totals are calculated server-side at checkout.',
                  )}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Texture Zoom Modal */}
      {zoomFabric && (
        <div
          className="fixed inset-0 z-50 bg-midnight/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomFabric(null)}
        >
          <div
            className="relative max-w-3xl w-full rounded-[16px] bg-ivory-surface overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomFabric(null)}
              aria-label={t(locale, 'বন্ধ করুন', 'Close')}
              className="absolute right-3 top-3 w-10 h-10 rounded-[10px] bg-ivory text-ink inline-flex items-center justify-center cursor-pointer shadow"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            <img src={zoomFabric.url} alt={zoomFabric.title} className="w-full max-h-[65vh] object-cover" />
            <div className="p-4 border-t border-line">
              <h3 className="font-serif text-lg font-semibold text-ink">{zoomFabric.title}</h3>
              <p className="text-sm text-ink-muted mt-0.5">{zoomFabric.note}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
