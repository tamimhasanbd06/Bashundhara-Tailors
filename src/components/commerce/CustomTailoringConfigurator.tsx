'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Edit3,
  Globe2,
  Maximize2,
  RotateCcw,
  Scissors,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CommerceQuoteResponse,
  CtConsumptionRule,
  CtDesignCompatRule,
  CtDesignOption,
  CtDesignValue,
  CtFabric,
  CtFabricCountry,
  CtFabricGarmentCompat,
  CtFabricVariant,
  CtGarmentType,
  CtMeasurementProfile,
  CtMeasurementTemplate,
  CtSettings,
  CtTailoringCharge,
  MeasurementMethod,
  MeasurementUnit,
} from '../../domain/commerce';
import {
  clearCustomTailoringDraft,
  getCustomTailoringDraft,
  saveCustomTailoringDraft,
  setDirectCheckout,
} from '../../services/commerceClient';
import { formatInchesForUnit } from '../../services/measurementUnits';
import { toBnDigits } from '../../domain/format';
import { formatMoneyLocale, t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { CustomMeasurementsStep } from './CustomMeasurementsStep';
import { DesignOptionIllustration } from './DesignOptionIllustration';
import { GarmentVisualPreview } from './GarmentVisualPreview';
import { ShareButton } from '../seo/ShareButton';

interface CatalogPayload {
  countries: Array<CtFabricCountry & { fabric_count: number }>;
  fabrics: Array<CtFabric & { variants: CtFabricVariant[]; compatible_garment_ids: string[] }>;
  garments: CtGarmentType[];
  compat: CtFabricGarmentCompat[];
  options: CtDesignOption[];
  values: CtDesignValue[];
  compat_rules?: CtDesignCompatRule[];
  settings?: CtSettings;
  templates: CtMeasurementTemplate[];
  rules: CtConsumptionRule[];
  charges: CtTailoringCharge[];
}

const STEPS = [
  { num: 1, bn: 'দেশ', en: 'Origin' },
  { num: 2, bn: 'কাপড়', en: 'Fabric' },
  { num: 3, bn: 'পোশাক', en: 'Garment' },
  { num: 4, bn: 'ডিজাইন', en: 'Design' },
  { num: 5, bn: 'মাপ', en: 'Fit' },
  { num: 6, bn: 'রিভিউ', en: 'Review' },
  { num: 7, bn: 'চেকআউট', en: 'Checkout' },
] as const;

export function CustomTailoringConfigurator() {
  const { locale, navigate, session, showToast } = useApp();
  const [catalog, setCatalog] = useState<CatalogPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ bn: string; en: string } | null>(null);

  const [step, setStep] = useState(1);
  const [countryId, setCountryId] = useState('');
  const [fabricId, setFabricId] = useState('');
  const [fabricVariantId, setFabricVariantId] = useState('');
  const [garmentId, setGarmentId] = useState('');
  const [optionSelections, setOptionSelections] = useState<Record<string, string>>({});
  const [measurementMethod, setMeasurementMethod] = useState<MeasurementMethod>('new');
  const [unit, setUnit] = useState<MeasurementUnit>('in');
  const [measurementsIn, setMeasurementsIn] = useState<Record<string, number>>({});
  const [measurementProfileId, setMeasurementProfileId] = useState<string | undefined>(undefined);
  const [measurementConfirmed, setMeasurementConfirmed] = useState(false);
  const [qty, setQty] = useState(1);
  const [invalidationNotice, setInvalidationNotice] = useState<string | null>(null);
  const [draftRestoredBanner, setDraftRestoredBanner] = useState(false);

  const [savedProfiles, setSavedProfiles] = useState<CtMeasurementProfile[]>([]);
  const [zoomFabric, setZoomFabric] = useState<{ url: string; title: string; note: string } | null>(null);
  const [quote, setQuote] = useState<CommerceQuoteResponse | null>(null);
  const [quoteError, setQuoteError] = useState<{ bn: string; en: string } | string | null>(null);
  const [quoting, setQuoting] = useState(false);
  const initializedRef = useRef(false);

  // Load catalog + restore draft strictly once (never reset on BN <-> EN switch)
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/commerce/custom-tailoring', { cache: 'no-store' });
        if (!res.ok) throw new Error('load failed');
        const data = (await res.json()) as CatalogPayload;
        if (!active) return;
        setCatalog(data);

        const urlParams =
          typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
        const qpCountry = urlParams?.get('country')?.trim() || '';
        const qpFabric = urlParams?.get('fabric')?.trim() || '';
        const qpColor = urlParams?.get('color')?.trim() || '';
        const qpStep = Number(urlParams?.get('step') || '');

        let preselected = false;
        if (qpFabric) {
          const matchedFabric = data.fabrics.find(
            (f) =>
              f.id.toLowerCase() === qpFabric.toLowerCase() ||
              f.code.toLowerCase() === qpFabric.toLowerCase(),
          );
          if (matchedFabric) {
            const matchedCountry =
              data.countries.find((c) => c.id === matchedFabric.country_id) ??
              (qpCountry ? data.countries.find((c) => c.id === qpCountry) : undefined);
            if (matchedCountry) {
              setCountryId(matchedCountry.id);
              setFabricId(matchedFabric.id);
              const matchedVar =
                (qpColor
                  ? matchedFabric.variants.find(
                      (v) => v.id.toLowerCase() === qpColor.toLowerCase() || v.sku.toLowerCase() === qpColor.toLowerCase(),
                    )
                  : undefined) ?? matchedFabric.variants[0];
              if (matchedVar) setFabricVariantId(matchedVar.id);
              setStep(Number.isFinite(qpStep) && qpStep >= 1 && qpStep <= 6 ? Math.floor(qpStep) : 3);
              preselected = true;
            }
          }
        }

        if (!preselected) {
          const draft = getCustomTailoringDraft();
          if (draft && draft.country_id) {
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
                  const tpl = data.templates.find((tp) => tp.garment_type_id === draft.garment_type_id);
                  if (draft.measurements_in && Object.keys(draft.measurements_in).length > 0) {
                    setMeasurementsIn(draft.measurements_in);
                  } else if (tpl) {
                    const defaults: Record<string, number> = {};
                    for (const f of tpl.fields) defaults[f.key] = f.default_in;
                    setMeasurementsIn(defaults);
                  }
                  setMeasurementProfileId(draft.measurement_profile_id);
                  const showroomOk = data.settings?.showroom_measurement_enabled ?? true;
                  if (draft.measurement_method === 'showroom' && showroomOk) {
                    setMeasurementMethod('showroom');
                  } else if (draft.measurement_method === 'profile') {
                    setMeasurementMethod('profile');
                  } else {
                    setMeasurementMethod('new');
                  }
                  setMeasurementConfirmed(Boolean(draft.measurement_confirmed));
                }
              }
              setDraftRestoredBanner(true);
            }
            setUnit(draft.measurement_unit === 'cm' ? 'cm' : 'in');
            setQty(Math.max(1, Math.min(10, draft.qty || 1)));
            setStep(Math.max(1, Math.min(6, draft.step || 1)));
          }
        }
      } catch {
        if (!active) return;
        setError({
          bn: 'কাস্টম টেইলারিং তথ্য লোড করা যায়নি।',
          en: 'Failed to load custom tailoring catalog.',
        });
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  // Persist non-sensitive selections in localStorage; measurements stay in sessionStorage only
  useEffect(() => {
    if (!catalog) return;
    saveCustomTailoringDraft({
      step,
      country_id: countryId,
      fabric_id: fabricId,
      fabric_variant_id: fabricVariantId,
      garment_type_id: garmentId,
      option_selections: optionSelections,
      measurement_method: measurementMethod,
      measurement_unit: unit,
      measurements_in: measurementsIn,
      measurement_profile_id: measurementProfileId,
      measurement_confirmed: measurementConfirmed,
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
    measurementMethod,
    unit,
    measurementsIn,
    measurementProfileId,
    measurementConfirmed,
    qty,
  ]);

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
    void refreshProfiles();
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
  const garmentCompatRules = useMemo(
    () => (catalog?.compat_rules ?? []).filter((r) => r.is_active && r.garment_type_id === garmentId),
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

  // Compute set of incompatible option value IDs based on current selections
  const getIncompatibleValueReasons = useCallback(
    (selections: Record<string, string>) => {
      const blocked = new Map<string, CtDesignCompatRule>();
      const chosenIds = new Set(Object.values(selections).filter(Boolean));
      for (const rule of garmentCompatRules) {
        if (chosenIds.has(rule.source_value_id)) {
          blocked.set(rule.incompatible_value_id, rule);
        }
        if (chosenIds.has(rule.incompatible_value_id)) {
          blocked.set(rule.source_value_id, rule);
        }
      }
      return blocked;
    },
    [garmentCompatRules],
  );

  const handleSelectOptionValue = (optId: string, valId: string) => {
    if (!catalog) return;
    const next: Record<string, string> = { ...optionSelections, [optId]: valId };
    let clearedLabel: string | null = null;

    // Auto-clear any incompatible downstream option & fall back to a compatible default
    for (const rule of garmentCompatRules) {
      let conflictValId: string | null = null;
      if (rule.source_value_id === valId) conflictValId = rule.incompatible_value_id;
      else if (rule.incompatible_value_id === valId) conflictValId = rule.source_value_id;
      if (!conflictValId) continue;

      const conflictOptEntry = Object.entries(next).find(
        ([k, v]) => k !== optId && v === conflictValId,
      );
      if (conflictOptEntry) {
        const [conflictOptId] = conflictOptEntry;
        const candidates = catalog.values.filter(
          (v) => v.option_id === conflictOptId && v.id !== conflictValId,
        );
        const fallback = candidates.find((c) => c.is_default) ?? candidates[0];
        if (fallback) {
          next[conflictOptId] = fallback.id;
        } else {
          delete next[conflictOptId];
        }
        clearedLabel = locale === 'en' ? rule.reason_en : rule.reason_bn;
      }
    }

    setOptionSelections(next);
    setInvalidationNotice(clearedLabel);
    setQuote(null);
  };

  const blockedValueMap = useMemo(
    () => getIncompatibleValueReasons(optionSelections),
    [getIncompatibleValueReasons, optionSelections],
  );

  // Selected option objects for live preview & summary
  const selectedOptionDetails = useMemo(() => {
    if (!catalog) return [];
    const list: Array<{
      option_id: string;
      group_key: string;
      label_bn: string;
      label_en: string;
      value_id: string;
      code: string;
      value_bn: string;
      value_en: string;
      extra_price_bdt: number;
      swatchHex?: string;
    }> = [];
    for (const opt of garmentOptions) {
      const vid = optionSelections[opt.id];
      const val = catalog.values.find((v) => v.id === vid);
      if (!val) continue;
      list.push({
        option_id: opt.id,
        group_key: opt.group_key,
        label_bn: opt.label_bn,
        label_en: opt.label_en,
        value_id: val.id,
        code: val.code,
        value_bn: val.label_bn,
        value_en: val.label_en,
        extra_price_bdt: val.extra_price_bdt,
        swatchHex: val.preview_swatch_hex,
      });
    }
    return list;
  }, [catalog, garmentOptions, optionSelections]);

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

      const tpl = catalog.templates.find((tp) => tp.garment_type_id === gId);
      const nextMeas: Record<string, number> = {};
      if (tpl) {
        for (const f of tpl.fields) {
          nextMeas[f.key] = f.default_in;
        }
      }
      setMeasurementsIn(nextMeas);
      setMeasurementProfileId(undefined);
      setMeasurementConfirmed(measurementMethod === 'showroom');
    },
    [catalog, measurementMethod],
  );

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
    setMeasurementConfirmed(false);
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
        setMeasurementConfirmed(false);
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

  const handleResetDraft = () => {
    clearCustomTailoringDraft();
    setStep(1);
    setCountryId('');
    setFabricId('');
    setFabricVariantId('');
    setGarmentId('');
    setOptionSelections({});
    setMeasurementsIn({});
    setMeasurementMethod('new');
    setMeasurementProfileId(undefined);
    setMeasurementConfirmed(false);
    setQty(1);
    setQuote(null);
    setInvalidationNotice(null);
    setDraftRestoredBanner(false);
    showToast(t(locale, 'ড্রাফট পরিষ্কার করা হয়েছে।', 'Configuration draft cleared.'));
  };

  // Client preview estimate (labeled clearly as Estimate until server verifies)
  const estimatePreview = useMemo(() => {
    if (!selectedFabric || !selectedGarment || !currentRule || !currentCharge) return null;
    const widthFactor = Math.max(
      0.75,
      Math.min(1.35, currentRule.reference_width_in / Math.max(28, selectedFabric.width_in)),
    );
    const lenVal = Number(
      measurementMethod === 'showroom'
        ? currentRule.reference_length_in
        : (measurementsIn[currentRule.length_key] ?? currentRule.reference_length_in),
    );
    const chestVal = Number(
      measurementMethod === 'showroom'
        ? currentRule.reference_chest_in
        : (measurementsIn[currentRule.chest_key] ?? currentRule.reference_chest_in),
    );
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
    const extras = selectedOptionDetails.reduce((sum, o) => sum + o.extra_price_bdt, 0);
    const baseTailoring = Math.round(currentCharge.base_charge_bdt);
    const unitTotal = fabricCost + baseTailoring + extras;
    const subtotal = unitTotal * qty;
    const deliveryEst = subtotal >= 12000 ? 0 : 80;
    return {
      yards: Number(yards.toFixed(2)),
      fabricCost,
      baseTailoring,
      extras,
      subtotal,
      deliveryEst,
      estimatedTotal: subtotal + deliveryEst,
    };
  }, [
    selectedFabric,
    selectedGarment,
    currentRule,
    currentCharge,
    measurementMethod,
    measurementsIn,
    selectedOptionDetails,
    qty,
  ]);

  // Authoritative server quote when entering Step 6 (Review)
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
            measurement_method: measurementMethod,
            measurement_unit: unit,
            measurements_in: measurementMethod === 'showroom' ? {} : measurementsIn,
            measurement_profile_id: measurementMethod === 'showroom' ? undefined : measurementProfileId,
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
      setQuoteError({
        bn: 'হিসাব আনতে সমস্যা হয়েছে।',
        en: 'Unable to fetch price quote.',
      });
    } finally {
      setQuoting(false);
    }
  }, [
    countryId,
    fabricId,
    fabricVariantId,
    garmentId,
    optionSelections,
    measurementMethod,
    unit,
    measurementsIn,
    measurementProfileId,
    qty,
  ]);

  useEffect(() => {
    if (step === 6) {
      void fetchServerQuote();
    }
  }, [step, fetchServerQuote]);

  const measurementValidationErrors = useMemo(() => {
    if (measurementMethod === 'showroom') return [];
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
  }, [currentTemplate, measurementsIn, measurementMethod, locale]);

  const canAdvance = useMemo(() => {
    if (step === 1) return Boolean(countryId);
    if (step === 2) return Boolean(fabricId && fabricVariantId);
    if (step === 3) return Boolean(garmentId);
    if (step === 4) {
      return garmentOptions.every((o) => !o.required || Boolean(optionSelections[o.id]));
    }
    if (step === 5) {
      if (measurementMethod === 'showroom') {
        return Boolean(catalog?.settings?.showroom_measurement_enabled ?? true);
      }
      return measurementValidationErrors.length === 0 && measurementConfirmed;
    }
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
    measurementMethod,
    measurementValidationErrors,
    measurementConfirmed,
    catalog,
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
        measurement_method: measurementMethod,
        measurement_unit: unit,
        measurements_in: measurementMethod === 'showroom' ? {} : measurementsIn,
        measurement_profile_id: measurementMethod === 'showroom' ? undefined : measurementProfileId,
        qty,
      },
    });
    navigate('/commerce-checkout');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory" aria-busy="true">
        <div className="bg-midnight-forest h-[220px] sm:h-[250px] w-full animate-pulse opacity-90" />
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
          <div className="h-12 w-full max-w-2xl rounded-[12px] bg-sand/60 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 xl:col-span-8 min-h-[540px] rounded-[16px] bg-sand/50 animate-pulse" />
            <div className="md:col-span-5 xl:col-span-4 min-h-[420px] rounded-[16px] bg-sand/50 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !catalog) {
    return (
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-20 text-center">
        <p className="text-base text-red-800 font-medium">
          {error ? (locale === 'en' ? error.en : error.bn) : null}
        </p>
      </div>
    );
  }

  const garmentProfiles = savedProfiles.filter((p) => p.garment_type_id === garmentId);
  const customSnap = quote?.items[0]?.custom_snapshot;
  const priceIsEstimate =
    measurementMethod === 'showroom' || Boolean(customSnap?.price_is_estimate) || !quote;

  const measurementMethodLabel =
    measurementMethod === 'showroom'
      ? t(locale, 'শোরুম (মাপ অপেক্ষমাণ)', 'Showroom (Pending)')
      : measurementMethod === 'profile'
        ? t(locale, 'সংরক্ষিত প্রোফাইল', 'Saved Profile')
        : t(locale, 'নতুন মাপ', 'New Measurements');

  return (
    <div className="bg-ivory min-h-[80vh] pb-24 lg:pb-20">
      {/* Header Band (hidden on <sm so Screen 03 opens directly on the gold step bar) */}
      <section className="hidden sm:block bg-midnight text-ivory border-b border-gold-border/35">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-7 xl:py-12">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-gold-light inline-flex items-center gap-2 mb-2 xl:mb-3">
            <Scissors className="w-3.5 h-3.5" aria-hidden="true" />
            {t(locale, '৭ ধাপে ভিজ্যুয়াল কাস্টম টেইলারিং', '7-STEP VISUAL BESPOKE ATELIER')}
          </p>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 xl:gap-4">
            <div className="max-w-2xl">
              <h1 className="font-serif text-3xl md:text-3xl xl:text-5xl font-semibold text-ivory leading-tight">
                {t(
                  locale,
                  'নিজের পছন্দে ও মাপে পোশাক তৈরি করুন',
                  'Craft Your Custom Tailored Garment',
                )}
              </h1>
              <p className="mt-2 xl:mt-3 text-sm xl:text-base text-ivory/80 leading-relaxed">
                {t(
                  locale,
                  'কাপড়ের দেশ, রঙ, ডিজাইন অপশন ও ব্যক্তিগত মাপ বা শোরুম মাপ — প্রতিটি পরিবর্তন সাথে সাথেই লাইভ স্কেচ ও সারাংশে আপডেট হয়।',
                  'Choose origin fabric, shade, illustrated tailoring options, and fit method with live configuration sketch and authoritative server pricing.',
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {countryId && (
                <button
                  type="button"
                  onClick={handleResetDraft}
                  className="min-h-[44px] px-4 rounded-[10px] border border-ivory/30 text-ivory/90 hover:border-ivory text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  {t(locale, 'নতুন শুরু', 'Reset Draft')}
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/readymade')}
                className="min-h-[44px] px-5 rounded-[10px] border border-gold-light/60 text-gold-light hover:bg-gold-light hover:text-midnight text-sm font-semibold transition-colors cursor-pointer"
              >
                {t(locale, 'রেডিমেড পোশাক দেখুন', 'Browse Readymade')}
              </button>
              <ShareButton
                title={t(locale, 'কাস্টম টেইলারিং — বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স', 'Custom Tailoring — Bashundhara Fabrics & Tailors')}
                text={t(
                  locale,
                  '৭ ধাপে কাপড়, ডিজাইন ও মাপ দিয়ে নিজের পোশাক তৈরি করুন।',
                  'Configure fabric, design options, and measurements in 7 steps.',
                )}
                path="/custom-tailoring"
                className="!bg-ivory/10 !border-gold-light/50 !text-ivory hover:!bg-gold-light hover:!text-midnight"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Progress Stepper — compact Screen 03 gold bar on mobile (<sm), full stepper on sm+ */}
      <div className="bg-ivory-surface border-b border-line sticky top-[56px] md:top-[60px] xl:top-[var(--header-height)] z-30">
        <div className="sm:hidden px-3.5 py-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#103d30] tabular-nums">
              {t(locale, `ধাপ ${toBnDigits(step)}/৭`, `Step ${step}/7`)} ·{' '}
              {locale === 'en' ? STEPS[step - 1]?.en : STEPS[step - 1]?.bn}
            </span>
            <span className="text-[#5f625b] font-medium tabular-nums">
              {locale === 'en'
                ? `${Math.round((step / 7) * 100)}%`
                : `${toBnDigits(Math.round((step / 7) * 100))}%`}
            </span>
          </div>
          <div className="h-[3px] w-full rounded-full bg-[#e4d8c5] overflow-hidden" aria-hidden="true">
            <div
              className="h-full bg-[#b8924a] rounded-full transition-all duration-300"
              style={{ width: `${Math.round((step / 7) * 100)}%` }}
            />
          </div>
        </div>
        <div className="hidden sm:block max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-2.5 overflow-x-auto">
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
                (s.num === 6 &&
                  Boolean(
                    garmentId &&
                      (measurementMethod === 'showroom' ||
                        (measurementValidationErrors.length === 0 && measurementConfirmed)),
                  ));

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
                    className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[999px] text-xs font-semibold transition-colors whitespace-nowrap ${
                      isCurrent
                        ? 'bg-forest text-ivory cursor-pointer'
                        : isDone
                          ? 'bg-forest-soft text-forest border border-forest/30 cursor-pointer'
                          : clickable
                            ? 'bg-ivory text-ink-muted border border-line hover:border-forest cursor-pointer'
                            : 'bg-ivory/75 text-ink-muted border border-line/80 cursor-not-allowed opacity-90'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-xs font-bold ${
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
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 pt-7">
        {draftRestoredBanner && (
          <div className="mb-5 rounded-[12px] border border-gold-border/70 bg-ivory-surface px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-ink-muted">
            <span>
              {t(
                locale,
                'আপনার পূর্ববর্তী ড্রাফট পুনরুদ্ধার করা হয়েছে। ব্যক্তিগত মাপ কেবল এই ট্যাব সেশনে সংরক্ষিত থাকে।',
                'Previous configuration draft restored. Entered measurements stay strictly in this tab session.',
              )}
            </span>
            <button
              type="button"
              onClick={() => setDraftRestoredBanner(false)}
              className="text-ink hover:text-forest cursor-pointer"
              aria-label={t(locale, 'বন্ধ করুন', 'Dismiss')}
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {invalidationNotice && (
          <div className="mb-5 rounded-[12px] border border-amber-300 bg-amber-50 px-4 py-3 flex items-start gap-2.5 text-sm text-amber-950">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{invalidationNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-7 xl:gap-8 items-start">
          {/* Active Step Panel */}
          <div key={step} className="md:order-2 xl:order-1 md:col-span-7 xl:col-span-8 space-y-6 bt-fade-in">
            {/* STEP 1: COUNTRY */}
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
                        <div className="relative h-36 sm:h-44 w-full overflow-hidden bg-forest-soft/30">
                          <img
                            src={
                              c.hero_image ||
                              catalog.fabrics.find((f) => f.country_id === c.id)?.image_url ||
                              '/assets/fabrics/25-editorial-jamdani-emerald.jpg'
                            }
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
                              <p className="text-xs uppercase tracking-wider text-gold-light font-semibold inline-flex items-center gap-1">
                                <Globe2 className="w-3 h-3" aria-hidden="true" />
                                {c.code}
                              </p>
                              <h3 className="font-serif text-xl font-semibold">
                                {locale === 'en' ? c.name_en : c.name_bn}
                              </h3>
                            </div>
                            <span className="px-2.5 py-1 rounded-[6px] text-xs font-semibold bg-ivory/90 text-midnight tabular-nums">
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
                          <p className="mt-auto pt-3 text-xs font-semibold text-gold-dark">
                            {locale === 'en' ? c.specialty_en : c.specialty_bn}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* STEP 2: FABRIC */}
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
                                <p className="text-xs font-mono text-ink-muted">{fab.code}</p>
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
                              <span>
                                {locale === 'en' ? `${fab.gsm} GSM` : `${toBnDigits(fab.gsm)} GSM`}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {t(locale, `পানা: ${toBnDigits(fab.width_in)}"`, `Width: ${fab.width_in}"`)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-forest">
                                {t(locale, `মজুত: ${toBnDigits(fab.stock_yards)} গজ`, `Stock: ${fab.stock_yards} yd`)}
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

            {/* STEP 3: GARMENT */}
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

                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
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
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-[6px] text-xs font-semibold bg-gold text-midnight">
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

            {/* STEP 4: VISUAL DESIGN CUSTOMIZATION */}
            {step === 4 && (
              <section className="space-y-6">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                    {t(locale, 'ধাপ ৪ • ভিজ্যুয়াল ডিজাইন কাস্টমাইজ করুন', 'Step 4 • Visual Design Customization')}
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {t(
                      locale,
                      `${selectedGarment?.name_bn ?? ''}-এর জন্য প্রতিটি নকশা চিত্রসহ বেছে নিন। অসামঞ্জস্যপূর্ণ অপশনগুলো স্বয়ংক্রিয়ভাবে লুকানো হয়।`,
                      `Customize your ${selectedGarment?.name_en ?? 'garment'} using illustrated option cards. Incompatible options are dynamically hidden.`,
                    )}
                  </p>
                </div>

                {/* Mobile Inline Preview */}
                <div className="md:hidden">
                  <GarmentVisualPreview
                    garmentSlug={selectedGarment?.slug}
                    garmentName={locale === 'en' ? selectedGarment?.name_en : selectedGarment?.name_bn}
                    fabricHex={selectedFabricVariant?.hex}
                    fabricName={locale === 'en' ? selectedFabricVariant?.color_name_en : selectedFabricVariant?.color_name_bn}
                    fabricCode={selectedFabric?.code}
                    selectedOptions={selectedOptionDetails}
                    locale={locale}
                  />
                </div>

                {garmentOptions.map((opt) => {
                  const allVals = catalog.values.filter((v) => v.option_id === opt.id);
                  const chosen = optionSelections[opt.id];
                  const compatibleVals = allVals.filter(
                    (val) => val.id === chosen || !blockedValueMap.has(val.id),
                  );
                  const hiddenCount = allVals.length - compatibleVals.length;

                  return (
                    <div
                      key={opt.id}
                      className="rounded-[14px] border border-line bg-ivory-surface p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-ink">
                          {locale === 'en' ? opt.label_en : opt.label_bn}
                        </h3>
                        <p className="text-xs text-ink-muted">
                          {opt.required ? t(locale, 'আবশ্যক', 'Required') : t(locale, 'ঐচ্ছিক', 'Optional')}
                          {hiddenCount > 0 && (
                            <>
                              {' · '}
                              <span className="text-amber-800">
                                {t(
                                  locale,
                                  `${hiddenCount}টি অসামঞ্জস্যপূর্ণ অপশন লুকানো`,
                                  `${hiddenCount} incompatible hidden`,
                                )}
                              </span>
                            </>
                          )}
                        </p>
                      </div>

                      <div
                        className={`grid gap-2 sm:gap-3 ${
                          compatibleVals.length >= 3
                            ? 'grid-cols-2 min-[375px]:grid-cols-3'
                            : 'grid-cols-2 sm:grid-cols-3'
                        }`}
                      >
                        {compatibleVals.map((val) => {
                          const active = chosen === val.id;
                          return (
                            <button
                              key={val.id}
                              type="button"
                              onClick={() => handleSelectOptionValue(opt.id, val.id)}
                              className={`relative h-full text-left p-2.5 sm:p-3 rounded-[11px] sm:rounded-[12px] border transition-all cursor-pointer flex flex-col gap-1.5 sm:gap-2 ${
                                active
                                  ? 'border-forest bg-forest-soft/55 ring-2 ring-forest/30 shadow-[var(--shadow-card)]'
                                  : 'border-line bg-ivory hover:border-gold-border'
                              }`}
                            >
                              {active && (
                                <span className="absolute top-1.5 right-1.5 w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-full bg-forest text-ivory inline-flex items-center justify-center shrink-0 shadow-sm z-10">
                                  <Check className="w-3 h-3" aria-hidden="true" />
                                </span>
                              )}
                              <DesignOptionIllustration
                                groupKey={opt.group_key}
                                code={val.code}
                                swatchHex={val.preview_swatch_hex}
                                active={active}
                              />
                              <div className="flex items-start justify-between gap-1">
                                <span className="text-[11.5px] sm:text-sm font-semibold text-ink leading-tight sm:leading-snug">
                                  {locale === 'en' ? val.label_en : val.label_bn}
                                </span>
                              </div>
                              <p className="hidden sm:block text-xs text-ink-muted leading-snug">
                                {locale === 'en' ? val.description_en : val.description_bn}
                              </p>
                              <div className="mt-auto pt-2 border-t border-line/45 flex flex-wrap items-center justify-between gap-x-2.5 gap-y-0.5 text-[11px] sm:text-xs tabular-nums">
                                <span className="font-semibold text-forest whitespace-nowrap shrink-0">
                                  {val.extra_price_bdt > 0
                                    ? `+${formatMoneyLocale(val.extra_price_bdt, locale)}`
                                    : t(locale, 'অন্তর্ভুক্ত', 'Included')}
                                </span>
                                <span className="hidden sm:inline text-[11px] text-ink-muted whitespace-nowrap shrink-0">
                                  {t(locale, 'সামঞ্জস্যপূর্ণ', 'Compatible')}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </section>
            )}

            {/* STEP 5: ADVANCED MEASUREMENTS */}
            {step === 5 && currentTemplate && (
              <CustomMeasurementsStep
                locale={locale}
                template={currentTemplate}
                settings={catalog.settings}
                method={measurementMethod}
                onMethodChange={(m) => {
                  setMeasurementMethod(m);
                  setQuote(null);
                }}
                unit={unit}
                onUnitChange={setUnit}
                measurementsIn={measurementsIn}
                onMeasurementsChange={(next) => {
                  setMeasurementsIn(next);
                  setQuote(null);
                }}
                measurementProfileId={measurementProfileId}
                onSelectProfileId={setMeasurementProfileId}
                savedProfiles={garmentProfiles}
                onRefreshProfiles={refreshProfiles}
                isGuest={session.role === 'guest'}
                onSignIn={() => navigate('/login/customer')}
                onOpenGuide={() => navigate('/measurement-guide')}
                qty={qty}
                onQtyChange={(q) => {
                  setQty(q);
                  setQuote(null);
                }}
                confirmed={measurementConfirmed}
                onConfirmedChange={setMeasurementConfirmed}
                validationErrors={measurementValidationErrors}
                showToast={showToast}
              />
            )}

            {/* STEP 6: REVIEW */}
            {step === 6 && (
              <section className="space-y-5">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                    {t(locale, 'ধাপ ৬ • চূড়ান্ত রিভিউ ও সার্ভার মূল্য যাচাই', 'Step 6 • Review & Server Quote')}
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {t(
                      locale,
                      'যেকোনো অংশ পরিবর্তন করতে “সম্পাদনা” চাপুন। নিচের মূল্য সরাসরি সার্ভার থেকে হিসাবকৃত।',
                      'Edit any section before checkout. Pricing and yardage are calculated server-side.',
                    )}
                  </p>
                </div>

                {quoting ? (
                  <div className="rounded-[14px] border border-line bg-ivory-surface p-10 text-center text-sm text-ink-muted">
                    {t(locale, 'সার্ভারে মূল্য ও কাপড়ের পরিমাণ হিসাব হচ্ছে…', 'Calculating server quote…')}
                  </div>
                ) : quoteError ? (
                  <div className="rounded-[14px] border border-red-200 bg-red-50 p-6 text-sm text-red-900">
                    {typeof quoteError === 'string'
                      ? quoteError
                      : locale === 'en'
                        ? quoteError.en
                        : quoteError.bn}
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
                            {t(locale, 'মাপ পদ্ধতি ও তথ্য', 'Measurement Method & Details')} ·{' '}
                            <strong className="text-ink">{measurementMethodLabel}</strong>
                          </p>
                          {customSnap.measurement_status === 'pending_showroom' ? (
                            <p className="mt-1.5 text-xs text-amber-900 leading-snug">
                              {t(
                                locale,
                                'মাদানী নগর ওয়ার্কশপে সরাসরি মাপ নেওয়ার পর কর্মী অনুমোদন করবেন।',
                                'Measurements will be recorded and approved by staff at our Madani Nagar workshop.',
                              )}
                            </p>
                          ) : (
                            <div className="mt-1.5 flex flex-wrap gap-2">
                              {Object.entries(customSnap.measurements_in).map(([k, v]) => {
                                const fieldMeta = currentTemplate?.fields.find((f) => f.key === k);
                                const fallbackLabels: Record<string, { bn: string; en: string }> = {
                                  length: { bn: 'দৈর্ঘ্য / ঝুল', en: 'Length' },
                                  chest: { bn: 'বুক', en: 'Chest' },
                                  shoulder: { bn: 'কাঁধ', en: 'Shoulder' },
                                  sleeve: { bn: 'হাতা', en: 'Sleeve' },
                                  collar: { bn: 'কলার', en: 'Collar' },
                                  neck: { bn: 'গলা', en: 'Neck' },
                                  waist: { bn: 'কোমর', en: 'Waist' },
                                  hip: { bn: 'হিপ / নিতম্ব', en: 'Hip' },
                                  thigh: { bn: 'থাই', en: 'Thigh' },
                                  knee: { bn: 'হাঁটু', en: 'Knee' },
                                  bottom: { bn: 'মুহুরি / নিচের ঘের', en: 'Bottom Opening' },
                                  hem: { bn: 'ঘের / হেম', en: 'Hem' },
                                  inseam: { bn: 'ইনসিম', en: 'Inseam' },
                                  cuff: { bn: 'কাফ', en: 'Cuff' },
                                  armhole: { bn: 'আর্মহোল', en: 'Armhole' },
                                  wrist: { bn: 'কব্জি', en: 'Wrist' },
                                };
                                const fieldLabel = fieldMeta
                                  ? locale === 'en'
                                    ? fieldMeta.label_en
                                    : fieldMeta.label_bn
                                  : fallbackLabels[k]
                                    ? locale === 'en'
                                      ? fallbackLabels[k].en
                                      : fallbackLabels[k].bn
                                    : k.replace(/_/g, ' ');
                                const formattedVal = formatInchesForUnit(v, unit);
                                const displayVal =
                                  locale === 'en'
                                    ? String(formattedVal)
                                    : String(formattedVal).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
                                const unitLabel = unit === 'cm' ? t(locale, 'সেমি', 'cm') : t(locale, 'ইঞ্চি', 'in');
                                return (
                                  <span
                                    key={k}
                                    className="px-2.5 py-1 rounded-[6px] bg-ivory border border-line text-xs font-medium tabular-nums"
                                  >
                                    {fieldLabel}: {displayVal} {unitLabel}
                                  </span>
                                );
                              })}
                            </div>
                          )}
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

                    <div
                      className={`rounded-[14px] border p-4 text-xs flex items-start gap-2 ${
                        customSnap.price_is_estimate
                          ? 'border-amber-300 bg-amber-50 text-amber-950'
                          : 'border-gold-border bg-forest-soft/35 text-ink-muted'
                      }`}
                    >
                      {customSnap.price_is_estimate ? (
                        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <span>
                        {customSnap.price_is_estimate
                          ? t(
                              locale,
                              `আনুমানিক কাপড়: ${customSnap.required_yards} গজ। শোরুমের মাপ অনুমোদনের আগ পর্যন্ত এটি আনুমানিক মূল্য এবং অর্ডারটি “মাপ অপেক্ষমাণ” অবস্থায় থাকবে।`,
                              `Estimated fabric: ${customSnap.required_yards} yd. This quote is an estimate until staff record and approve showroom measurements.`,
                            )
                          : t(
                              locale,
                              `আনুমানিক কাপড়: ${customSnap.required_yards} গজ (এডিটেবল ব্যবসায়িক নিয়ম — কাটিংয়ের আগে মাস্টার নিশ্চিত করবেন)।`,
                              `Estimated fabric required: ${customSnap.required_yards} yards (configurable demo rule — verified by master cutter prior to cutting).`,
                            )}
                      </span>
                    </div>
                  </div>
                ) : null}
              </section>
            )}

            {/* Desktop Step Navigation Footer */}
            <div className="pt-4 border-t border-line hidden sm:flex items-center justify-between gap-4">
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

          {/* Sticky Visual Preview + Live Order Summary */}
          <aside className="md:order-1 xl:order-2 md:col-span-5 xl:col-span-4 md:sticky md:top-[128px] xl:top-[136px] space-y-4">
            <div className="hidden md:block">
              <GarmentVisualPreview
                garmentSlug={selectedGarment?.slug}
                garmentName={locale === 'en' ? selectedGarment?.name_en : selectedGarment?.name_bn}
                fabricHex={selectedFabricVariant?.hex}
                fabricName={locale === 'en' ? selectedFabricVariant?.color_name_en : selectedFabricVariant?.color_name_bn}
                fabricCode={selectedFabric?.code}
                selectedOptions={selectedOptionDetails}
                locale={locale}
              />
            </div>

            <div className="rounded-[16px] border border-gold-border/60 bg-ivory-surface shadow-[var(--shadow-card)] overflow-hidden">
              <div className="bg-midnight text-ivory px-5 py-3.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-gold-light font-semibold">
                    {t(locale, 'লাইভ অর্ডার সারাংশ', 'LIVE SUMMARY')}
                  </p>
                  <h3 className="font-serif text-base font-semibold mt-0.5">
                    {selectedGarment
                      ? locale === 'en'
                        ? selectedGarment.name_en
                        : selectedGarment.name_bn
                      : t(locale, 'আপনার কাস্টম পোশাক', 'Your Bespoke Garment')}
                  </h3>
                </div>
                <span className="text-xs font-semibold text-gold-light whitespace-nowrap">
                  {priceIsEstimate
                    ? t(locale, 'আনুমানিক', 'Estimate')
                    : t(locale, 'যাচাইকৃত', 'Verified')}
                </span>
              </div>

              <div className="p-4 sm:p-5 space-y-2.5 text-xs sm:text-sm">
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
                {selectedGarment && (
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">{t(locale, 'মাপ পদ্ধতি', 'Fit Method')}</span>
                    <span className="font-medium text-ink text-right">{measurementMethodLabel}</span>
                  </div>
                )}

                {selectedOptionDetails.length > 0 && (
                  <div className="border-t border-line/70 pt-2 space-y-1 text-xs text-ink-muted">
                    {selectedOptionDetails.map((o) => (
                      <div key={o.option_id} className="flex justify-between gap-2">
                        <span className="truncate">{locale === 'en' ? o.label_en : o.label_bn}</span>
                        <span className="text-ink font-medium text-right shrink-0">
                          {locale === 'en' ? o.value_en : o.value_bn}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="border-t border-line pt-3 space-y-1.5 tabular-nums text-xs">
                  {quote && customSnap ? (
                    <>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">
                          {t(locale, `কাপড় (${customSnap.required_yards} গজ)`, `Fabric (${customSnap.required_yards} yd)`)}
                        </span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(customSnap.fabric_cost_bdt * qty, locale)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{t(locale, 'টেইলারিং মজুরি', 'Tailoring Charge')}</span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(customSnap.tailoring_charge_bdt * qty, locale)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{t(locale, 'ডিজাইন অতিরিক্ত', 'Extras')}</span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(customSnap.customization_cost_bdt * qty, locale)}
                        </span>
                      </div>
                      {quote.discount_bdt > 0 && (
                        <div className="flex justify-between text-forest font-medium">
                          <span>{t(locale, 'ছাড়', 'Discount')}</span>
                          <span>−{formatMoneyLocale(quote.discount_bdt, locale)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{t(locale, 'ডেলিভারি', 'Delivery')}</span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(quote.delivery_fee_bdt, locale)}
                        </span>
                      </div>
                      <div className="border-t border-line pt-2.5 flex justify-between items-baseline text-sm">
                        <span className="font-semibold text-ink">
                          {customSnap.price_is_estimate
                            ? t(locale, 'আনুমানিক মোট', 'Estimated Total')
                            : t(locale, 'মোট (যাচাইকৃত)', 'Verified Total')}
                        </span>
                        <span className="text-lg font-bold text-forest">
                          {formatMoneyLocale(quote.total_bdt, locale)}
                        </span>
                      </div>
                    </>
                  ) : estimatePreview ? (
                    <>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">
                          {t(locale, `কাপড় (~${estimatePreview.yards} গজ)`, `Fabric (~${estimatePreview.yards} yd)`)}
                        </span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(estimatePreview.fabricCost * qty, locale)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{t(locale, 'টেইলারিং মজুরি', 'Tailoring Charge')}</span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(estimatePreview.baseTailoring * qty, locale)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{t(locale, 'ডিজাইন অতিরিক্ত', 'Extras')}</span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(estimatePreview.extras * qty, locale)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">{t(locale, 'ডেলিভারি (আনুমানিক)', 'Delivery (est.)')}</span>
                        <span className="font-medium text-ink">
                          {formatMoneyLocale(estimatePreview.deliveryEst, locale)}
                        </span>
                      </div>
                      <div className="border-t border-line pt-2.5 flex justify-between items-baseline text-sm">
                        <span className="font-semibold text-ink">
                          {t(locale, 'আনুমানিক মোট', 'Estimated Total')}
                        </span>
                        <span className="text-lg font-bold text-forest">
                          {formatMoneyLocale(estimatePreview.estimatedTotal, locale)}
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

                <p className="text-xs text-ink-muted leading-snug pt-1">
                  {t(
                    locale,
                    'পেমেন্ট সিমুলেশন • ডেমো মূল্য। চূড়ান্ত মূল্য অর্ডার নিশ্চিতের সময় সার্ভার যাচাই করে।',
                    'Demo pricing • Simulated payment mode. Final totals are verified server-side.',
                  )}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Compact Mobile Bottom Action Bar */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-ivory-surface border-t border-gold-border/70 px-3 py-2 bt-safe-bottom flex items-center justify-between gap-2 shadow-[0_-6px_22px_-12px_rgba(11,34,26,0.2)] no-print">
        <button
          type="button"
          disabled={step === 1}
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          className="min-h-[44px] px-3.5 rounded-[10px] border border-line bg-ivory text-ink text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          {t(locale, 'পেছনে', 'Back')}
        </button>

        <div className="text-center min-w-0 leading-tight">
          <p className="text-xs text-ink-muted truncate">
            {priceIsEstimate ? t(locale, 'আনুমানিক', 'Est.') : t(locale, 'যাচাইকৃত', 'Verified')}
          </p>
          <p className="text-xs font-bold text-forest tabular-nums">
            {quote
              ? formatMoneyLocale(quote.total_bdt, locale)
              : estimatePreview
                ? formatMoneyLocale(estimatePreview.estimatedTotal, locale)
                : t(locale, `ধাপ ${toBnDigits(step)}/৭`, `Step ${step}/7`)}
          </p>
        </div>

        {step < 6 ? (
          <button
            type="button"
            disabled={!canAdvance}
            onClick={() => setStep((s) => Math.min(6, s + 1))}
            className="min-h-[44px] px-4 rounded-[10px] bg-forest hover:bg-forest-hover text-ivory text-[13px] font-semibold inline-flex items-center gap-1 disabled:opacity-45 cursor-pointer shrink-0 active:scale-[0.98] transition-transform"
          >
            {t(locale, 'পরবর্তী ধাপ', 'Next Step')}
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            disabled={!canAdvance || quoting}
            onClick={handleProceedToCheckout}
            className="min-h-[44px] px-4 rounded-[10px] bg-midnight text-ivory text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-45 cursor-pointer shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
            {t(locale, 'চেকআউট', 'Checkout')}
          </button>
        )}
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
