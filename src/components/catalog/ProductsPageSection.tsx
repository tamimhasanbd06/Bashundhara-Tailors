import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCw, Search, SlidersHorizontal, X } from 'lucide-react';
import { formatBdtFromMinor, toBnDigits } from '../../domain/format';
import { GarmentCategory, Product } from '../../domain/types';
import { tailorService } from '../../services';
import { useApp } from '../../state/AppContext';
import { CustomSelect, CustomSelectOption } from '../forms';
import { ProductSpriteTile } from '../home/HomeAssets';
import {
  buildCatalogQueryString,
  CATALOG_COLOR_OPTIONS,
  CatalogFilterState,
  CatalogSort,
  countActiveCatalogFilters,
  DEFAULT_CATALOG_FILTERS,
  getCatalogSpriteByType,
  isProductOrderable,
  parseCatalogQuery,
  parseMaxWageInput,
} from './catalogHelpers';

const CATALOG_SORT_OPTIONS: readonly CustomSelectOption<CatalogSort>[] = [
  { value: 'featured', labelBn: 'প্রস্তাবিত' },
  { value: 'price_asc', labelBn: 'কম দাম আগে' },
  { value: 'price_desc', labelBn: 'বেশি দাম আগে' },
];

const CATALOG_CATEGORY_OPTIONS: readonly CustomSelectOption<GarmentCategory | ''>[] = [
  { value: '', labelBn: 'সব ধরন' },
  { value: 'panjabi', labelBn: 'পাঞ্জাবি' },
  { value: 'jubba', labelBn: 'জুব্বা' },
  { value: 'pajama', labelBn: 'পায়জামা' },
];

const CATALOG_COLOR_SELECT_OPTIONS: readonly CustomSelectOption<string>[] = [
  { value: '', labelBn: 'সব রং' },
  ...CATALOG_COLOR_OPTIONS.map((c) => ({ value: c, labelBn: c })),
];

function CatalogCardImage({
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
        className="w-full aspect-square"
      />
    );
  }
  return (
    <div className="relative w-full aspect-square overflow-hidden bg-sand/40 border-b border-line/70">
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
 * বসুন্ধরা টেইলার্স — ০৩-ক্যাটালগ / ০১-সকল-পোশাক
 * ক্রম: শিরোনাম → ০১ অনুসন্ধান (URL-এ নির্বাচন) → ০২ ফলাফল (৩/২ কলাম, পণ্যের-ছবি.png)।
 */
export function ProductsPageSection() {
  const { route, navigate } = useApp();
  const [filters, setFilters] = useState<CatalogFilterState>(() =>
    parseCatalogQuery(route.params),
  );
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestSeq = useRef(0);

  // বাইরের লিংক (যেমন হোমপেজ বা মেনু) থেকে query params বদলালে সিঙ্ক রাখা
  const routeKey = JSON.stringify(route.params);
  useEffect(() => {
    const parsed = parseCatalogQuery(route.params);
    setFilters((prev) => {
      if (
        prev.q === parsed.q &&
        prev.category === parsed.category &&
        prev.color === parsed.color &&
        prev.maxWageInput === parsed.maxWageInput &&
        prev.sort === parsed.sort
      ) {
        return prev;
      }
      return parsed;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  const updateUrlHash = useCallback((next: CatalogFilterState) => {
    if (typeof window === 'undefined') return;
    const targetUrl = `/products${buildCatalogQueryString(next)}`;
    if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
      window.history.replaceState(null, '', targetUrl);
    }
  }, []);

  const updateFilters = useCallback(
    (patch: Partial<CatalogFilterState>) => {
      setFilters((prev) => {
        const next = { ...prev, ...patch };
        updateUrlHash(next);
        return next;
      });
    },
    [updateUrlHash],
  );

  const wageParsed = parseMaxWageInput(filters.maxWageInput);

  const fetchProducts = useCallback(async (current: CatalogFilterState) => {
    const checkWage = parseMaxWageInput(current.maxWageInput);
    if (checkWage.error) {
      setLoading(false);
      return;
    }

    const seq = (requestSeq.current += 1);
    setLoading(true);
    setError(null);
    try {
      const list = await tailorService.listProducts({
        category: current.category,
        color: current.color,
        query: current.q,
        maxWageMinor: checkWage.minor,
        sort: current.sort,
      });
      if (requestSeq.current !== seq) return;
      setProducts(list);
    } catch {
      if (requestSeq.current !== seq) return;
      setError('পোশাকের তালিকা লোড করা যায়নি। আপনার ফিল্টার রেখেই আবার চেষ্টা করুন।');
    } finally {
      if (requestSeq.current === seq) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchProducts(filters);
  }, [filters, fetchProducts]);

  const clearFilters = () => {
    setFilters(DEFAULT_CATALOG_FILTERS);
    updateUrlHash(DEFAULT_CATALOG_FILTERS);
    setError(null);
  };

  const activeFilterCount = countActiveCatalogFilters(filters);

  return (
    <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 md:py-12 bt-fade-in">
      {/* শিরোনাম */}
      <div className="mb-7 space-y-1.5">
        <h1 className="font-display text-3xl md:text-4xl font-bold text-ink">সকল পোশাক</h1>
        <p className="text-sm md:text-base text-ink-muted max-w-[65ch]">
          ধরন, রং ও সর্বোচ্চ সেলাই মজুরি দিয়ে খুঁজুন। কাপড়ের দাম আলাদাভাবে হিসাব করা হয়।
        </p>
      </div>

      {/* উপাদান ০১ • অনুসন্ধান */}
      <section aria-label="অনুসন্ধান ও ছাঁকনি" className="mb-8 space-y-3">
        {/* মোবাইলে 'ছাঁকুন' ও ডানে সাজানো */}
        <div className="flex items-end justify-between gap-3 md:hidden">
          <button
            type="button"
            aria-expanded={mobileFilterOpen}
            aria-controls="bt-catalog-filters"
            onClick={() => setMobileFilterOpen((v) => !v)}
            className="inline-flex items-center gap-2 border border-line-strong bg-ivory-surface text-ink px-4 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4 text-forest" aria-hidden="true" />
            <span>
              ছাঁকুন{activeFilterCount > 0 ? ` (${toBnDigits(activeFilterCount)})` : ''}
            </span>
          </button>

          <div className="min-w-[165px]">
            <CustomSelect
              id="bt-sort-mobile"
              label="সাজান"
              value={filters.sort}
              options={CATALOG_SORT_OPTIONS}
              onChange={(sort) => updateFilters({ sort })}
            />
          </div>
        </div>

        {/* ফিল্টার বার: বাঁয়ে অনুসন্ধান ও ফিল্টার, ডানে ‘কম দাম আগে’ */}
        <div
          id="bt-catalog-filters"
          className={`${
            mobileFilterOpen ? 'grid' : 'hidden'
          } md:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr] gap-3 p-4 border border-line rounded-[14px] bg-ivory-surface items-end`}
        >
          <div className="space-y-1.5">
            <label htmlFor="bt-catalog-q" className="block text-sm font-medium text-ink">
              পোশাক খুঁজুন
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="bt-catalog-q"
                type="search"
                value={filters.q}
                onChange={(e) => updateFilters({ q: e.target.value })}
                placeholder="নাম বা কোড লিখুন"
                className="w-full border border-line-strong rounded-[10px] pl-9 pr-3 min-h-[44px] bg-white text-ink text-sm"
              />
            </div>
          </div>

          <CustomSelect
            id="bt-catalog-cat"
            label="ধরন"
            value={filters.category}
            options={CATALOG_CATEGORY_OPTIONS}
            onChange={(category) => updateFilters({ category })}
          />

          <CustomSelect
            id="bt-catalog-color"
            label="রং"
            value={filters.color}
            options={CATALOG_COLOR_SELECT_OPTIONS}
            onChange={(color) => updateFilters({ color })}
          />

          <div className="space-y-1.5">
            <label htmlFor="bt-catalog-wage" className="block text-sm font-medium text-ink">
              সর্বোচ্চ মজুরি (৳)
            </label>
            <input
              id="bt-catalog-wage"
              type="text"
              inputMode="decimal"
              aria-invalid={Boolean(wageParsed.error) || undefined}
              value={filters.maxWageInput}
              onChange={(e) => updateFilters({ maxWageInput: e.target.value })}
              placeholder="যেমন ৮০০"
              className={`w-full border rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm tabular-nums ${
                wageParsed.error ? 'border-danger' : 'border-line-strong'
              }`}
            />
          </div>

          <div className="hidden md:block">
            <CustomSelect
              id="bt-catalog-sort"
              label="সাজান"
              value={filters.sort}
              options={CATALOG_SORT_OPTIONS}
              onChange={(sort) => updateFilters({ sort })}
            />
          </div>
        </div>

        {wageParsed.error && (
          <p role="alert" className="text-xs font-medium text-danger">
            {wageParsed.error}
          </p>
        )}

        {/* ফলাফল সংখ্যা ও ফিল্টার মোছার দ্রুত বোতাম */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span aria-live="polite" className="tabular-nums">
            {loading
              ? 'তালিকা লোড হচ্ছে…'
              : error
                ? 'তথ্য লোড করা যায়নি'
                : `${toBnDigits(products.length)}টি পোশাক পাওয়া গেছে`}
          </span>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-forest font-medium hover:underline cursor-pointer min-h-[44px] sm:min-h-[36px]"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>সব ফিল্টার মুছুন</span>
            </button>
          )}
        </div>
      </section>

      {/* উপাদান ০২ • ফলাফল */}
      <section aria-label="পোশাকের তালিকা">
        {error ? (
          <div
            role="alert"
            className="py-12 px-5 text-center border border-danger/40 rounded-[14px] bg-danger-soft space-y-4"
          >
            <p className="text-sm font-medium text-danger">{error}</p>
            <button
              type="button"
              disabled={loading}
              onClick={() => void fetchProducts(filters)}
              className="inline-flex items-center gap-2 bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
              <span>আবার চেষ্টা করুন</span>
            </button>
          </div>
        ) : loading ? (
          <div
            aria-busy="true"
            data-testid="products-grid-skeleton"
            className="min-h-screen grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 xl:gap-6 content-start"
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
            <span className="sr-only">পোশাকের তালিকা লোড হচ্ছে…</span>
          </div>
        ) : products.length === 0 ? (
          <div className="py-16 px-4 text-center border border-line rounded-[14px] bg-ivory-surface">
            <p className="text-lg font-semibold text-ink mb-2">পোশাক পাওয়া যায়নি</p>
            <p className="text-sm text-ink-muted mb-5">
              অন্য নাম, ধরন, রং বা সর্বোচ্চ মজুরি দিয়ে আবার দেখুন।
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
            >
              সব ফিল্টার মুছুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 lg:gap-5 xl:gap-6">
            {products.map((product) => {
              const orderable = isProductOrderable(product);
              return (
                <article
                  key={product.id}
                  className="group bt-card-hover flex flex-col border border-line rounded-[14px] overflow-hidden bg-ivory-surface"
                >
                  {product.imageSrc ? (
                    <CatalogCardImage
                      src={product.imageSrc}
                      alt={product.nameBn}
                      swatchHex={product.visualTone}
                    />
                  ) : (
                    <ProductSpriteTile
                      cell={getCatalogSpriteByType(product)}
                      alt={product.nameBn}
                      swatchHex={product.visualTone}
                      className="w-full aspect-square"
                    />
                  )}
                  <div className="p-5 flex flex-col flex-1">
                    <div className="text-xs text-ink-muted mb-1 tabular-nums">
                      {product.code} · {product.styleGroupBn ?? product.categoryLabelBn} · {product.colorBn}
                    </div>
                    <h2 className="font-semibold text-lg text-ink mb-1">{product.nameBn}</h2>
                    <p className="text-sm text-ink-muted mb-3">{product.fitBn}</p>
                    <div className="text-sm tabular-nums text-ink font-semibold mb-4 mt-auto">
                      সেলাই মজুরি: {formatBdtFromMinor(product.stitchingMinor)}
                    </div>
                    {orderable ? (
                      <button
                        type="button"
                        onClick={() => navigate(`/products/${product.slug}`)}
                        className="bt-btn-lift w-full bg-forest hover:bg-forest-hover text-white border border-gold/25 hover:border-gold/70 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer transition-colors"
                      >
                        বিস্তারিত
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full border border-line bg-ivory text-ink-subtle min-h-[44px] rounded-[10px] text-sm font-medium cursor-not-allowed"
                      >
                        বন্ধ — অর্ডার অযোগ্য
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
