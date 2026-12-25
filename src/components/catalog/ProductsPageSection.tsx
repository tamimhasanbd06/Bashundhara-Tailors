import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCw, Search, SlidersHorizontal, X } from 'lucide-react';
import { formatBdtFromMinor, toBnDigits } from '../../domain/format';
import { GarmentCategory, Product } from '../../domain/types';
import { tailorService } from '../../services';
import { useApp } from '../../state/AppContext';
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
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10">
      {/* শিরোনাম */}
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-ink mb-2">সকল পোশাক</h1>
        <p className="text-sm text-ink-muted">
          ধরন, রং ও সর্বোচ্চ সেলাই মজুরি দিয়ে খুঁজুন। কাপড়ের দাম আলাদাভাবে হিসাব করা হয়।
        </p>
      </div>

      {/* উপাদান ০১ • অনুসন্ধান */}
      <section aria-label="অনুসন্ধান ও ছাঁকনি" className="mb-8 space-y-3">
        {/* মোবাইলে 'ছাঁকুন' ও ডানে সাজানো */}
        <div className="flex items-center justify-between gap-3 md:hidden">
          <button
            type="button"
            aria-expanded={mobileFilterOpen}
            aria-controls="bt-catalog-filters"
            onClick={() => setMobileFilterOpen((v) => !v)}
            className="inline-flex items-center gap-2 border border-line-strong bg-ivory-surface text-ink px-4 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-forest" aria-hidden="true" />
            <span>
              ছাঁকুন{activeFilterCount > 0 ? ` (${toBnDigits(activeFilterCount)})` : ''}
            </span>
          </button>

          <label className="sr-only" htmlFor="bt-sort-mobile">
            সাজান
          </label>
          <select
            id="bt-sort-mobile"
            value={filters.sort}
            onChange={(e) => updateFilters({ sort: e.target.value as CatalogSort })}
            className="border border-line-strong rounded-[10px] px-3 min-h-[44px] bg-ivory-surface text-ink text-sm"
          >
            <option value="featured">প্রস্তাবিত</option>
            <option value="price_asc">কম দাম আগে</option>
            <option value="price_desc">বেশি দাম আগে</option>
          </select>
        </div>

        {/* ফিল্টার বার: বাঁয়ে অনুসন্ধান ও ফিল্টার, ডানে ‘কম দাম আগে’ */}
        <div
          id="bt-catalog-filters"
          className={`${
            mobileFilterOpen ? 'grid' : 'hidden'
          } md:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr] gap-3 p-4 border border-line rounded-[14px] bg-ivory-surface items-end`}
        >
          <div className="space-y-1">
            <label htmlFor="bt-catalog-q" className="block text-xs font-medium text-ink-muted">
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

          <div className="space-y-1">
            <label htmlFor="bt-catalog-cat" className="block text-xs font-medium text-ink-muted">
              ধরন
            </label>
            <select
              id="bt-catalog-cat"
              value={filters.category}
              onChange={(e) => updateFilters({ category: e.target.value as GarmentCategory | '' })}
              className="w-full border border-line-strong rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm"
            >
              <option value="">সব ধরন</option>
              <option value="panjabi">পাঞ্জাবি</option>
              <option value="jubba">জুব্বা</option>
              <option value="pajama">পায়জামা</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="bt-catalog-color" className="block text-xs font-medium text-ink-muted">
              রং
            </label>
            <select
              id="bt-catalog-color"
              value={filters.color}
              onChange={(e) => updateFilters({ color: e.target.value })}
              className="w-full border border-line-strong rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm"
            >
              <option value="">সব রং</option>
              {CATALOG_COLOR_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="bt-catalog-wage" className="block text-xs font-medium text-ink-muted">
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

          <div className="hidden md:block space-y-1">
            <label htmlFor="bt-catalog-sort" className="block text-xs font-medium text-ink-muted">
              সাজান
            </label>
            <select
              id="bt-catalog-sort"
              value={filters.sort}
              onChange={(e) => updateFilters({ sort: e.target.value as CatalogSort })}
              className="w-full border border-line-strong rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm"
            >
              <option value="featured">প্রস্তাবিত</option>
              <option value="price_asc">কম দাম আগে</option>
              <option value="price_desc">বেশি দাম আগে</option>
            </select>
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
              className="inline-flex items-center gap-1 text-forest font-medium hover:underline cursor-pointer min-h-[36px]"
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 bg-forest-soft/50 rounded-[14px] border border-line animate-pulse"
              />
            ))}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => {
              const orderable = isProductOrderable(product);
              return (
                <article
                  key={product.id}
                  className="flex flex-col border border-line rounded-[14px] overflow-hidden bg-ivory-surface"
                >
                  <ProductSpriteTile
                    cell={getCatalogSpriteByType(product)}
                    alt={product.nameBn}
                    swatchHex={product.visualTone}
                    className="w-full aspect-square"
                  />
                  <div className="p-5 flex flex-col flex-1">
                    <div className="text-xs text-ink-muted mb-1">
                      {product.code} · {product.categoryLabelBn} · {product.colorBn}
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
                        className="w-full bg-forest hover:bg-forest-hover text-white min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer transition-colors"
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
