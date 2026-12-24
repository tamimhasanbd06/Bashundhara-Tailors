import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { GarmentArt } from '../components/GarmentArt';
import {
  formatBdtFromMinor,
  fromMm,
  parseLocaleDecimal,
  toBnDigits,
  toMm,
} from '../domain/format';
import {
  DesignOption,
  Fabric,
  MeasurementRecord,
  MeasurementTemplate,
  MeasurementUnit,
  MeasurementValue,
  Product,
  Wearer,
} from '../domain/types';
import { tailorService } from '../services';
import { useApp } from '../state/AppContext';

export function CustomOrderPage() {
  const { route, navigate, draft, setDraft, showToast } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [options, setOptions] = useState<DesignOption[]>([]);
  const [wearers, setWearers] = useState<Wearer[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [p, f, w] = await Promise.all([
        tailorService.listProducts(),
        tailorService.listFabrics(),
        tailorService.listWearers(),
      ]);
      setProducts(p);
      setFabrics(f);
      setWearers(w);

      const paramProduct = route.params.productId
        ? p.find((x) => x.id === route.params.productId)
        : undefined;
      if (paramProduct) {
        setDraft((prev) => ({
          ...prev,
          productId: paramProduct.id,
          category: paramProduct.category,
        }));
      }
      if (route.params.source === 'customer') {
        setDraft((prev) => ({ ...prev, fabricSource: 'customer', fabricId: undefined }));
      }
    })();
  }, [route.params.productId, route.params.source, setDraft]);

  const product = useMemo(
    () => products.find((p) => p.id === draft.productId) ?? products[0],
    [products, draft.productId],
  );

  useEffect(() => {
    if (!product) return;
    tailorService.getDesignOptions(product.category).then(setOptions);
  }, [product]);

  const groupedOptions = useMemo(() => {
    const map = new Map<string, { label: string; items: DesignOption[] }>();
    for (const opt of options) {
      if (!map.has(opt.group)) {
        map.set(opt.group, { label: opt.groupLabelBn, items: [] });
      }
      map.get(opt.group)!.items.push(opt);
    }
    return Array.from(map.entries());
  }, [options]);

  const selectedFabric = useMemo(
    () => (draft.fabricSource === 'shop' ? fabrics.find((f) => f.id === draft.fabricId) : undefined),
    [draft.fabricSource, draft.fabricId, fabrics],
  );

  const extrasMinor = useMemo(() => {
    let total = 0;
    for (const [group, label] of Object.entries(draft.design)) {
      const found = options.find((o) => o.group === group && o.labelBn === label);
      if (found) total += found.feeMinor;
    }
    return total;
  }, [draft.design, options]);

  const fabricMinor = useMemo(() => {
    if (draft.fabricSource !== 'shop' || !selectedFabric || !product) return 0;
    const yards = Number(product.requiredFabricYards) || 2.5;
    return Math.round(selectedFabric.pricePerYardMinor * yards);
  }, [draft.fabricSource, selectedFabric, product]);

  const stitchingMinor = product?.stitchingMinor ?? 0;
  const grandTotalMinor = stitchingMinor + fabricMinor + extrasMinor;

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setPhotoError('শুধু JPEG, PNG অথবা WebP ছবি দিন।');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('ছবির আকার সর্বোচ্চ ৫ এমবি হতে পারবে।');
      return;
    }
    if (draft.referencePhotoUrl) URL.revokeObjectURL(draft.referencePhotoUrl);
    const url = URL.createObjectURL(file);
    setDraft((prev) => ({ ...prev, referencePhotoUrl: url, referencePhotoName: file.name }));
    showToast('রেফারেন্স ছবি প্রিভিউতে যোগ হয়েছে (ডেমো মেমরি)');
  };

  const handleRemovePhoto = () => {
    if (draft.referencePhotoUrl) URL.revokeObjectURL(draft.referencePhotoUrl);
    setDraft((prev) => ({ ...prev, referencePhotoUrl: null, referencePhotoName: null }));
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink mb-2">নিজের মাপে পোশাক বানান</h1>
      <p className="text-sm text-ink-muted mb-8">
        ব্যক্তি, কাপড়ের উৎস ও নকশা বাছুন। ডানে খরচের হিসাব সাথে সাথে হালনাগাদ হবে।
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* ০১ • পরিধানকারী ও পোশাক */}
          <section className="border border-line rounded-lg bg-ivory-surface p-6">
            <h2 className="font-display text-xl font-bold text-ink mb-4">১. কার জন্য ও কোন পোশাক?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-sm">
                <span className="block text-ink-muted mb-1">পোশাক বাছুন</span>
                <select
                  value={draft.productId}
                  onChange={(e) => {
                    const p = products.find((x) => x.id === e.target.value);
                    if (!p) return;
                    setDraft((prev) => ({
                      ...prev,
                      productId: p.id,
                      category: p.category,
                      design: {},
                      measurementValues: {},
                    }));
                  }}
                  className="w-full border border-line-strong rounded-md px-3 min-h-[44px] bg-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nameBn} ({formatBdtFromMinor(p.stitchingMinor)})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                <span className="block text-ink-muted mb-1">কার জন্য বানাবেন?</span>
                <select
                  value={draft.wearerId}
                  onChange={(e) => {
                    const w = wearers.find((x) => x.id === e.target.value);
                    setDraft((prev) => ({
                      ...prev,
                      wearerId: e.target.value,
                      wearerNameBn: w?.displayName ?? 'নিজের জন্য',
                      // অন্য সদস্যের হলে আগের মাপ সরান
                      measurementValues: {},
                    }));
                  }}
                  className="w-full border border-line-strong rounded-md px-3 min-h-[44px] bg-white"
                >
                  {wearers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.displayName} ({w.relationshipLabelBn})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          {/* ০২ • কাপড়ের উৎস */}
          <section className="border border-line rounded-lg bg-ivory-surface p-6">
            <h2 className="font-display text-xl font-bold text-ink mb-4">২. কাপড়ের উৎস</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, fabricSource: 'customer', fabricId: undefined }))
                }
                className={`p-4 border rounded-md text-left cursor-pointer transition-colors ${
                  draft.fabricSource === 'customer'
                    ? 'border-forest bg-forest-soft text-forest font-semibold'
                    : 'border-line bg-white text-ink'
                }`}
              >
                <div>নিজের কাপড় দেব</div>
                <div className="text-xs font-normal text-ink-muted mt-1">
                  কাপড়ের মূল্য শূন্য • আলাদা ট্যাগে জমা
                </div>
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    fabricSource: 'shop',
                    fabricId: prev.fabricId ?? fabrics[0]?.id,
                  }))
                }
                className={`p-4 border rounded-md text-left cursor-pointer transition-colors ${
                  draft.fabricSource === 'shop'
                    ? 'border-forest bg-forest-soft text-forest font-semibold'
                    : 'border-line bg-white text-ink'
                }`}
              >
                <div>দোকান থেকে নেব</div>
                <div className="text-xs font-normal text-ink-muted mt-1">
                  দোকানের কাপড়ের ক্যাটালগ থেকে বাছুন
                </div>
              </button>
            </div>

            {draft.fabricSource === 'customer' ? (
              <label className="block text-sm">
                <span className="block text-ink-muted mb-1">নিজের কাপড়ের বিবরণ (ঐচ্ছিক)</span>
                <input
                  type="text"
                  value={draft.customerFabricNote}
                  onChange={(e) => setDraft((prev) => ({ ...prev, customerFabricNote: e.target.value }))}
                  placeholder="যেমন: সাদা সুতি কাপড় ৩ গজ"
                  className="w-full border border-line-strong rounded-md px-3 min-h-[44px] bg-white"
                />
              </label>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {fabrics.map((fab) => {
                  const active = draft.fabricId === fab.id;
                  return (
                    <button
                      key={fab.id}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, fabricId: fab.id }))}
                      className={`p-3 border rounded-md flex items-center gap-3 text-left cursor-pointer ${
                        active ? 'border-forest bg-forest-soft' : 'border-line bg-white'
                      }`}
                    >
                      <span
                        className="w-10 h-10 rounded border border-line shrink-0"
                        style={{ backgroundColor: fab.swatchHex }}
                      />
                      <div className="min-w-0">
                        <div className="font-medium text-sm text-ink truncate">{fab.nameBn}</div>
                        <div className="text-xs text-ink-muted tabular-nums">
                          {formatBdtFromMinor(fab.pricePerYardMinor)} / গজ
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* ০৩ • নকশা বাছাই */}
          <section className="border border-line rounded-lg bg-ivory-surface p-6">
            <h2 className="font-display text-xl font-bold text-ink mb-1">৩. নকশা বাছাই</h2>
            <p className="text-xs text-ink-muted mb-5">ছবি নমুনা, নির্বাচিত কাজ নিচে দেখুন</p>

            <div className="space-y-5">
              {groupedOptions.map(([group, data]) => (
                <div key={group}>
                  <div className="text-sm font-semibold text-ink mb-2">{data.label}</div>
                  <div className="flex flex-wrap gap-2">
                    {data.items.map((item) => {
                      const active = draft.design[group] === item.labelBn;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              design: { ...prev.design, [group]: item.labelBn },
                            }))
                          }
                          className={`px-3 min-h-[44px] rounded-md border text-sm cursor-pointer transition-colors ${
                            active
                              ? 'bg-forest text-white border-forest'
                              : 'bg-white text-ink border-line-strong hover:border-forest'
                          }`}
                        >
                          {item.labelBn}
                          {item.feeMinor > 0 ? ` (+${formatBdtFromMinor(item.feeMinor)})` : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ০৪ • রেফারেন্স ও নোট */}
          <section className="border border-line rounded-lg bg-ivory-surface p-6">
            <h2 className="font-display text-xl font-bold text-ink mb-4">৪. বিশেষ নির্দেশনা ও নকশার ছবি</h2>
            <div className="space-y-4">
              <div>
                <label className="inline-flex items-center gap-2 border border-line-strong bg-white px-4 min-h-[44px] rounded-md text-sm font-medium cursor-pointer hover:border-forest">
                  <Upload className="w-4 h-4 text-forest" />
                  <span>নকশার ছবি দিন (JPEG/PNG/WebP, সর্বোচ্চ ৫ এমবি)</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
                {photoError && <p className="text-xs text-danger mt-2">{photoError}</p>}
                {draft.referencePhotoUrl && (
                  <div className="mt-3 flex items-center gap-4 p-3 border border-line rounded-md bg-white">
                    <img
                      src={draft.referencePhotoUrl}
                      alt="রেফারেন্স নকশা"
                      className="w-16 h-16 object-cover rounded border border-line"
                    />
                    <div className="flex-1 min-w-0 text-sm">
                      <div className="truncate font-medium">{draft.referencePhotoName}</div>
                      <div className="text-xs text-ink-muted">শুধু ব্রাউজার মেমরি প্রিভিউ (ডেমো)</div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="text-danger text-sm inline-flex items-center gap-1 min-h-[44px] px-2 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>ছবি সরান</span>
                    </button>
                  </div>
                )}
              </div>

              <label className="block text-sm">
                <span className="block text-ink-muted mb-1">বিশেষ অনুরোধ (কারিগরের জন্য নোট)</span>
                <textarea
                  rows={3}
                  value={draft.specialNote}
                  onChange={(e) => setDraft((prev) => ({ ...prev, specialNote: e.target.value }))}
                  placeholder="যেমন: হাতা একটু ঢিলেঢালা রাখবেন"
                  className="w-full border border-line-strong rounded-md p-3 bg-white"
                />
              </label>
            </div>
          </section>
        </div>

        {/* ০৫ • সংক্ষিপ্ত বিল */}
        <aside className="lg:sticky lg:top-24 border border-line rounded-lg bg-ivory-surface p-6">
          {product && (
            <GarmentArt
              category={product.category}
              tone={product.visualTone}
              accent={product.visualAccent}
              label={product.nameBn}
              className="w-full h-36 rounded-md mb-4 border border-line"
            />
          )}
          <h2 className="font-display text-xl font-bold text-ink mb-4">সংক্ষিপ্ত বিল</h2>
          <dl className="space-y-2 text-sm border-b border-line pb-4 mb-4 tabular-nums">
            <div className="flex justify-between">
              <dt className="text-ink-muted">পোশাক</dt>
              <dd className="font-medium text-ink">{product?.nameBn}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">কার জন্য</dt>
              <dd className="font-medium text-ink">{draft.wearerNameBn}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">মজুরি</dt>
              <dd>{formatBdtFromMinor(stitchingMinor)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">
                কাপড় ({draft.fabricSource === 'customer' ? 'নিজের' : `${toBnDigits(product?.requiredFabricYards ?? '2.5')} গজ`})
              </dt>
              <dd>{formatBdtFromMinor(fabricMinor)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">বাড়তি কাজ</dt>
              <dd>{formatBdtFromMinor(extrasMinor)}</dd>
            </div>
          </dl>
          <div className="flex justify-between font-bold text-lg text-ink tabular-nums mb-5">
            <span>মোট</span>
            <span>{formatBdtFromMinor(grandTotalMinor)}</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/measure')}
            className="w-full bg-forest hover:bg-forest-hover text-white font-semibold min-h-[48px] rounded-md cursor-pointer transition-colors"
          >
            মাপ দিন →
          </button>
          <p className="text-xs text-ink-muted mt-3">
            পরবর্তী ধাপে মাপ যাচাই বা দোকানে মাপ দেওয়ার অপশন বেছে ব্যাগে যোগ করতে পারবেন।
          </p>
        </aside>
      </div>
    </div>
  );
}

export function MeasurementGuidePage() {
  const { navigate, setDraft } = useApp();
  const [template, setTemplate] = useState<MeasurementTemplate | null>(null);
  const [garment, setGarment] = useState<'panjabi' | 'jubba' | 'pajama'>('panjabi');

  useEffect(() => {
    tailorService.getMeasurementTemplate(garment).then(setTemplate);
  }, [garment]);

  return (
    <div className="max-w-[1000px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink mb-2">মাপের গাইড ও নিয়ম</h1>
      <p className="text-ink-muted mb-6">
        ফিতা সোজা রাখুন। মাপের একক (ইঞ্চি বা সেমি) মিলিয়ে নিন। বুঝতে অসুবিধা হলে দোকানে মাপ দিন।
      </p>

      <div className="flex gap-2 mb-6">
        {(['panjabi', 'jubba', 'pajama'] as const).map((g) => (
          <button
            key={g}
            onClick={() => setGarment(g)}
            className={`px-4 min-h-[44px] rounded-md border text-sm font-medium cursor-pointer ${
              garment === g ? 'bg-forest text-white border-forest' : 'bg-ivory-surface text-ink border-line-strong'
            }`}
          >
            {g === 'panjabi' ? 'পাঞ্জাবি' : g === 'jubba' ? 'জুব্বা' : 'পায়জামা'}
          </button>
        ))}
      </div>

      {template && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {template.dimensions.map((d) => (
            <div key={d.code} className="border border-line rounded-lg bg-ivory-surface p-5">
              <div className="flex items-center justify-between mb-1">
                <h2 className="font-semibold text-lg text-ink">{d.labelBn}</h2>
                <span className="text-xs text-ink-muted">
                  {d.required ? 'আবশ্যক' : 'ঐচ্ছিক'}
                </span>
              </div>
              <p className="text-sm text-ink-muted mb-2">{d.guideBn}</p>
              <p className="text-xs text-ink-muted tabular-nums">
                সাধারণ সীমা: {toBnDigits(d.minIn)}–{toBnDigits(d.maxIn)} ইঞ্চি
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => navigate('/measure')}
          className="bg-forest text-white px-6 min-h-[48px] rounded-md font-medium cursor-pointer"
        >
          মাপ দিতে চাই
        </button>
        <button
          onClick={() => {
            setDraft((prev) => ({ ...prev, measurementMode: 'shop' }));
            navigate('/measure?mode=shop');
          }}
          className="border border-forest text-forest px-6 min-h-[48px] rounded-md font-medium cursor-pointer"
        >
          দোকানে মাপ দেব
        </button>
      </div>
    </div>
  );
}

export function MeasurePage() {
  const { route, navigate, draft, setDraft, refreshCart, resetDraft, showToast } = useApp();
  const [template, setTemplate] = useState<MeasurementTemplate | null>(null);
  const [history, setHistory] = useState<MeasurementRecord[]>([]);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [unit, setUnit] = useState<MeasurementUnit>(draft.measurementUnit);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (route.params.mode === 'shop') {
      setDraft((prev) => ({ ...prev, measurementMode: 'shop' }));
    }
  }, [route.params.mode, setDraft]);

  useEffect(() => {
    (async () => {
      const [tpl, hist] = await Promise.all([
        tailorService.getMeasurementTemplate(draft.category),
        tailorService.listMeasurements(draft.wearerId),
      ]);
      setTemplate(tpl);
      setHistory(hist.filter((m) => m.garment === draft.category));
    })();
  }, [draft.category, draft.wearerId]);

  const handleUnitToggle = (nextUnit: MeasurementUnit) => {
    if (nextUnit === unit) return;
    const nextInputs: Record<string, string> = {};
    for (const [code, val] of Object.entries(inputs)) {
      const parsed = parseLocaleDecimal(val);
      if (parsed !== null && parsed > 0) {
        const mm = toMm(parsed, unit);
        const converted = fromMm(mm, nextUnit);
        nextInputs[code] = String(converted);
      } else {
        nextInputs[code] = val;
      }
    }
    setUnit(nextUnit);
    setInputs(nextInputs);
    setDraft((prev) => ({ ...prev, measurementUnit: nextUnit }));
  };

  const handleAddToBag = async () => {
    if (submitting) return;
    setError(null);
    let measurementValues: Record<string, MeasurementValue> | undefined;

    if (draft.measurementMode === 'new' && template) {
      measurementValues = {};
      for (const dim of template.dimensions) {
        const raw = inputs[dim.code] ?? '';
        const parsed = parseLocaleDecimal(raw);
        if (dim.required && (parsed === null || parsed <= 0)) {
          setError(`${dim.labelBn} এর সঠিক ধনাত্মক মাপ লিখুন।`);
          return;
        }
        if (parsed !== null && parsed <= 0) {
          setError(`${dim.labelBn} শূন্য বা ঋণাত্মক হতে পারে না।`);
          return;
        }
        if (parsed !== null && parsed > 0) {
          measurementValues[dim.code] = {
            code: dim.code,
            rawInput: raw,
            unit,
            canonicalMm: toMm(parsed, unit),
          };
        }
      }
    } else if (draft.measurementMode === 'previous') {
      const prev = history[0];
      if (!prev) {
        setError('এই সদস্যের কোনো আগের মাপ নেই। নতুন মাপ দিন বা দোকানে মাপ দিন।');
        return;
      }
      measurementValues = prev.values;
    }

    setSubmitting(true);
    try {
      const [products, fabrics, options] = await Promise.all([
        tailorService.listProducts(),
        tailorService.listFabrics(),
        tailorService.getDesignOptions(draft.category),
      ]);
      const product = products.find((p) => p.id === draft.productId) ?? products[0];
      const fabric =
        draft.fabricSource === 'shop' ? fabrics.find((f) => f.id === draft.fabricId) : undefined;
      let extraFeeMinor = 0;
      for (const [grp, lbl] of Object.entries(draft.design)) {
        const opt = options.find((o) => o.group === grp && o.labelBn === lbl);
        if (opt) extraFeeMinor += opt.feeMinor;
      }
      const yards = Number(product.requiredFabricYards) || 2.5;
      const fabricMinor =
        draft.fabricSource === 'shop' && fabric ? Math.round(fabric.pricePerYardMinor * yards) : 0;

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
        extraFeeMinor,
        stitchingMinor: product.stitchingMinor,
        fabricMinor,
        specialNote: draft.specialNote,
        measurementMode: draft.measurementMode,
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

  return (
    <div className="max-w-[900px] mx-auto px-4 md:px-6 py-10">
      <button
        onClick={() => navigate('/custom-order')}
        className="text-sm text-forest hover:underline mb-4 cursor-pointer"
      >
        ← নকশায় ফিরুন
      </button>
      <h1 className="font-display text-3xl font-bold text-ink mb-2">মাপ প্রদান</h1>
      <p className="text-sm text-ink-muted mb-6">
        কার মাপ: <strong className="text-ink">{draft.wearerNameBn}</strong> · পোশাক:{' '}
        <strong className="text-ink">{template?.labelBn ?? draft.category}</strong>
      </p>

      {/* পদ্ধতি নির্বাচন */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        {[
          { mode: 'previous' as const, title: 'আগের মাপ', desc: 'সংরক্ষিত মাপ ব্যবহার করুন' },
          { mode: 'new' as const, title: 'নতুন মাপ', desc: 'ইঞ্চি বা সেমিতে লিখুন' },
          { mode: 'shop' as const, title: 'দোকানে মাপ দেব', desc: 'মাপ বাকি থাকবে' },
        ].map((m) => (
          <button
            key={m.mode}
            type="button"
            onClick={() => setDraft((prev) => ({ ...prev, measurementMode: m.mode }))}
            className={`p-4 border rounded-md text-left cursor-pointer ${
              draft.measurementMode === m.mode
                ? 'border-forest bg-forest-soft text-forest font-semibold'
                : 'border-line bg-ivory-surface text-ink'
            }`}
          >
            <div>{m.title}</div>
            <div className="text-xs font-normal text-ink-muted mt-1">{m.desc}</div>
          </button>
        ))}
      </div>

      {draft.measurementMode === 'shop' && (
        <div className="border border-line rounded-lg bg-warn-soft text-warn p-5 mb-6 text-sm">
          মাপ বাকি থাকলেও অর্ডার অনুরোধ পাঠানো যাবে। তবে দোকানে মাপ যাচাই না হওয়া পর্যন্ত কাটিং শুরু হবে না।
        </div>
      )}

      {draft.measurementMode === 'previous' && (
        <div className="border border-line rounded-lg bg-ivory-surface p-6 mb-6">
          {history.length === 0 ? (
            <p className="text-sm text-ink-muted">
              এই সদস্যের কোনো আগের মাপ পাওয়া যায়নি। গ্রাহক হিসেবে প্রবেশ করুন অথবা ‘নতুন মাপ’ বাছুন।
            </p>
          ) : (
            <div className="space-y-2 text-sm">
              <div className="font-semibold text-ink">
                সংস্করণ {toBnDigits(history[0].revision)} · {history[0].verifiedBy ?? 'যাচাইকৃত'}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 tabular-nums">
                {Object.values(history[0].values).map((v) => (
                  <div key={v.code} className="border border-line rounded p-2.5 bg-white">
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
        </div>
      )}

      {draft.measurementMode === 'new' && template && (
        <div className="border border-line rounded-lg bg-ivory-surface p-6 mb-6">
          <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
            <h2 className="font-display text-xl font-bold text-ink">মাপের ছক</h2>
            <div className="inline-flex border border-line-strong rounded-md overflow-hidden">
              <button
                type="button"
                onClick={() => handleUnitToggle('in')}
                className={`px-4 min-h-[40px] text-sm cursor-pointer ${
                  unit === 'in' ? 'bg-forest text-white' : 'bg-white text-ink'
                }`}
              >
                ইঞ্চি
              </button>
              <button
                type="button"
                onClick={() => handleUnitToggle('cm')}
                className={`px-4 min-h-[40px] text-sm cursor-pointer ${
                  unit === 'cm' ? 'bg-forest text-white' : 'bg-white text-ink'
                }`}
              >
                সেমি
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {template.dimensions.map((d) => (
              <label key={d.code} className="block text-sm">
                <span className="block font-medium text-ink mb-1">
                  {d.labelBn} ({unit === 'in' ? 'ইঞ্চি' : 'সেমি'})
                  {d.required ? ' *' : ''}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={inputs[d.code] ?? ''}
                  onChange={(e) => setInputs((prev) => ({ ...prev, [d.code]: e.target.value }))}
                  placeholder={`যেমন: ${toBnDigits(unit === 'in' ? d.minIn + 6 : Math.round((d.minIn + 6) * 2.54))}`}
                  className="w-full border border-line-strong rounded-md px-3 min-h-[44px] bg-white tabular-nums"
                />
                <span className="text-xs text-ink-muted">{d.guideBn}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="mb-4 p-3 rounded-md bg-danger-soft text-danger text-sm">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={submitting}
          onClick={handleAddToBag}
          className="bg-forest hover:bg-forest-hover disabled:opacity-60 text-white font-semibold px-6 min-h-[48px] rounded-md cursor-pointer"
        >
          {submitting ? 'যোগ হচ্ছে...' : 'ব্যাগে যোগ করুন'}
        </button>
        <button
          type="button"
          onClick={() => navigate('/measurement-guide')}
          className="border border-line-strong text-ink px-5 min-h-[48px] rounded-md text-sm cursor-pointer"
        >
          মাপের গাইড দেখুন
        </button>
      </div>
    </div>
  );
}
