import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCw } from 'lucide-react';
import { toBnDigits } from '../../domain/format';
import {
  MeasurementRecord,
  MeasurementTemplate,
  MeasurementUnit,
  MeasurementValue,
} from '../../domain/types';
import { tailorService } from '../../services';
import { useApp } from '../../state/AppContext';
import { DemoNotice } from '../DesignPrimitives';
import {
  APPROVED_CUSTOM_ORDER_MODES,
  computeCustomOrderTotals,
  convertMeasurementInputs,
  formatDimensionRangeBn,
  validateMeasurementInputs,
} from './customOrderHelpers';

/**
 * বসুন্ধরা টেইলার্স — ০৪-কাস্টম-অর্ডার / মাপ প্রদান (/measure)
 * ক্রম: ০১ পদ্ধতি (L05 বাদ — কেবল অনলাইনে নিজে বা দোকানে এসে) → ০২ ফর্ম → ০৩ পর্যালোচনা ও ব্যাগে যোগ।
 * UI থেকে সরাসরি fetch বা localStorage নিষিদ্ধ; কেবল tailorService পোর্ট ব্যবহৃত।
 */
export function MeasurePageSection() {
  const { route, navigate, draft, setDraft, refreshCart, resetDraft, showToast } = useApp();
  const [template, setTemplate] = useState<MeasurementTemplate | null>(null);
  const [history, setHistory] = useState<MeasurementRecord[]>([]);
  const [selectedRevisionIdx, setSelectedRevisionIdx] = useState<number>(0);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [unit, setUnit] = useState<MeasurementUnit>(draft.measurementUnit);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const requestSeq = useRef(0);

  useEffect(() => {
    if (route.params.mode === 'shop') {
      setDraft((prev) => ({ ...prev, measurementMode: 'shop' }));
    } else if (route.params.mode === 'new') {
      setDraft((prev) => ({ ...prev, measurementMode: 'new' }));
    } else if (route.params.mode === 'previous') {
      setDraft((prev) => ({ ...prev, measurementMode: 'previous' }));
    }
  }, [route.params.mode, setDraft]);

  const loadData = useCallback(async () => {
    const seq = (requestSeq.current += 1);
    setLoading(true);
    setLoadError(null);
    try {
      const [tpl, hist] = await Promise.all([
        tailorService.getMeasurementTemplate(draft.category),
        tailorService.listMeasurements(draft.wearerId),
      ]);
      if (requestSeq.current !== seq) return;
      const filtered = hist.filter((m) => m.garment === draft.category);
      setTemplate(tpl);
      setHistory(filtered);
      setSelectedRevisionIdx(0);
    } catch {
      if (requestSeq.current !== seq) return;
      setTemplate(null);
      setLoadError('মাপের ছক বা আগের মাপের তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      if (requestSeq.current === seq) {
        setLoading(false);
      }
    }
  }, [draft.category, draft.wearerId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleUnitToggle = (nextUnit: MeasurementUnit) => {
    if (nextUnit === unit) return;
    setInputs((prev) => convertMeasurementInputs(prev, unit, nextUnit));
    setUnit(nextUnit);
    setFieldErrors({});
    setError(null);
    setDraft((prev) => ({ ...prev, measurementUnit: nextUnit }));
  };

  const handleAddToBag = async () => {
    if (submitting) return;
    setError(null);
    setFieldErrors({});

    let measurementValues: Record<string, MeasurementValue> | undefined;
    let measurementRevision: number | undefined;

    if (draft.measurementMode === 'new') {
      if (!template) {
        setError('মাপের ছক লোড হয়নি। আবার চেষ্টা করুন।');
        return;
      }
      const checked = validateMeasurementInputs(template, inputs, unit);
      if (checked.firstError) {
        setFieldErrors(checked.fieldErrors);
        setError(checked.firstError);
        return;
      }
      measurementValues = checked.values;
    } else if (draft.measurementMode === 'previous') {
      const prevRecord = history[selectedRevisionIdx];
      if (!prevRecord) {
        setError('এই সদস্যের কোনো আগের মাপ নেই। নতুন মাপ দিন বা দোকানে মাপ দিন।');
        return;
      }
      measurementValues = prevRecord.values;
      measurementRevision = prevRecord.revision;
    }

    setSubmitting(true);
    try {
      const [products, fabrics, options] = await Promise.all([
        tailorService.listProducts(),
        tailorService.listFabrics(),
        tailorService.getDesignOptions(draft.category),
      ]);
      const product = products.find((p) => p.id === draft.productId) ?? products[0];
      if (!product) {
        setError('নির্বাচিত পোশাক পাওয়া যায়নি। আবার বেছে নিন।');
        return;
      }
      const fabric =
        draft.fabricSource === 'shop' ? fabrics.find((f) => f.id === draft.fabricId) : undefined;
      const totals = computeCustomOrderTotals({
        product,
        fabric,
        fabricSource: draft.fabricSource,
        design: draft.design,
        options,
      });

      await tailorService.addToCart({
        productId: product.id,
        productNameBn: product.nameBn,
        category: product.category,
        wearerId: draft.wearerId,
        wearerNameBn: draft.wearerNameBn,
        qty: 1,
        fabricSource: draft.fabricSource,
        fabricId: fabric?.id,
        fabricNameBn: fabric?.nameBn,
        fabricYardsPerPiece: product.requiredFabricYards,
        customerFabricNote: draft.customerFabricNote,
        design: draft.design,
        extraFeeMinor: totals.extrasMinor,
        stitchingMinor: totals.stitchingMinor,
        fabricMinor: totals.fabricMinor,
        specialNote: draft.specialNote,
        measurementMode: draft.measurementMode,
        measurementRevision,
        measurementValues,
        measurementUnit: unit,
        referencePhotoName: draft.referencePhotoName ?? undefined,
      });
      await refreshCart();
      resetDraft();
      showToast('পোশাক ব্যাগে যোগ হয়েছে');
      navigate('/cart');
    } catch {
      setError('ব্যাগে যোগ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedHistory = history[selectedRevisionIdx];

  return (
    <div className="max-w-[900px] mx-auto px-4 md:px-6 py-10 space-y-6">
      <button
        type="button"
        onClick={() => navigate('/custom-order')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline min-h-[44px] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>নকশায় ফিরুন</span>
      </button>

      <div>
        <h1 className="font-display text-3xl font-bold text-ink mb-2">মাপ প্রদান</h1>
        <p className="text-sm text-ink-muted">
          কার মাপ: <strong className="text-ink">{draft.wearerNameBn}</strong> · পোশাক:{' '}
          <strong className="text-ink">{template?.labelBn ?? draft.category}</strong>
        </p>
      </div>

      {/* উপাদান ০১ • পদ্ধতি (L05 সম্পূর্ণ বাদ — কেবল ২টি অনুমোদিত পথ) */}
      <section aria-label="মাপ প্রদানের পদ্ধতি" className="space-y-2">
        <p className="text-xs text-ink-muted">
          অনুমোদিত পথ ২টি: অনলাইনে নিজে মাপ দিন (আগের বা নতুন মাপ) অথবা সরাসরি দোকানে এসে মাপ দিন।
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {APPROVED_CUSTOM_ORDER_MODES.map((m) => {
            const active = draft.measurementMode === m.mode;
            return (
              <button
                key={m.mode}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setError(null);
                  setFieldErrors({});
                  setDraft((prev) => ({ ...prev, measurementMode: m.mode }));
                }}
                className={`p-4 border rounded-[10px] text-left cursor-pointer transition-colors ${
                  active
                    ? 'border-forest bg-forest-soft text-forest font-semibold'
                    : 'border-line bg-ivory-surface text-ink hover:border-forest'
                }`}
              >
                <div className="text-xs font-normal text-ink-muted mb-0.5">{m.policyGroupBn}</div>
                <div>{m.titleBn}</div>
                <div className="text-xs font-normal text-ink-muted mt-1">{m.descBn}</div>
              </button>
            );
          })}
        </div>
      </section>

      {loadError ? (
        <div
          role="alert"
          className="py-10 px-5 text-center border border-danger/40 rounded-[14px] bg-danger-soft space-y-3"
        >
          <p className="text-sm font-medium text-danger">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
            <span>আবার চেষ্টা করুন</span>
          </button>
        </div>
      ) : loading ? (
        <div className="h-56 bg-forest-soft/50 rounded-[14px] border border-line animate-pulse" aria-busy="true" />
      ) : (
        <>
          {/* উপাদান ০২ • ফর্ম */}
          {draft.measurementMode === 'shop' && (
            <section className="border border-line rounded-[14px] bg-warn-soft text-warn p-5 text-sm leading-relaxed">
              মাপ বাকি থাকলেও অর্ডার অনুরোধ পাঠানো যাবে। তবে দোকানে মাপ যাচাই না হওয়া পর্যন্ত কাটিং শুরু হবে না।
            </section>
          )}

          {draft.measurementMode === 'previous' && (
            <section className="border border-line rounded-[14px] bg-ivory-surface p-6 space-y-4">
              {history.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  এই সদস্যের কোনো আগের মাপ পাওয়া যায়নি। গ্রাহক হিসেবে প্রবেশ করুন অথবা ‘নতুন মাপ’ বাছুন।
                </p>
              ) : (
                <>
                  {history.length > 1 && (
                    <div className="space-y-1.5 max-w-xs">
                      <label htmlFor="bt-measure-rev" className="block text-xs font-medium text-ink-muted">
                        সংরক্ষিত সংস্করণ বাছুন
                      </label>
                      <select
                        id="bt-measure-rev"
                        value={selectedRevisionIdx}
                        onChange={(e) => setSelectedRevisionIdx(Number(e.target.value))}
                        className="w-full border border-line-strong rounded-[10px] px-3 min-h-[44px] bg-white text-sm"
                      >
                        {history.map((rec, idx) => (
                          <option key={rec.id} value={idx}>
                            সংস্করণ {toBnDigits(rec.revision)} ({rec.status === 'Verified' ? 'যাচাইকৃত' : 'অপেক্ষমাণ'})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {selectedHistory && (
                    <div className="space-y-3 text-sm">
                      <div className="font-semibold text-ink tabular-nums">
                        সংস্করণ {toBnDigits(selectedHistory.revision)} ·{' '}
                        {selectedHistory.status === 'Verified' ? 'যাচাইকৃত' : 'অপেক্ষমাণ'}
                        {selectedHistory.verifiedBy ? ` · ${selectedHistory.verifiedBy}` : ''}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                        {Object.values(selectedHistory.values).map((v) => (
                          <div key={v.code} className="border border-line rounded-[10px] p-3 bg-white">
                            <div className="text-xs text-ink-muted">
                              {template?.dimensions.find((d) => d.code === v.code)?.labelBn ?? v.code}
                            </div>
                            <div className="font-semibold text-ink">
                              {toBnDigits(v.rawInput)} {v.unit === 'in' ? 'ইঞ্চি' : 'সেমি'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {draft.measurementMode === 'new' && template && (
            <section className="border border-line rounded-[14px] bg-ivory-surface p-6 space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">মাপের ছক</h2>
                  <p className="text-xs text-ink-muted">
                    বাংলা বা ইংরেজি সংখ্যায় লিখুন। একক বদলালে মান স্বয়ংক্রিয়ভাবে রূপান্তর হবে।
                  </p>
                </div>
                <div className="inline-flex border border-line-strong rounded-[10px] overflow-hidden" role="group" aria-label="মাপের একক">
                  <button
                    type="button"
                    aria-pressed={unit === 'in'}
                    onClick={() => handleUnitToggle('in')}
                    className={`px-4 min-h-[44px] text-sm cursor-pointer ${
                      unit === 'in' ? 'bg-forest text-white' : 'bg-white text-ink'
                    }`}
                  >
                    ইঞ্চি
                  </button>
                  <button
                    type="button"
                    aria-pressed={unit === 'cm'}
                    onClick={() => handleUnitToggle('cm')}
                    className={`px-4 min-h-[44px] text-sm cursor-pointer ${
                      unit === 'cm' ? 'bg-forest text-white' : 'bg-white text-ink'
                    }`}
                  >
                    সেমি
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {template.dimensions.map((d) => {
                  const errMsg = fieldErrors[d.code];
                  return (
                    <div key={d.code} className="space-y-1">
                      <label htmlFor={`bt-dim-${d.code}`} className="block text-sm font-medium text-ink">
                        {d.labelBn} ({unit === 'in' ? 'ইঞ্চি' : 'সেমি'})
                        {d.required ? ' *' : ''}
                      </label>
                      <input
                        id={`bt-dim-${d.code}`}
                        type="text"
                        inputMode="decimal"
                        aria-invalid={Boolean(errMsg) || undefined}
                        value={inputs[d.code] ?? ''}
                        onChange={(e) => {
                          setInputs((prev) => ({ ...prev, [d.code]: e.target.value }));
                          if (fieldErrors[d.code]) {
                            setFieldErrors((prev) => {
                              const copy = { ...prev };
                              delete copy[d.code];
                              return copy;
                            });
                          }
                        }}
                        placeholder={`সীমা: ${formatDimensionRangeBn(d, unit)}`}
                        className={`w-full border rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm tabular-nums ${
                          errMsg ? 'border-danger' : 'border-line-strong'
                        }`}
                      />
                      {errMsg ? (
                        <p role="alert" className="text-xs font-medium text-danger">
                          {errMsg}
                        </p>
                      ) : (
                        <p className="text-xs text-ink-muted leading-relaxed">{d.guideBn}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* উপাদান ০৩ • পর্যালোচনা ও করণীয় */}
      {error && (
        <div role="alert" className="p-3.5 rounded-[10px] border border-danger/40 bg-danger-soft text-danger text-sm">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={submitting || loading || Boolean(loadError)}
          onClick={() => void handleAddToBag()}
          className="bg-forest hover:bg-forest-hover disabled:opacity-60 text-white font-semibold px-6 min-h-[48px] rounded-[10px] text-sm cursor-pointer transition-colors"
        >
          {submitting ? 'যোগ হচ্ছে...' : 'ব্যাগে যোগ করুন'}
        </button>
        <button
          type="button"
          onClick={() => navigate('/measurement-guide')}
          className="border border-line-strong bg-ivory-surface hover:bg-forest-soft text-ink px-5 min-h-[48px] rounded-[10px] text-sm font-medium cursor-pointer"
        >
          মাপের গাইড দেখুন
        </button>
      </div>

      <DemoNotice />
    </div>
  );
}
