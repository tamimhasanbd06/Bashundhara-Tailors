import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw, Trash2, Upload } from 'lucide-react';
import { formatBdtFromMinor, toBnDigits } from '../../domain/format';
import { DesignOption, Fabric, Product, Wearer } from '../../domain/types';
import { tailorService } from '../../services';
import { useApp } from '../../state/AppContext';
import { DemoNotice, MoneyText } from '../DesignPrimitives';
import { ProductSpriteTile } from '../home/HomeAssets';
import { getFabricSpriteCell, getProductSpriteCell } from '../home/homeHelpers';
import {
  computeCustomOrderTotals,
  isOrderFabricSelectable,
  validateReferencePhoto,
} from './customOrderHelpers';

/**
 * বসুন্ধরা টেইলার্স — ০৪-কাস্টম-অর্ডার / কাস্টম নকশা বিল্ডার (/custom-order)
 * ক্রম: ০১ পরিধানকারী ও পোশাক → ০২ কাপড়ের উৎস → ০৩ নকশা → ০৪ রেফারেন্স ও নোট → ০৫ সংক্ষিপ্ত বিল।
 * UI থেকে সরাসরি fetch বা localStorage নিষিদ্ধ; কেবল tailorService পোর্ট ব্যবহৃত।
 */
export function CustomOrderPageSection() {
  const { route, navigate, draft, setDraft, showToast } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [options, setOptions] = useState<DesignOption[]>([]);
  const [wearers, setWearers] = useState<Wearer[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const loadSeq = useRef(0);

  const loadInitialData = useCallback(async () => {
    const seq = (loadSeq.current += 1);
    setLoading(true);
    setError(null);
    try {
      const [p, f, w] = await Promise.all([
        tailorService.listProducts(),
        tailorService.listFabrics(),
        tailorService.listWearers(),
      ]);
      if (loadSeq.current !== seq) return;
      setProducts(p);
      setFabrics(f);
      setWearers(w);

      const paramProduct = route.params.productId
        ? p.find((x) => x.id === route.params.productId)
        : undefined;
      const paramFabric = route.params.fabricId
        ? f.find((x) => x.id === route.params.fabricId && isOrderFabricSelectable(x))
        : undefined;

      setDraft((prev) => {
        const next = { ...prev };
        let changed = false;

        if (paramProduct && (prev.productId !== paramProduct.id || prev.category !== paramProduct.category)) {
          next.productId = paramProduct.id;
          next.category = paramProduct.category;
          next.measurementValues = {};
          if (prev.category !== paramProduct.category) {
            next.design = {};
          }
          changed = true;
        }
        if (route.params.source === 'customer' && (prev.fabricSource !== 'customer' || prev.fabricId)) {
          next.fabricSource = 'customer';
          next.fabricId = undefined;
          changed = true;
        } else if (paramFabric && (prev.fabricSource !== 'shop' || prev.fabricId !== paramFabric.id)) {
          next.fabricSource = 'shop';
          next.fabricId = paramFabric.id;
          changed = true;
        }
        if (w.length > 0 && !w.some((item) => item.id === prev.wearerId)) {
          next.wearerId = w[0].id;
          next.wearerNameBn = w[0].displayName;
          changed = true;
        }
        return changed ? next : prev;
      });
    } catch {
      if (loadSeq.current !== seq) return;
      setError('পোশাক ও কাপড়ের তথ্য লোড করা যায়নি। সংযোগ যাচাই করে আবার চেষ্টা করুন।');
    } finally {
      if (loadSeq.current === seq) {
        setLoading(false);
      }
    }
  }, [route.params.productId, route.params.fabricId, route.params.source, setDraft]);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  const product = useMemo(
    () => products.find((p) => p.id === draft.productId) ?? products[0],
    [products, draft.productId],
  );

  useEffect(() => {
    if (!product) return;
    let active = true;
    tailorService
      .getDesignOptions(product.category)
      .then((list) => {
        if (active) setOptions(list);
      })
      .catch(() => {
        if (active) setOptions([]);
      });
    return () => {
      active = false;
    };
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

  const totals = useMemo(
    () =>
      computeCustomOrderTotals({
        product,
        fabric: selectedFabric,
        fabricSource: draft.fabricSource,
        design: draft.design,
        options,
      }),
    [product, selectedFabric, draft.fabricSource, draft.design, options],
  );

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateReferencePhoto(file);
    if (!validation.valid) {
      setPhotoError(validation.error);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (draft.referencePhotoUrl) URL.revokeObjectURL(draft.referencePhotoUrl);
    const url = URL.createObjectURL(file);
    setDraft((prev) => ({ ...prev, referencePhotoUrl: url, referencePhotoName: file.name }));
    showToast('রেফারেন্স ছবি প্রিভিউতে যোগ হয়েছে (ডেমো মেমরি)');
  };

  const handleRemovePhoto = () => {
    if (draft.referencePhotoUrl) URL.revokeObjectURL(draft.referencePhotoUrl);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setPhotoError(null);
    setDraft((prev) => ({ ...prev, referencePhotoUrl: null, referencePhotoName: null }));
  };

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 space-y-6" aria-busy="true">
        <div className="h-9 w-72 bg-forest-soft/60 rounded animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-36 bg-forest-soft/50 rounded-[14px] border border-line animate-pulse" />
            <div className="h-52 bg-forest-soft/50 rounded-[14px] border border-line animate-pulse" />
            <div className="h-60 bg-forest-soft/50 rounded-[14px] border border-line animate-pulse" />
          </div>
          <div className="h-96 bg-forest-soft/50 rounded-[14px] border border-line animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-12">
        <div
          role="alert"
          className="max-w-xl mx-auto py-12 px-6 text-center border border-danger/40 rounded-[14px] bg-danger-soft space-y-4"
        >
          <h1 className="font-display text-2xl font-bold text-ink">তথ্য লোড করা যায়নি</h1>
          <p className="text-sm text-danger">{error}</p>
          <button
            type="button"
            onClick={() => void loadInitialData()}
            className="inline-flex items-center gap-2 bg-forest hover:bg-forest-hover text-white px-6 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
            <span>আবার চেষ্টা করুন</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink mb-2">নিজের মাপে পোশাক বানান</h1>
        <p className="text-sm text-ink-muted">
          পরিধানকারী, কাপড়ের উৎস ও নকশা বাছুন। ডানের সংক্ষিপ্ত বিল সাথে সাথে হালনাগাদ হবে।
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* ০১ • পরিধানকারী ও পোশাক */}
          <section
            aria-label="পরিধানকারী ও পোশাক"
            className="border border-line rounded-[14px] bg-ivory-surface p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-ink">১. কার জন্য ও কোন পোশাক?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="bt-co-product" className="block text-sm font-medium text-ink">
                  পোশাক বাছুন
                </label>
                <select
                  id="bt-co-product"
                  value={product?.id ?? ''}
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
                  className="w-full border border-line-strong rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nameBn} ({formatBdtFromMinor(p.stitchingMinor)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="bt-co-wearer" className="block text-sm font-medium text-ink">
                  কার জন্য বানাবেন?
                </label>
                <select
                  id="bt-co-wearer"
                  value={draft.wearerId}
                  onChange={(e) => {
                    const w = wearers.find((x) => x.id === e.target.value);
                    setDraft((prev) => ({
                      ...prev,
                      wearerId: e.target.value,
                      wearerNameBn: w?.displayName ?? 'নিজের জন্য',
                      measurementValues: {},
                    }));
                  }}
                  className="w-full border border-line-strong rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm"
                >
                  {wearers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.displayName} ({w.relationshipLabelBn})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* ০২ • কাপড়ের উৎস */}
          <section
            aria-label="কাপড়ের উৎস"
            className="border border-line rounded-[14px] bg-ivory-surface p-6 space-y-5"
          >
            <h2 className="font-display text-xl font-bold text-ink">২. কাপড়ের উৎস</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={draft.fabricSource === 'customer'}
                onClick={() =>
                  setDraft((prev) => ({ ...prev, fabricSource: 'customer', fabricId: undefined }))
                }
                className={`p-4 border rounded-[10px] text-left cursor-pointer transition-colors min-h-[68px] ${
                  draft.fabricSource === 'customer'
                    ? 'border-forest bg-forest-soft text-forest font-semibold'
                    : 'border-line bg-white text-ink hover:border-forest'
                }`}
              >
                <div>নিজের কাপড় দেব</div>
                <div className="text-xs font-normal text-ink-muted mt-1">
                  কাপড়ের মূল্য শূন্য • আলাদা হেফাজত ট্যাগে জমা
                </div>
              </button>
              <button
                type="button"
                aria-pressed={draft.fabricSource === 'shop'}
                onClick={() => {
                  const firstAvailable = fabrics.find((f) => isOrderFabricSelectable(f));
                  setDraft((prev) => ({
                    ...prev,
                    fabricSource: 'shop',
                    fabricId:
                      prev.fabricId && fabrics.some((f) => f.id === prev.fabricId && isOrderFabricSelectable(f))
                        ? prev.fabricId
                        : firstAvailable?.id,
                  }));
                }}
                className={`p-4 border rounded-[10px] text-left cursor-pointer transition-colors min-h-[68px] ${
                  draft.fabricSource === 'shop'
                    ? 'border-forest bg-forest-soft text-forest font-semibold'
                    : 'border-line bg-white text-ink hover:border-forest'
                }`}
              >
                <div>দোকান থেকে নেব</div>
                <div className="text-xs font-normal text-ink-muted mt-1">
                  প্রতি গজের দর ও প্রাপ্যতা অনুযায়ী বাছুন
                </div>
              </button>
            </div>

            {draft.fabricSource === 'customer' ? (
              <div className="space-y-1.5">
                <label htmlFor="bt-co-fabric-note" className="block text-sm font-medium text-ink">
                  নিজের কাপড়ের বিবরণ (ঐচ্ছিক)
                </label>
                <input
                  id="bt-co-fabric-note"
                  type="text"
                  value={draft.customerFabricNote}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, customerFabricNote: e.target.value }))
                  }
                  placeholder="যেমন: সাদা সুতি কাপড় ৩ গজ"
                  className="w-full border border-line-strong rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {fabrics.map((fab) => {
                  const selectable = isOrderFabricSelectable(fab);
                  const active = draft.fabricId === fab.id && selectable;
                  const sprite = getFabricSpriteCell(fab);
                  return (
                    <button
                      key={fab.id}
                      type="button"
                      disabled={!selectable}
                      aria-pressed={active}
                      onClick={() => setDraft((prev) => ({ ...prev, fabricId: fab.id }))}
                      className={`p-3 border rounded-[10px] flex items-center gap-3 text-left transition-colors min-h-[64px] ${
                        !selectable
                          ? 'border-line bg-ivory text-ink-subtle opacity-70 cursor-not-allowed'
                          : active
                            ? 'border-forest bg-forest-soft cursor-pointer'
                            : 'border-line bg-white hover:border-forest cursor-pointer'
                      }`}
                    >
                      {sprite ? (
                        <ProductSpriteTile
                          cell={sprite}
                          alt={fab.nameBn}
                          swatchHex={fab.swatchHex}
                          className="w-12 h-12 rounded-[8px] border border-line shrink-0"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="w-12 h-12 rounded-[8px] border border-line shrink-0"
                          style={{ backgroundColor: fab.swatchHex }}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-sm text-ink truncate">{fab.nameBn}</div>
                        <div className="text-xs text-ink-muted tabular-nums">
                          {selectable
                            ? `${formatBdtFromMinor(fab.pricePerYardMinor)} / গজ · প্রাপ্য ${toBnDigits(fab.availableYards)} গজ`
                            : 'স্টক শেষ'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* ০৩ • নকশা বাছাই */}
          <section
            aria-label="নকশা বাছাই"
            className="border border-line rounded-[14px] bg-ivory-surface p-6 space-y-5"
          >
            <div>
              <h2 className="font-display text-xl font-bold text-ink">৩. নকশা বাছাই</h2>
              <p className="text-xs text-ink-muted mt-1">
                পছন্দের কলার, হাতা, কাফ, বোতাম ও ফিটিং নির্বাচন করুন।
              </p>
            </div>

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
                          aria-pressed={active}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              design: { ...prev.design, [group]: item.labelBn },
                            }))
                          }
                          className={`px-3.5 min-h-[44px] rounded-[10px] border text-sm cursor-pointer transition-colors ${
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
          <section
            aria-label="বিশেষ নির্দেশনা ও নকশার ছবি"
            className="border border-line rounded-[14px] bg-ivory-surface p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-ink">৪. বিশেষ নির্দেশনা ও নকশার ছবি</h2>
            <div className="space-y-4">
              <div>
                <label className="inline-flex items-center gap-2 border border-line-strong bg-white px-4 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer hover:border-forest">
                  <Upload className="w-4 h-4 text-forest" aria-hidden="true" />
                  <span>নকশার ছবি দিন (JPEG/PNG/WebP, সর্বোচ্চ ৫ এমবি)</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
                {photoError && (
                  <p role="alert" className="text-xs font-medium text-danger mt-2">
                    {photoError}
                  </p>
                )}
                {draft.referencePhotoUrl && (
                  <div className="mt-3 flex items-center gap-4 p-3 border border-line rounded-[10px] bg-white">
                    <img
                      src={draft.referencePhotoUrl}
                      alt="রেফারেন্স নকশা"
                      className="w-16 h-16 object-cover rounded-[8px] border border-line"
                    />
                    <div className="flex-1 min-w-0 text-sm">
                      <div className="truncate font-medium text-ink">{draft.referencePhotoName}</div>
                      <div className="text-xs text-ink-muted">শুধু ব্রাউজার মেমরি প্রিভিউ (ডেমো)</div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="text-danger text-sm inline-flex items-center gap-1 min-h-[44px] px-2 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>ছবি সরান</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="bt-co-note" className="block text-sm font-medium text-ink">
                  বিশেষ অনুরোধ (কারিগরের জন্য নোট)
                </label>
                <textarea
                  id="bt-co-note"
                  rows={3}
                  value={draft.specialNote}
                  onChange={(e) => setDraft((prev) => ({ ...prev, specialNote: e.target.value }))}
                  placeholder="যেমন: হাতা একটু ঢিলেঢালা রাখবেন"
                  className="w-full border border-line-strong rounded-[10px] p-3 bg-white text-ink text-sm"
                />
              </div>
            </div>
          </section>
        </div>

        {/* ০৫ • সংক্ষিপ্ত বিল */}
        <aside
          aria-label="সংক্ষিপ্ত বিল"
          className="lg:sticky lg:top-24 border border-line rounded-[14px] bg-ivory-surface p-6 space-y-4"
        >
          {product && (
            <ProductSpriteTile
              cell={getProductSpriteCell(product)}
              alt={`${product.nameBn} — ${product.colorBn}`}
              swatchHex={product.visualTone}
              showSampleTag={Boolean(getProductSpriteCell(product))}
              className="w-full aspect-[4/3] rounded-[10px] border border-line"
            />
          )}

          <h2 className="font-display text-xl font-bold text-ink">সংক্ষিপ্ত বিল</h2>
          <dl className="space-y-2 text-sm border-b border-line pb-4">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">পোশাক</dt>
              <dd className="font-medium text-ink text-right">{product?.nameBn}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">কার জন্য</dt>
              <dd className="font-medium text-ink">{draft.wearerNameBn}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">মজুরি</dt>
              <dd>
                <MoneyText minor={totals.stitchingMinor} />
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">
                কাপড় ({draft.fabricSource === 'customer' ? 'নিজের' : `${toBnDigits(totals.yards)} গজ`})
              </dt>
              <dd>
                <MoneyText minor={totals.fabricMinor} />
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">বাড়তি কাজ</dt>
              <dd>
                <MoneyText minor={totals.extrasMinor} />
              </dd>
            </div>
          </dl>

          <div className="flex justify-between font-bold text-lg text-ink">
            <span>মোট</span>
            <MoneyText minor={totals.grandTotalMinor} />
          </div>

          <button
            type="button"
            onClick={() => navigate('/measure')}
            className="w-full bg-forest hover:bg-forest-hover text-white font-semibold min-h-[48px] rounded-[10px] text-sm cursor-pointer transition-colors"
          >
            মাপ দিন →
          </button>

          <p className="text-xs text-ink-muted leading-relaxed">
            পরবর্তী ধাপে মাপ দেওয়ার ২টি অনুমোদিত পদ্ধতি (অনলাইনে নিজে মাপ দেওয়া অথবা সরাসরি দোকানে এসে মাপ দেওয়া) বেছে ব্যাগে যোগ করতে পারবেন।
          </p>
        </aside>
      </div>

      <DemoNotice />
    </div>
  );
}
