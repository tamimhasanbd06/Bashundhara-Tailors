import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, RotateCw, Scissors, X } from 'lucide-react';
import { toBnDigits } from '../../domain/format';
import { Fabric } from '../../domain/types';
import { tailorService } from '../../services';
import { useApp } from '../../state/AppContext';
import { DemoNotice, MoneyText } from '../DesignPrimitives';
import { CustomSelect, CustomSelectOption } from '../forms';
import { ProductSpriteTile } from '../home/HomeAssets';
import { LuxuryModal } from '../ui/LuxuryOverlay';
import {
  buildCustomerFabricHref,
  buildFabricQueryString,
  FABRIC_COLOR_OPTIONS,
  FABRIC_RETAIL_POLICY_NOTES,
  getCatalogFabricSpriteCell,
  isFabricAvailable,
  parseFabricColorQuery,
} from './fabricsHelpers';
import { HeritageFabricsBand } from './HeritageFabricsBand';

const FABRIC_COLOR_SELECT_OPTIONS: readonly CustomSelectOption<string>[] = [
  { value: '', labelBn: 'সব রং' },
  ...FABRIC_COLOR_OPTIONS.map((c) => ({ value: c, labelBn: c })),
];

function FabricCardImage({
  src,
  alt,
  swatchHex,
}: {
  src: string;
  alt: string;
  swatchHex?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <ProductSpriteTile
        cell={null}
        alt={alt}
        swatchHex={swatchHex}
        className="w-full aspect-[4/3]"
      />
    );
  }
  return (
    <div className="relative w-full aspect-[4/3] overflow-hidden bg-sand/40 border-b border-line/70">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="bt-img-zoom w-full h-full object-cover"
      />
    </div>
  );
}

/**
 * বসুন্ধরা টেইলার্স — ০৩-ক্যাটালগ / ০৩-কাপড়ের-ক্যাটালগ (/fabrics)
 * ক্রম: শিরোনাম ও রং ছাঁকনি → ০১ কাপড়ের কার্ড (৪র্থ ঘর কেবল F1) → ০২ খুচরা বিক্রি ও নিজের কাপড়ের নীতি।
 * UI থেকে সরাসরি fetch বা localStorage নিষিদ্ধ; কেবল tailorService পোর্ট ব্যবহৃত।
 */
export function FabricsPageSection() {
  const { route, navigate, setDraft } = useApp();
  const [color, setColor] = useState<string>(() => parseFabricColorQuery(route.params));
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [previewFabric, setPreviewFabric] = useState<Fabric | null>(null);
  const requestSeq = useRef(0);

  // বাইরের লিংক থেকে query param বদলালে সিঙ্ক রাখা
  const routeColor = parseFabricColorQuery(route.params);
  useEffect(() => {
    setColor((prev) => (prev === routeColor ? prev : routeColor));
  }, [routeColor]);

  const updateColor = useCallback((nextColor: string) => {
    setColor(nextColor);
    if (typeof window !== 'undefined') {
      const targetUrl = `/fabrics${buildFabricQueryString(nextColor)}`;
      if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
        window.history.replaceState(null, '', targetUrl);
      }
    }
  }, []);

  const loadFabrics = useCallback(async (selectedColor: string) => {
    const seq = (requestSeq.current += 1);
    setLoading(true);
    setError(null);
    try {
      const list = await tailorService.listFabrics(selectedColor || undefined);
      if (requestSeq.current !== seq) return;
      setFabrics(list);
    } catch {
      if (requestSeq.current !== seq) return;
      setError('কাপড়ের তালিকা লোড করা যায়নি। আপনার নির্বাচিত রং রেখেই আবার চেষ্টা করুন।');
    } finally {
      if (requestSeq.current === seq) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadFabrics(color);
  }, [color, loadFabrics]);

  return (
    <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 md:py-12 space-y-10 bt-fade-in">
      {/* শিরোনাম ও রং ছাঁকনি */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-display text-3xl md:text-4xl font-bold text-ink">কাপড়ের ক্যাটালগ</h1>
          <p className="text-sm md:text-base text-ink-muted max-w-[65ch]">
            দোকান থেকে কাপড় নিলে প্রতি গজের বিক্রয়মূল্য ও প্রাপ্যতা নিচে দেখুন। ক্রয়মূল্য গোপন রাখা হয় এবং সেলাই মজুরি আলাদাভাবে হিসাব করা হয়।
          </p>
        </div>

        <div className="flex items-end gap-2 shrink-0">
          <div className="min-w-[170px]">
            <CustomSelect
              id="bt-fabric-color"
              label="রং অনুযায়ী ছাঁকুন"
              value={color}
              options={FABRIC_COLOR_SELECT_OPTIONS}
              onChange={(nextColor) => updateColor(nextColor)}
            />
          </div>
          {color && (
            <button
              type="button"
              onClick={() => updateColor('')}
              className="inline-flex items-center gap-1 border border-line rounded-[10px] px-3 min-h-[44px] text-xs font-medium text-forest hover:bg-forest-soft cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>মুছুন</span>
            </button>
          )}
        </div>
      </div>

      {/* ফলাফল সংখ্যা */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted border-b border-line pb-3">
        <span aria-live="polite" className="tabular-nums">
          {loading
            ? 'কাপড়ের তালিকা লোড হচ্ছে…'
            : error
              ? 'তথ্য লোড করা যায়নি'
              : `${toBnDigits(fabrics.length)}টি কাপড় পাওয়া গেছে`}
        </span>
        <span>অনুমোদিত কাপড়ের নমুনা ও সোয়াচ ছবি দেখানো হচ্ছে; আলোভেদে রঙ সামান্য ভিন্ন হতে পারে।</span>
      </div>

      {/* উপাদান ০১ • কাপড়ের কার্ড */}
      <section aria-label="কাপড়ের তালিকা">
        {error ? (
          <div
            role="alert"
            className="py-12 px-5 text-center border border-danger/40 rounded-[14px] bg-danger-soft space-y-4"
          >
            <p className="text-sm font-medium text-danger">{error}</p>
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadFabrics(color)}
              className="inline-flex items-center gap-2 bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
              <span>আবার চেষ্টা করুন</span>
            </button>
          </div>
        ) : loading ? (
          <div
            className="md:min-h-[680px] grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 xl:gap-6"
            aria-busy="true"
            data-testid="fabrics-grid-skeleton"
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="rounded-[13px] border border-line/60 bg-ivory-surface/75 overflow-hidden"
              >
                <div className="aspect-[4/3] w-full bg-sand/55 animate-pulse" />
                <div className="p-3.5 space-y-2.5">
                  <div className="h-3.5 w-16 rounded bg-sand/45 animate-pulse" />
                  <div className="h-4 w-4/5 rounded bg-sand/60 animate-pulse" />
                  <div className="h-3.5 w-2/3 rounded bg-sand/40 animate-pulse" />
                  <div className="h-9 w-full rounded-[9px] bg-sand/50 animate-pulse mt-1" />
                </div>
              </div>
            ))}
            <span className="sr-only">কাপড়ের তালিকা লোড হচ্ছে…</span>
          </div>
        ) : fabrics.length === 0 ? (
          <div className="py-16 px-4 text-center border border-line rounded-[14px] bg-ivory-surface space-y-3">
            <p className="text-lg font-semibold text-ink">এই রঙের কাপড় পাওয়া যায়নি</p>
            <p className="text-sm text-ink-muted">
              অন্য রং নির্বাচন করুন অথবা সব কাপড় দেখতে ছাঁকনি মুছে দিন।
            </p>
            <button
              type="button"
              onClick={() => updateColor('')}
              className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer mt-2"
            >
              সব রং দেখুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 xl:gap-6">
            {fabrics.map((fab) => {
              const spriteCell = getCatalogFabricSpriteCell(fab);
              const available = isFabricAvailable(fab);
              return (
                <article
                  key={fab.id}
                  data-testid="bt-compact-fabric-card"
                  className="group bt-compact-card flex flex-col overflow-hidden"
                >
                  <div className="relative">
                    {fab.imageSrc ? (
                      <FabricCardImage
                        src={fab.imageSrc}
                        alt={`${fab.nameBn} — ${fab.colorBn}`}
                        swatchHex={fab.swatchHex}
                      />
                    ) : (
                      <ProductSpriteTile
                        cell={spriteCell}
                        alt={`${fab.nameBn} — ${fab.colorBn}`}
                        swatchHex={fab.swatchHex}
                        showSampleTag={Boolean(spriteCell)}
                        className="w-full aspect-[4/3]"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setPreviewFabric(fab)}
                      aria-label={`${fab.nameBn} প্রিভিউ`}
                      data-testid="bt-fabric-preview-btn"
                      className="absolute right-2 bottom-2 min-h-[34px] px-2 sm:px-2.5 rounded-[8px] bg-ivory-surface/95 hover:bg-midnight text-ink hover:text-ivory border border-gold-border/70 text-[11px] font-semibold inline-flex items-center gap-1 shadow-sm transition-all cursor-pointer opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="hidden sm:inline">প্রিভিউ</span>
                    </button>
                  </div>

                  <div className="p-2.5 sm:p-3.5 flex flex-col flex-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted mb-0.5">
                      <span className="tabular-nums truncate">{fab.code}</span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 rounded-full border border-line-strong inline-block shrink-0"
                          style={{ backgroundColor: fab.swatchHex }}
                        />
                        <span className="truncate max-w-[70px] sm:max-w-none">{fab.colorBn}</span>
                      </span>
                    </div>

                    <h2 className="font-serif font-semibold text-sm sm:text-[15px] text-ink mb-1.5 line-clamp-1">
                      <button
                        type="button"
                        onClick={() => setPreviewFabric(fab)}
                        className="hover:text-forest transition-colors cursor-pointer text-left"
                      >
                        {fab.nameBn}
                      </button>
                    </h2>

                    <div className="flex items-center justify-between text-[11px] text-ink-muted mb-2 tabular-nums">
                      <span>{toBnDigits(fab.widthIn)}″ বহর</span>
                      <span className={available ? 'text-forest font-medium' : 'text-danger font-medium'}>
                        {available ? `${toBnDigits(fab.availableYards)} গজ` : 'স্টক শেষ'}
                      </span>
                    </div>

                    <div className="font-bold text-sm sm:text-[15px] text-ink mb-2.5 mt-auto tabular-nums">
                      <MoneyText minor={fab.pricePerYardMinor} />
                      <span className="text-[11px] font-normal text-ink-muted"> / গজ</span>
                    </div>

                    {available ? (
                      <button
                        type="button"
                        onClick={() => {
                          setDraft((prev) => ({
                            ...prev,
                            fabricSource: 'shop',
                            fabricId: fab.id,
                          }));
                          navigate('/custom-order');
                        }}
                        className="bt-btn-lift w-full border border-forest text-forest bg-ivory-surface hover:bg-forest hover:text-white min-h-[40px] rounded-[9px] text-xs font-semibold cursor-pointer transition-colors"
                      >
                        এই কাপড় নেব
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full border border-line bg-ivory text-ink-subtle min-h-[40px] rounded-[9px] text-xs font-medium cursor-not-allowed"
                      >
                        {fab.published ? 'স্টক শেষ' : 'অর্ডার অযোগ্য'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <HeritageFabricsBand />

      {/* উপাদান ০২ • খুচরা বিক্রি ও নিজের কাপড়ের নীতি */}
      <section
        aria-label="খুচরা বিক্রি ও কাপড়ের নীতি"
        className="border border-line rounded-[14px] bg-ivory-surface p-6 md:p-8 space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-line pb-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink">
              নিজের কাপড় আছে? সেলাইয়ের অর্ডার দিন
            </h2>
            <p className="text-sm text-ink-muted mt-1">
              দোকান থেকে কাপড় কেনার বাধ্যবাধকতা নেই—আপনার পছন্দের কাপড়েও তৈরি করতে পারবেন।
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDraft((prev) => ({ ...prev, fabricSource: 'customer', fabricId: undefined }));
              navigate(buildCustomerFabricHref());
            }}
            className="inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-hover text-white px-5 min-h-[48px] rounded-[10px] text-sm font-semibold whitespace-nowrap cursor-pointer shrink-0"
          >
            <Scissors className="w-4 h-4" aria-hidden="true" />
            <span>নিজের কাপড়ে অর্ডার করুন</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {FABRIC_RETAIL_POLICY_NOTES.map((note) => (
            <div key={note.id} className="space-y-1.5 border border-line rounded-[12px] bg-ivory/60 p-5">
              <h3 className="text-sm font-semibold text-ink">{note.titleBn}</h3>
              <p className="text-xs text-ink-muted leading-relaxed">{note.descBn}</p>
            </div>
          ))}
        </div>
      </section>

      <DemoNotice />

      <LuxuryModal
        open={Boolean(previewFabric)}
        onClose={() => setPreviewFabric(null)}
        size="md"
        mobileSheet
        title={previewFabric?.nameBn}
        subtitle={previewFabric ? `${previewFabric.code} · ${previewFabric.colorBn}` : undefined}
        closeLabel="বন্ধ করুন"
        testId="bt-fabric-preview-modal"
      >
        {previewFabric && (
          <div className="p-4 sm:p-5 space-y-4">
            <div className="rounded-[12px] overflow-hidden border border-line aspect-[16/10] bg-sand/40">
              {previewFabric.imageSrc ? (
                <img
                  src={previewFabric.imageSrc}
                  alt={`${previewFabric.nameBn} — ${previewFabric.colorBn}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ProductSpriteTile
                  cell={getCatalogFabricSpriteCell(previewFabric)}
                  alt={previewFabric.nameBn}
                  swatchHex={previewFabric.swatchHex}
                  className="w-full h-full"
                />
              )}
            </div>
            <dl className="grid grid-cols-2 gap-2.5 text-xs tabular-nums">
              <div className="p-2.5 rounded-[10px] bg-ivory border border-line">
                <dt className="text-ink-muted">ধরন</dt>
                <dd className="font-semibold text-ink mt-0.5">{previewFabric.typeBn}</dd>
              </div>
              <div className="p-2.5 rounded-[10px] bg-ivory border border-line">
                <dt className="text-ink-muted">বহর (প্রস্থ)</dt>
                <dd className="font-semibold text-ink mt-0.5">{toBnDigits(previewFabric.widthIn)} ইঞ্চি</dd>
              </div>
              <div className="p-2.5 rounded-[10px] bg-ivory border border-line">
                <dt className="text-ink-muted">প্রাপ্য মজুত</dt>
                <dd className={`font-semibold mt-0.5 ${isFabricAvailable(previewFabric) ? 'text-forest' : 'text-danger'}`}>
                  {isFabricAvailable(previewFabric) ? `${toBnDigits(previewFabric.availableYards)} গজ` : 'স্টক শেষ'}
                </dd>
              </div>
              <div className="p-2.5 rounded-[10px] bg-ivory border border-line">
                <dt className="text-ink-muted">মূল্য / গজ</dt>
                <dd className="font-bold text-ink mt-0.5">
                  <MoneyText minor={previewFabric.pricePerYardMinor} />
                </dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                disabled={!isFabricAvailable(previewFabric)}
                onClick={() => {
                  const fab = previewFabric;
                  setPreviewFabric(null);
                  setDraft((prev) => ({ ...prev, fabricSource: 'shop', fabricId: fab.id }));
                  navigate('/custom-order');
                }}
                className="flex-1 min-h-[46px] px-4 rounded-[10px] bg-forest hover:bg-forest-hover text-ivory text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                এই কাপড় দিয়ে অর্ডার করুন
              </button>
              <button
                type="button"
                onClick={() => setPreviewFabric(null)}
                className="min-h-[46px] px-4 rounded-[10px] border border-line-strong text-ink text-sm font-medium cursor-pointer hover:bg-ivory"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        )}
      </LuxuryModal>
    </div>
  );
}
