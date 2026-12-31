import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Maximize2, X } from 'lucide-react';
import { toBnDigits } from '../../domain/format';
import {
  ASSET_CATEGORY_FILTERS,
  AssetFilterKey,
  TAILOR_ASSET_MANIFEST,
  TailorAssetEntry,
  TailorAssetImage,
  getAssetsByCategory,
} from '../assets';
import {
  CustomDatePicker,
  CustomInput,
  CustomSelect,
  CustomSelectOption,
  CustomTextarea,
  addDaysIso,
  getTodayIsoLocal,
  validateBangladeshMobile,
  validateEnumSelection,
  validatePositiveNumber,
  validateSafeDate,
  validateSafeText,
} from '../forms';
import { Button, DemoNotice } from '../DesignPrimitives';

const MEASUREMENT_PATH_OPTIONS: readonly CustomSelectOption<'online' | 'shop'>[] = [
  { value: 'online', labelBn: 'অনলাইনে নিজে মাপ দেব', descriptionBn: 'নতুন বা সংরক্ষিত মাপ' },
  { value: 'shop', labelBn: 'দোকানে এসে মাপ দেব', descriptionBn: 'অনুমোদিত শাখায় সরাসরি মাপ' },
] as const;

const ALLOWED_MEASURE_PATHS = ['online', 'shop'] as const;

/**
 * আলাদা /gallery রুট:
 * - ১৪টি স্থানীয় নমুনা অ্যাসেট (ছবি ও বুনন/নকশা ভেক্টর), প্রতিটি কার্ডে স্পষ্ট "নমুনা" লেবেল।
 * - ক্যাটাগরি ছাঁকনি ও Esc/Arrow-বান্ধব বড় ছবি প্রিভিউ মোডাল (ফোকাস ফেরতসহ)।
 * - কাস্টম ফর্ম, ড্রপডাউন ও বাংলা ডেট পিকারসহ নিরাপদ প্রাক-যাচাই ফর্ম (L05 বাদ)।
 */
export function GalleryPageSection({ onNavigate }: { onNavigate: (to: string) => void }) {
  const [filter, setFilter] = useState<AssetFilterKey>('all');
  const [previewId, setPreviewId] = useState<string | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const visibleAssets = useMemo(() => getAssetsByCategory(filter), [filter]);
  const previewIndex = useMemo(
    () => (previewId ? visibleAssets.findIndex((a) => a.id === previewId) : -1),
    [previewId, visibleAssets],
  );
  const activeAsset: TailorAssetEntry | null =
    previewIndex >= 0 ? visibleAssets[previewIndex] : null;

  useEffect(() => {
    if (!activeAsset) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setPreviewId(null);
        lastTriggerRef.current?.focus();
      } else if (event.key === 'ArrowRight' && visibleAssets.length > 1) {
        event.preventDefault();
        const nextIdx = (previewIndex + 1) % visibleAssets.length;
        setPreviewId(visibleAssets[nextIdx].id);
      } else if (event.key === 'ArrowLeft' && visibleAssets.length > 1) {
        event.preventDefault();
        const prevIdx = (previewIndex - 1 + visibleAssets.length) % visibleAssets.length;
        setPreviewId(visibleAssets[prevIdx].id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeAsset, previewIndex, visibleAssets]);

  const closePreview = () => {
    setPreviewId(null);
    lastTriggerRef.current?.focus();
  };

  // প্রাক-যাচাই ফর্ম (কাস্টম UI ও ফিল্ড-ভিত্তিক সিকিউরিটি প্রদর্শনী)
  const sampleOptions: readonly CustomSelectOption<string>[] = useMemo(
    () =>
      TAILOR_ASSET_MANIFEST.map((item) => ({
        value: item.id,
        labelBn: item.titleBn,
        descriptionBn: item.categoryLabelBn,
      })),
    [],
  );
  const allowedAssetIds = useMemo(
    () => TAILOR_ASSET_MANIFEST.map((item) => item.id),
    [],
  );

  const todayIso = useMemo(() => getTodayIsoLocal(), []);
  const maxIso = useMemo(() => addDaysIso(todayIso, 180), [todayIso]);

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState<string>(TAILOR_ASSET_MANIFEST[0].id);
  const [measurePath, setMeasurePath] = useState<'online' | 'shop'>('shop');
  const [qty, setQty] = useState('১');
  const [preferredDate, setPreferredDate] = useState(() => addDaysIso(todayIso, 7));
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<{
    name: string;
    maskedMobile: string;
    assetTitle: string;
    qty: number;
    date: string;
    measureLabel: string;
    note: string;
  } | null>(null);

  const mobilePreview = useMemo(() => {
    const res = validateBangladeshMobile(mobile);
    return res.valid ? res.masked : null;
  }, [mobile]);

  const handleInquirySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return; // ডাবল-সাবমিট প্রতিরোধ
    setSubmitting(true);

    try {
      const nameRes = validateSafeText(name, {
        fieldLabelBn: 'নাম',
        required: true,
        minLength: 2,
        maxLength: 60,
      });
      const mobileRes = validateBangladeshMobile(mobile);
      const assetRes = validateEnumSelection(selectedAssetId, allowedAssetIds, 'পছন্দের নমুনা');
      const measureRes = validateEnumSelection(measurePath, ALLOWED_MEASURE_PATHS, 'মাপের পদ্ধতি');
      const qtyRes = validatePositiveNumber(qty, {
        fieldLabelBn: 'পোশাকের সংখ্যা',
        min: 1,
        max: 20,
        allowDecimal: false,
      });
      const dateRes = validateSafeDate(preferredDate, {
        fieldLabelBn: 'সম্ভাব্য তারিখ',
        minDateIso: todayIso,
        maxDateIso: maxIso,
      });
      const noteRes = validateSafeText(note, {
        fieldLabelBn: 'বিশেষ নোট',
        required: false,
        maxLength: 250,
        allowNewlines: true,
      });

      const nextErrors: Record<string, string | null> = {
        name: nameRes.errorBn,
        mobile: mobileRes.errorBn,
        asset: assetRes.errorBn,
        measure: measureRes.errorBn,
        qty: qtyRes.errorBn,
        date: dateRes.errorBn,
        note: noteRes.errorBn,
      };
      setErrors(nextErrors);

      const allValid = Object.values(nextErrors).every((msg) => !msg);
      if (!allValid || !assetRes.value || !measureRes.value || qtyRes.value === null) {
        setSummary(null);
        return;
      }

      const chosenAsset = TAILOR_ASSET_MANIFEST.find((a) => a.id === assetRes.value);
      const chosenMeasure = MEASUREMENT_PATH_OPTIONS.find((m) => m.value === measureRes.value);

      setSummary({
        name: nameRes.value,
        maskedMobile: mobileRes.masked,
        assetTitle: chosenAsset?.titleBn ?? assetRes.value,
        qty: qtyRes.value,
        date: dateRes.value,
        measureLabel: chosenMeasure?.labelBn ?? measureRes.value,
        note: noteRes.value,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 md:py-12 space-y-12 bt-fade-in">
      {/* শিরোনাম */}
      <header className="space-y-3">
        <p className="text-xs font-semibold text-forest">
          বসুন্ধরা টেইলার্স · {toBnDigits(TAILOR_ASSET_MANIFEST.length)}টি নমুনা · ছবি ও বুনন
        </p>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-ink">নকশার গ্যালারি</h1>
        <p className="text-base text-ink-muted max-w-[64ch] leading-relaxed">
          পাঞ্জাবি, জুব্বা, পায়জামা, ফর্মাল পোশাক, কাপড়ের বুনন ও কর্মশালার অনুমোদিত নমুনা দেখুন। যেকোনো নমুনায় ক্লিক করলে বড় ছবি দেখা যাবে এবং Esc চেপে বন্ধ করা যাবে।
        </p>
      </header>

      {/* ক্যাটাগরি ছাঁকনি */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="গ্যালারি ক্যাটাগরি">
        {ASSET_CATEGORY_FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setFilter(item.key);
                setPreviewId(null);
              }}
              className={`px-4 min-h-[44px] rounded-[10px] border text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-forest text-white border-forest'
                  : 'bg-ivory-surface text-ink border-line hover:bg-forest-soft'
              }`}
            >
              {item.labelBn}
            </button>
          );
        })}
      </div>

      {/* গ্যালারি গ্রিড */}
      <section aria-label="নমুনা তালিকা">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 xl:gap-6">
          {visibleAssets.map((asset) => (
            <article
              key={asset.id}
              className="flex flex-col border border-line rounded-[14px] overflow-hidden bg-ivory-surface transition-transform duration-150 hover:-translate-y-0.5"
            >
              <button
                type="button"
                aria-label={`${asset.titleBn} — বড় ছবি দেখুন`}
                onClick={(e) => {
                  lastTriggerRef.current = e.currentTarget;
                  setPreviewId(asset.id);
                }}
                className="relative group block w-full text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-inset focus:ring-forest"
              >
                <TailorAssetImage
                  assetId={asset.id}
                  showSampleTag
                  className="w-full aspect-[4/3]"
                />
                <span className="absolute top-2.5 right-2.5 w-9 h-9 rounded-[8px] bg-obsidian/70 text-ivory inline-flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>

              <div className="p-4 flex flex-col flex-1 gap-3">
                <div className="space-y-1">
                  <p className="text-xs text-ink-muted">
                    {asset.categoryLabelBn} · {asset.sourceType === 'photo' ? 'নমুনা ছবি' : 'নমুনা নকশা'}
                  </p>
                  <h2 className="font-semibold text-base text-ink leading-snug">{asset.titleBn}</h2>
                  <p className="text-sm text-ink-muted leading-relaxed">{asset.subtitleBn}</p>
                </div>

                <div className="flex flex-wrap gap-2 mt-auto pt-2 border-t border-line">
                  <button
                    type="button"
                    onClick={() => onNavigate(asset.productsPath)}
                    className="flex-1 min-h-[44px] px-3 rounded-[10px] border border-line-strong text-ink text-xs font-medium hover:bg-forest-soft transition-colors whitespace-nowrap cursor-pointer"
                  >
                    সংশ্লিষ্ট সংগ্রহ
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(asset.customOrderPath)}
                    className="flex-1 min-h-[44px] px-3 rounded-[10px] bg-forest text-white text-xs font-medium hover:bg-forest-hover transition-colors whitespace-nowrap cursor-pointer"
                  >
                    কাস্টম অর্ডার
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* প্রাক-যাচাই ফর্ম — কাস্টম UI কম্পোনেন্ট ও ফিল্ড-ভিত্তিক সিকিউরিটি */}
      <section
        aria-labelledby="gallery-inquiry-heading"
        className="border border-line rounded-[14px] bg-ivory-surface p-6 md:p-8 space-y-6"
      >
        <div className="space-y-1">
          <h2 id="gallery-inquiry-heading" className="font-display text-2xl font-bold text-ink">
            নমুনা পছন্দ ও প্রাক-যাচাই
          </h2>
          <p className="text-sm text-ink-muted">
            পছন্দের নমুনা, সংখ্যা ও সম্ভাব্য তারিখ যাচাই করে কাস্টম অর্ডারে যান। মাপ দেওয়ার পথ ২টি: অনলাইনে নিজে বা দোকানে এসে।
          </p>
        </div>

        <form onSubmit={handleInquirySubmit} noValidate className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <CustomInput
              label="আপনার নাম"
              required
              clearable
              placeholder="যেমন: তামিম হাসান"
              value={name}
              onValueChange={setName}
              error={errors.name}
            />

            <CustomInput
              label="মোবাইল নম্বর (বাংলাদেশ)"
              type="tel"
              inputMode="tel"
              required
              clearable
              placeholder="০১৭XXXXXXXX"
              value={mobile}
              onValueChange={setMobile}
              maskedPreview={mobilePreview}
              hint="বাংলা বা ইংরেজি অঙ্কে ১১ অঙ্কের নম্বর লিখুন"
              error={errors.mobile}
            />

            <CustomSelect
              label="পছন্দের নমুনা"
              required
              value={selectedAssetId}
              options={sampleOptions}
              onChange={setSelectedAssetId}
              error={errors.asset}
            />

            <CustomSelect
              label="মাপ দেওয়ার পদ্ধতি"
              required
              value={measurePath}
              options={MEASUREMENT_PATH_OPTIONS}
              onChange={setMeasurePath}
              error={errors.measure}
            />

            <CustomInput
              label="পোশাকের সংখ্যা"
              inputMode="numeric"
              required
              value={qty}
              onValueChange={setQty}
              hint="১ থেকে ২০টি পর্যন্ত"
              error={errors.qty}
            />

            <CustomDatePicker
              label="সম্ভাব্য তারিখ"
              required
              value={preferredDate}
              minDateIso={todayIso}
              maxDateIso={maxIso}
              onChange={setPreferredDate}
              hint="অতীত তারিখ ও ৬ মাসের পরের তারিখ বন্ধ"
              error={errors.date}
            />
          </div>

          <CustomTextarea
            label="বিশেষ নোট (ঐচ্ছিক)"
            placeholder="কলার, পকেট বা কাপড় সম্পর্কে কোনো পছন্দ থাকলে লিখুন"
            maxChars={250}
            value={note}
            onValueChange={setNote}
            error={errors.note}
          />

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={submitting}>
              {submitting ? 'যাচাই হচ্ছে...' : 'তথ্য যাচাই করুন'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onNavigate('/custom-order')}
            >
              সরাসরি কাস্টম অর্ডারে যান
            </Button>
          </div>
        </form>

        {summary && (
          <div
            role="status"
            className="border border-forest/30 bg-forest-soft rounded-[12px] p-5 space-y-2 text-sm"
          >
            <div className="flex items-center gap-2 font-semibold text-forest">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              তথ্য নিরাপদে যাচাই হয়েছে (ডেমো প্রিভিউ)
            </div>
            <p className="text-ink">
              {summary.name} ({summary.maskedMobile}) · {summary.assetTitle} · {toBnDigits(summary.qty)}টি · {summary.measureLabel} · তারিখ: {summary.date}
            </p>
            {summary.note && <p className="text-xs text-ink-muted">নোট: {summary.note}</p>}
          </div>
        )}
      </section>

      <DemoNotice>
        গ্যালারির সব ছবি ও নকশা ডেমো নমুনা। দোকানের চূড়ান্ত অনুমোদিত ছবিসমূহ মালিকের অনুমোদনের পর প্রকাশ করা হবে।
      </DemoNotice>

      {/* কিবোর্ড-বান্ধব প্রিভিউ মোডাল */}
      {activeAsset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/80 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closePreview();
          }}
        >
          <div className="bt-panel-in w-full max-w-[820px] rounded-[16px] bg-ivory-surface border border-gold-border/70 overflow-hidden shadow-[var(--shadow-elevated)]">
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-line">
              <div className="min-w-0">
                <p className="text-xs text-ink-muted">{activeAsset.categoryLabelBn} · নমুনা</p>
                <h2 id="gallery-modal-title" className="font-semibold text-lg text-ink truncate">
                  {activeAsset.titleBn}
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="প্রিভিউ বন্ধ করুন"
                onClick={closePreview}
                className="w-11 h-11 rounded-[10px] border border-line inline-flex items-center justify-center text-ink hover:bg-forest-soft cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-sand/60">
              <TailorAssetImage
                assetId={activeAsset.id}
                priority
                showSampleTag
                className="w-full aspect-[4/3] max-h-[58vh]"
                imgClassName="object-contain bg-sand/60"
              />
            </div>

            <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-line">
              <p className="text-sm text-ink-muted">{activeAsset.subtitleBn}</p>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {visibleAssets.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="আগের ছবি"
                      onClick={() => {
                        const prevIdx =
                          (previewIndex - 1 + visibleAssets.length) % visibleAssets.length;
                        setPreviewId(visibleAssets[prevIdx].id);
                      }}
                      className="w-11 h-11 rounded-[10px] border border-line inline-flex items-center justify-center text-ink hover:bg-forest-soft cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="পরের ছবি"
                      onClick={() => {
                        const nextIdx = (previewIndex + 1) % visibleAssets.length;
                        setPreviewId(visibleAssets[nextIdx].id);
                      }}
                      className="w-11 h-11 rounded-[10px] border border-line inline-flex items-center justify-center text-ink hover:bg-forest-soft cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    closePreview();
                    onNavigate(activeAsset.productsPath);
                  }}
                >
                  সংগ্রহ দেখুন
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    closePreview();
                    onNavigate(activeAsset.customOrderPath);
                  }}
                >
                  কাস্টম অর্ডার
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
