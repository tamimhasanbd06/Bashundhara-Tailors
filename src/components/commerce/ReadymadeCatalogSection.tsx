'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type {
  ReadymadeCartItem,
  RmCategory,
  RmProductCardDto,
  RmProductDetailDto,
  RmVariant,
} from '../../domain/commerce';
import {
  addToReadymadeCart,
  getReadymadeCart,
  setDirectCheckout,
  updateReadymadeCartQty,
} from '../../services/commerceClient';
import { toBnDigits } from '../../domain/format';
import { formatMoneyLocale, t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { useDemoDb } from '../demo/DemoDbProvider';
import { CustomSelect } from '../forms/CustomSelect';

type SortKey = 'featured' | 'price_asc' | 'price_desc' | 'name_asc';
type PriceBand = 'all' | 'under_3500' | '3500_8000' | 'over_8000';
const SIZE_OPTIONS: readonly ('M' | 'L' | 'XL' | 'XXL' | 'XXXL')[] = [
  'M',
  'L',
  'XL',
  'XXL',
  'XXXL',
];

export function ReadymadeCatalogSection({
  initialCategory = 'all',
}: {
  initialCategory?: string;
}) {
  const { locale, navigate, showToast } = useApp();
  const { snapshot: demoSnapshot } = useDemoDb();
  const [categories, setCategories] = useState<RmCategory[]>([]);
  const [products, setProducts] = useState<RmProductCardDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ bn: string; en: string } | null>(null);
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  const [activeCategory, setActiveCategory] = useState(initialCategory || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [priceBand, setPriceBand] = useState<PriceBand>('all');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColorCode, setSelectedColorCode] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [bagOpen, setBagOpen] = useState(false);
  const [bagItems, setBagItems] = useState<ReadymadeCartItem[]>([]);

  // Quick View state
  const [quickSlug, setQuickSlug] = useState<string | null>(null);
  const [quickDetail, setQuickDetail] = useState<RmProductDetailDto | null>(null);
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickColorId, setQuickColorId] = useState('');
  const [quickSizeId, setQuickSizeId] = useState('');

  useEffect(() => {
    setBagItems(getReadymadeCart());
    const onUpdate = () => setBagItems(getReadymadeCart());
    window.addEventListener('bt-rm-cart-updated', onUpdate);
    return () => window.removeEventListener('bt-rm-cart-updated', onUpdate);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/commerce/readymade', { cache: 'no-store' });
        if (!res.ok) throw new Error('load failed');
        const data = (await res.json()) as {
          categories: RmCategory[];
          products: RmProductCardDto[];
        };
        if (!active) return;
        setCategories(data.categories ?? []);
        setProducts(data.products ?? []);
      } catch {
        if (!active) return;
        setError({
          bn: 'রেডিমেড পোশাক তালিকা লোড করা যায়নি। আবার চেষ্টা করুন।',
          en: 'Unable to load the readymade collection. Please try again.',
        });
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  // Fetch Quick View product detail
  useEffect(() => {
    if (!quickSlug) {
      setQuickDetail(null);
      return;
    }
    let active = true;
    const loadQuick = async () => {
      setQuickLoading(true);
      try {
        const res = await fetch(`/api/commerce/readymade/${encodeURIComponent(quickSlug)}`, {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('not found');
        const data = (await res.json()) as RmProductDetailDto;
        if (!active) return;
        setQuickDetail(data);
        const defVar = data.variants.find((v) => v.stock_qty > 0) ?? data.variants[0];
        setQuickColorId(defVar?.color_id ?? data.colors[0]?.id ?? '');
        setQuickSizeId(defVar?.size_id ?? data.sizes[0]?.id ?? '');
      } catch {
        if (!active) return;
        setQuickSlug(null);
        showToastRef.current(
          t(localeRef.current, 'পোশাকের বিস্তারিত পাওয়া যায়নি।', 'Unable to load quick view.'),
        );
      } finally {
        if (active) setQuickLoading(false);
      }
    };
    loadQuick();
    return () => {
      active = false;
    };
  }, [quickSlug]);

  // Escape handler for modals
  useEffect(() => {
    if (!bagOpen && !quickSlug) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBagOpen(false);
        setQuickSlug(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bagOpen, quickSlug]);

  const effectiveProducts = useMemo<RmProductCardDto[]>(() => {
    if (!demoSnapshot) return products;
    const overrideMap = new Map(demoSnapshot.productOverrides.map((o) => [o.product_id, o]));
    const stockByProduct = new Map<string, number>();
    for (const v of demoSnapshot.variantStock) {
      stockByProduct.set(v.product_id, (stockByProduct.get(v.product_id) ?? 0) + Math.max(0, v.stock_qty));
    }

    const overlaid = products
      .map((p) => {
        const ov = overrideMap.get(p.id);
        if (ov?.archived) return null;
        const nextMin = ov?.base_price_bdt ?? p.min_price_bdt;
        const nextMax = ov?.base_price_bdt ? Math.max(ov.base_price_bdt, p.max_price_bdt) : p.max_price_bdt;
        const demoStockTotal = stockByProduct.get(p.id);
        return {
          ...p,
          name_bn: ov?.name_bn ?? p.name_bn,
          name_en: ov?.name_en ?? p.name_en,
          min_price_bdt: nextMin,
          max_price_bdt: nextMax,
          featured: ov?.featured ?? p.featured,
          in_stock: demoStockTotal !== undefined ? demoStockTotal > 0 : p.in_stock,
        };
      })
      .filter((p): p is RmProductCardDto => p !== null);

    const tempProducts: RmProductCardDto[] = demoSnapshot.customProducts
      .filter((cp) => cp.is_active)
      .map((cp) => {
        const cat = categories.find((c) => c.slug === cp.category_slug);
        return {
          id: cp.id,
          slug: cp.slug,
          category_id: cp.category_id,
          category_slug: (cat?.slug ?? 'panjabi') as RmProductCardDto['category_slug'],
          category_name_bn: cat?.name_bn ?? cp.category_slug,
          category_name_en: cat?.name_en ?? cp.category_slug,
          name_bn: cp.name_bn,
          name_en: cp.name_en,
          short_desc_bn: cp.details_bn || 'অস্থায়ী ডেমো পণ্য (২৪ ঘণ্টা পর রিসেট হবে)',
          short_desc_en: cp.details_en || 'Temporary demo product (resets after 24h)',
          badge_bn: 'ডেমো',
          badge_en: 'Demo',
          primary_image: cp.image_url || '/assets/aistudio/image_2e2ac560.png',
          secondary_image: cp.image_url || '/assets/aistudio/image_2e2ac560.png',
          min_price_bdt: cp.base_price_bdt,
          max_price_bdt: cp.base_price_bdt,
          featured: false,
          total_stock: cp.stock_qty,
          in_stock: cp.stock_qty > 0,
          colors: [
            {
              id: `demo-color-${cp.id}`,
              code: 'forest',
              name_bn: 'ডিপ ফরেস্ট',
              name_en: 'Deep Forest',
              hex: '#0D3B2E',
            },
          ],
          sizes: ['M', 'L', 'XL'],
        };
      });

    return [...tempProducts, ...overlaid];
  }, [products, categories, demoSnapshot]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { all: effectiveProducts.length };
    for (const p of effectiveProducts) {
      map[p.category_slug] = (map[p.category_slug] ?? 0) + 1;
    }
    return map;
  }, [effectiveProducts]);

  const availableColors = useMemo(() => {
    const map = new Map<string, { code: string; name_bn: string; name_en: string; hex: string }>();
    for (const p of effectiveProducts) {
      for (const c of p.colors) {
        if (!map.has(c.code)) {
          map.set(c.code, { code: c.code, name_bn: c.name_bn, name_en: c.name_en, hex: c.hex });
        }
      }
    }
    return Array.from(map.values());
  }, [effectiveProducts]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = effectiveProducts.filter((p) => {
      if (activeCategory !== 'all' && p.category_slug !== activeCategory) return false;
      if (inStockOnly && !p.in_stock) return false;
      if (selectedSize && !p.sizes.includes(selectedSize as 'M' | 'L' | 'XL' | 'XXL' | 'XXXL')) {
        return false;
      }
      if (selectedColorCode && !p.colors.some((c) => c.code === selectedColorCode)) return false;
      if (priceBand === 'under_3500' && p.min_price_bdt >= 3500) return false;
      if (priceBand === '3500_8000' && (p.min_price_bdt < 3500 || p.min_price_bdt > 8000)) {
        return false;
      }
      if (priceBand === 'over_8000' && p.min_price_bdt <= 8000) return false;
      if (!q) return true;
      const hay =
        `${p.name_bn} ${p.name_en} ${p.short_desc_bn} ${p.short_desc_en} ${p.category_name_bn} ${p.category_name_en}`.toLowerCase();
      return hay.includes(q);
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.min_price_bdt - b.min_price_bdt);
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => b.min_price_bdt - a.min_price_bdt);
    } else if (sortBy === 'name_asc') {
      sorted.sort((a, b) =>
        (locale === 'en' ? a.name_en : a.name_bn).localeCompare(
          locale === 'en' ? b.name_en : b.name_bn,
        ),
      );
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return sorted;
  }, [
    effectiveProducts,
    activeCategory,
    inStockOnly,
    selectedSize,
    selectedColorCode,
    priceBand,
    searchQuery,
    sortBy,
    locale,
  ]);

  const activeFilterCount =
    (activeCategory !== 'all' ? 1 : 0) +
    (priceBand !== 'all' ? 1 : 0) +
    (selectedSize ? 1 : 0) +
    (selectedColorCode ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const resetAllFilters = () => {
    setActiveCategory('all');
    setSearchQuery('');
    setPriceBand('all');
    setSelectedSize('');
    setSelectedColorCode('');
    setInStockOnly(false);
    setSortBy('featured');
  };

  const quickVariant: RmVariant | undefined = useMemo(() => {
    if (!quickDetail) return undefined;
    return quickDetail.variants.find(
      (v) => v.color_id === quickColorId && v.size_id === quickSizeId,
    );
  }, [quickDetail, quickColorId, quickSizeId]);

  const quickImageUrl = useMemo(() => {
    if (!quickDetail) return '';
    return (
      quickDetail.images.find((i) => i.color_id === quickColorId)?.url ??
      quickDetail.images[0]?.url ??
      ''
    );
  }, [quickDetail, quickColorId]);

  const bagCount = bagItems.reduce((sum, i) => sum + i.qty, 0);
  const bagSubtotal = bagItems.reduce((sum, i) => sum + i.unit_price_bdt * i.qty, 0);

  const handleCheckoutBag = () => {
    if (bagItems.length === 0) return;
    setDirectCheckout({
      source: 'readymade_cart',
      created_at: new Date().toISOString(),
      readymade_items: bagItems.map((item) => ({ variant_id: item.variant_id, qty: item.qty })),
    });
    setBagOpen(false);
    navigate('/commerce-checkout');
  };

  const handleQuickAddToCart = () => {
    if (!quickDetail || !quickVariant || quickVariant.stock_qty <= 0) return;
    const cObj = quickDetail.colors.find((c) => c.id === quickVariant.color_id);
    const sObj = quickDetail.sizes.find((s) => s.id === quickVariant.size_id);
    if (!cObj || !sObj) return;
    addToReadymadeCart({
      variant_id: quickVariant.id,
      product_id: quickDetail.id,
      slug: quickDetail.slug,
      name_bn: quickDetail.name_bn,
      name_en: quickDetail.name_en,
      color_name_bn: cObj.name_bn,
      color_name_en: cObj.name_en,
      color_hex: cObj.hex,
      size_code: sObj.code,
      sku: quickVariant.sku,
      image_url: quickImageUrl,
      unit_price_bdt: quickVariant.price_bdt,
      qty: 1,
    });
    showToast(t(locale, 'রেডিমেড ব্যাগে যোগ হয়েছে।', 'Added to readymade bag.'));
  };

  const handleQuickBuyNow = () => {
    if (!quickVariant || quickVariant.stock_qty <= 0) return;
    setDirectCheckout({
      source: 'buy_now',
      created_at: new Date().toISOString(),
      readymade_items: [{ variant_id: quickVariant.id, qty: 1 }],
    });
    setQuickSlug(null);
    navigate('/commerce-checkout');
  };

  const sortOptions = useMemo(
    () => [
      { value: 'featured' as const, labelBn: t(locale, 'সাজানো: নির্বাচিত', 'Sort: Featured') },
      { value: 'price_asc' as const, labelBn: t(locale, 'দাম: কম থেকে বেশি', 'Price: Low to High') },
      { value: 'price_desc' as const, labelBn: t(locale, 'দাম: বেশি থেকে কম', 'Price: High to Low') },
      { value: 'name_asc' as const, labelBn: t(locale, 'নাম: ক–হ / A–Z', 'Name: A–Z') },
    ],
    [locale],
  );

  return (
    <div className="bg-ivory min-h-[75vh]">
      {/* Editorial Header Band */}
      <section className="bg-midnight text-ivory border-b border-gold-border/35">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-10 xl:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 md:gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.14em] text-gold-light mb-2 md:mb-3">
                {t(locale, 'রেডিমেড মেন্সওয়্যার সংগ্রহ', 'Ready-to-Wear Menswear')}
              </p>
              <h1 className="font-serif text-2xl sm:text-4xl lg:text-[3.1rem] font-semibold tracking-tight text-ivory leading-[1.12] [text-wrap:balance]">
                {t(
                  locale,
                  'নিখুঁত কাটিংয়ে প্রস্তুত রেডিমেড পোশাক',
                  'Tailored Readymade Collection',
                )}
              </h1>
              <p className="mt-2 md:mt-4 text-xs sm:text-base text-ivory/80 leading-relaxed max-w-xl">
                {t(
                  locale,
                  '৭টি ক্যাটাগরিতে ২৮টি স্বতন্ত্র ডিজাইন — প্রতিটি কার্ডে সকল রঙ, M–XXXL সাইজ ও তাৎক্ষণিক স্টক তথ্য।',
                  '28 distinct designs across 7 categories. One uncluttered card per design with live colors, M–XXXL sizing, and quick view.',
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/custom-tailoring')}
                className="hidden sm:inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-[10px] border border-gold-light/60 text-gold-light hover:bg-gold-light hover:text-midnight text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {t(locale, 'কাস্টম টেইলারিং', 'Custom Tailoring')}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                data-testid="rm-bag-trigger"
                onClick={() => setBagOpen(true)}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[46px] px-4 sm:px-5 rounded-[10px] bg-gold text-midnight hover:bg-gold-light text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span className="tabular-nums">
                  {t(locale, `ব্যাগ (${toBnDigits(bagCount)})`, `Bag (${bagCount})`)}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Category Tabs & Search/Sort Toolbar */}
      <section className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 pt-4 md:pt-8 pb-3 md:pb-4">
        <div
          role="tablist"
          aria-label={t(locale, 'পোশাকের ধরন', 'Garment categories')}
          className="bt-mobile-scroll-x flex flex-nowrap overflow-x-auto lg:flex-wrap items-center gap-2 pb-3 border-b border-line"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'all'}
            onClick={() => setActiveCategory('all')}
            className={`min-h-[44px] px-4 rounded-[10px] text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
              activeCategory === 'all'
                ? 'bg-forest text-ivory border-forest'
                : 'bg-ivory-surface text-ink-muted border-line hover:border-forest hover:text-ink'
            }`}
          >
            {t(locale, `সকল (${toBnDigits(categoryCounts.all ?? 0)})`, `All (${categoryCounts.all ?? 0})`)}
          </button>
          {categories.map((cat) => {
            const active = activeCategory === cat.slug;
            const count = categoryCounts[cat.slug] ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat.slug)}
                className={`min-h-[44px] px-4 rounded-[10px] text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-forest text-ivory border-forest'
                    : 'bg-ivory-surface text-ink-muted border-line hover:border-forest hover:text-ink'
                }`}
              >
                {locale === 'en' ? `${cat.name_en} (${count})` : `${cat.name_bn} (${toBnDigits(count)})`}
              </button>
            );
          })}
        </div>

        {/* Search, Sort & Filter Trigger Bar */}
        <div className="mt-5 flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(locale, 'ডিজাইন খুঁজুন...', 'Search designs...')}
                aria-label={t(locale, 'ডিজাইন খুঁজুন', 'Search designs')}
                className="w-full min-h-[44px] pl-10 pr-4 rounded-[10px] bg-ivory-surface border border-line text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest"
              />
            </div>

            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
              className={`min-h-[44px] px-4 rounded-[10px] border text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filtersOpen || activeFilterCount > 0
                  ? 'border-forest bg-forest-soft/50 text-forest'
                  : 'border-line bg-ivory-surface text-ink hover:border-forest'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>
                {t(locale, 'ফিল্টার', 'Filters')}
                {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </span>
            </button>
          </div>

          <div className="w-full md:w-56 shrink-0">
            <CustomSelect<SortKey>
              label={t(locale, 'সাজানো', 'Sort')}
              value={sortBy}
              options={sortOptions}
              onChange={(val) => setSortBy(val)}
            />
          </div>
        </div>

        {/* Expandable Filter Panel */}
        {filtersOpen && (
          <div className="bt-fade-in mt-4 p-5 rounded-[14px] border border-line bg-ivory-surface grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Price Band */}
            <div>
              <p className="text-xs font-semibold text-ink mb-2">
                {t(locale, 'মূল্য সীমা', 'Price Range')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', t(locale, 'সকল', 'All')],
                    ['under_3500', t(locale, '< ৳৩,৫০০', 'Under ৳3,500')],
                    ['3500_8000', t(locale, '৳৩,৫০০–৮,০০০', '৳3,500–8,000')],
                    ['over_8000', t(locale, '৳৮,০০০+', 'Over ৳8,000')],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPriceBand(key)}
                    className={`min-h-[38px] px-3 rounded-[8px] border text-xs font-medium cursor-pointer transition-colors ${
                      priceBand === key
                        ? 'bg-forest text-ivory border-forest'
                        : 'bg-ivory border-line text-ink hover:border-forest'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Size Filter */}
            <div>
              <p className="text-xs font-semibold text-ink mb-2">
                {t(locale, 'সাইজ', 'Size')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SIZE_OPTIONS.map((sz) => {
                  const active = selectedSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(active ? '' : sz)}
                      className={`min-h-[38px] min-w-[46px] px-2.5 rounded-[8px] border text-xs font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'bg-forest text-ivory border-forest'
                          : 'bg-ivory border-line text-ink hover:border-forest'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Filter */}
            <div>
              <p className="text-xs font-semibold text-ink mb-2">
                {t(locale, 'রঙ', 'Color')}
              </p>
              <div className="flex flex-wrap gap-2">
                {availableColors.map((c) => {
                  const active = selectedColorCode === c.code;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => setSelectedColorCode(active ? '' : c.code)}
                      title={locale === 'en' ? c.name_en : c.name_bn}
                      aria-label={locale === 'en' ? c.name_en : c.name_bn}
                      aria-pressed={active}
                      className={`w-9 h-9 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform ${
                        active ? 'border-forest scale-110 ring-2 ring-gold/50' : 'border-line'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    >
                      {active && (
                        <Check
                          className={`w-3.5 h-3.5 ${
                            c.hex.toLowerCase() === '#f7f5f0' || c.hex.toLowerCase() === '#efe7d8'
                              ? 'text-midnight'
                              : 'text-white'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Availability Toggle */}
            <div className="flex flex-col justify-between">
              <p className="text-xs font-semibold text-ink mb-2">
                {t(locale, 'প্রাপ্যতা', 'Availability')}
              </p>
              <button
                type="button"
                role="switch"
                aria-checked={inStockOnly}
                onClick={() => setInStockOnly((v) => !v)}
                className={`min-h-[42px] px-4 rounded-[10px] border text-xs font-semibold inline-flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  inStockOnly
                    ? 'bg-forest text-ivory border-forest'
                    : 'bg-ivory border-line text-ink hover:border-forest'
                }`}
              >
                <span>{t(locale, 'শুধু স্টকে আছে', 'In Stock Only')}</span>
                {inStockOnly && <Check className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>
          </div>
        )}

        {/* Active Filter Chips & Result Count */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-ink-muted tabular-nums">
              {t(
                locale,
                `${toBnDigits(filtered.length)}টি ইউনিক ডিজাইন`,
                `${filtered.length} unique designs`,
              )}
            </span>

            {activeCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className="inline-flex items-center gap-1.5 min-h-[30px] px-2.5 rounded-[8px] bg-forest-soft text-forest font-medium cursor-pointer"
              >
                <span>
                  {locale === 'en'
                    ? categories.find((c) => c.slug === activeCategory)?.name_en
                    : categories.find((c) => c.slug === activeCategory)?.name_bn}
                </span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
            {priceBand !== 'all' && (
              <button
                type="button"
                onClick={() => setPriceBand('all')}
                className="inline-flex items-center gap-1.5 min-h-[30px] px-2.5 rounded-[8px] bg-forest-soft text-forest font-medium cursor-pointer"
              >
                <span>{priceBand.replace('_', ' ')}</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
            {selectedSize && (
              <button
                type="button"
                onClick={() => setSelectedSize('')}
                className="inline-flex items-center gap-1.5 min-h-[30px] px-2.5 rounded-[8px] bg-forest-soft text-forest font-medium cursor-pointer"
              >
                <span>{t(locale, `সাইজ: ${selectedSize}`, `Size: ${selectedSize}`)}</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
            {selectedColorCode && (
              <button
                type="button"
                onClick={() => setSelectedColorCode('')}
                className="inline-flex items-center gap-1.5 min-h-[30px] px-2.5 rounded-[8px] bg-forest-soft text-forest font-medium cursor-pointer"
              >
                <span>
                  {locale === 'en'
                    ? availableColors.find((c) => c.code === selectedColorCode)?.name_en
                    : availableColors.find((c) => c.code === selectedColorCode)?.name_bn}
                </span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
            {inStockOnly && (
              <button
                type="button"
                onClick={() => setInStockOnly(false)}
                className="inline-flex items-center gap-1.5 min-h-[30px] px-2.5 rounded-[8px] bg-forest-soft text-forest font-medium cursor-pointer"
              >
                <span>{t(locale, 'স্টকে আছে', 'In Stock')}</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-forest underline underline-offset-4 hover:text-midnight cursor-pointer ml-1"
              >
                {t(locale, 'সব মুছুন', 'Clear All')}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Catalog Grid */}
      <section className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-6 pb-20">
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 xl:gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-[14px] border border-line bg-ivory-surface overflow-hidden animate-pulse"
              >
                <div className="aspect-[3/4] bg-forest-soft/45" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-20 bg-line rounded" />
                  <div className="h-5 w-3/4 bg-line rounded" />
                  <div className="h-4 w-full bg-line/70 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-[14px] border border-red-200 bg-red-50/70 p-8 text-center">
            <p className="text-sm text-red-900 font-medium">
              {error ? (locale === 'en' ? error.en : error.bn) : null}
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[16px] border border-line bg-ivory-surface p-14 text-center max-w-xl mx-auto">
            <p className="font-serif text-xl font-semibold text-ink">
              {t(locale, 'এই ফিল্টারে কোনো ডিজাইন পাওয়া যায়নি', 'No matching designs found')}
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              {t(
                locale,
                'ফিল্টার পরিবর্তন করে বা রিসেট করে সকল ২৮টি ডিজাইন ঘুরে দেখুন।',
                'Adjust your filters or clear all selections to browse all 28 designs.',
              )}
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-6 min-h-[46px] px-6 rounded-[10px] bg-forest text-ivory text-sm font-semibold cursor-pointer"
            >
              {t(locale, 'সকল ডিজাইন দেখুন', 'Show All Designs')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 xl:gap-6">
            {filtered.map((item) => {
              const priceText =
                item.min_price_bdt === item.max_price_bdt
                  ? formatMoneyLocale(item.min_price_bdt, locale)
                  : `${formatMoneyLocale(item.min_price_bdt, locale)} – ${formatMoneyLocale(item.max_price_bdt, locale)}`;
              const hasHoverSwap =
                Boolean(item.secondary_image) && item.secondary_image !== item.primary_image;

              return (
                <article
                  key={item.id}
                  className="group flex flex-col rounded-[14px] bg-ivory-surface border border-line hover:border-gold-border shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-elevated)] transition-all duration-300 overflow-hidden"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-sand/30">
                    <button
                      type="button"
                      onClick={() => navigate(`/readymade/${item.slug}`)}
                      className="w-full h-full block cursor-pointer text-left"
                      aria-label={locale === 'en' ? item.name_en : item.name_bn}
                    >
                      <img
                        src={item.primary_image}
                        alt={locale === 'en' ? item.name_en : item.name_bn}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover object-top transition-all duration-500 ${
                          hasHoverSwap ? 'group-hover:opacity-0' : 'group-hover:scale-105'
                        }`}
                        loading="lazy"
                      />
                      {hasHoverSwap && (
                        <img
                          src={item.secondary_image}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover object-top opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
                          loading="lazy"
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setQuickSlug(item.slug)}
                      aria-label={t(locale, 'কুইক ভিউ দেখুন', 'Quick View')}
                      className="absolute right-3 bottom-3 min-h-[40px] px-3 rounded-[8px] bg-ivory-surface/95 hover:bg-midnight text-ink hover:text-ivory border border-line/80 text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t(locale, 'কুইক ভিউ', 'Quick View')}</span>
                    </button>
                  </div>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                      <span>{locale === 'en' ? item.category_name_en : item.category_name_bn}</span>
                      {item.badge_bn && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-gold-dark">
                            {locale === 'en' ? item.badge_en : item.badge_bn}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="mt-1 font-serif text-lg font-semibold text-ink leading-snug line-clamp-1">
                      <button
                        type="button"
                        onClick={() => navigate(`/readymade/${item.slug}`)}
                        className="hover:text-forest transition-colors cursor-pointer text-left"
                      >
                        {locale === 'en' ? item.name_en : item.name_bn}
                      </button>
                    </h2>

                    <p className="mt-1 text-xs sm:text-sm text-ink-muted leading-relaxed line-clamp-2">
                      {locale === 'en' ? item.short_desc_en : item.short_desc_bn}
                    </p>

                    <div className="mt-3.5 flex items-center justify-between gap-2">
                      <div
                        className="flex items-center gap-1.5"
                        aria-label={t(locale, 'রঙের বিকল্প', 'Available colors')}
                      >
                        {item.colors.map((c) => (
                          <span
                            key={c.id}
                            title={locale === 'en' ? c.name_en : c.name_bn}
                            className="w-3.5 h-3.5 rounded-full border border-ink/20"
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-ink-muted tabular-nums">
                        {item.sizes.join(' / ')}
                      </span>
                    </div>

                    <div className="mt-auto pt-4 border-t border-line/70 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm sm:text-[15px] font-bold text-forest tabular-nums">
                          {priceText}
                        </p>
                        <p
                          className={`text-xs font-medium ${
                            item.in_stock ? 'text-ink-muted' : 'text-red-700'
                          }`}
                        >
                          {item.in_stock
                            ? t(locale, 'স্টকে আছে', 'In stock')
                            : t(locale, 'স্টক শেষ', 'Out of stock')}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate(`/readymade/${item.slug}`)}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-[10px] bg-forest hover:bg-forest-hover text-ivory text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        {t(locale, 'দেখুন', 'View')}
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Quick View Modal */}
      {quickSlug && (
        <div
          className="fixed inset-0 z-50 bg-midnight/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t(locale, 'কুইক ভিউ', 'Quick View')}
          onClick={() => setQuickSlug(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[16px] bg-ivory-surface border border-gold-border/60 shadow-2xl grid grid-cols-1 md:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            {quickLoading || !quickDetail ? (
              <div className="md:col-span-2 p-16 text-center text-sm text-ink-muted">
                {t(locale, 'তথ্য লোড হচ্ছে…', 'Loading product preview…')}
              </div>
            ) : (
              <>
                <div className="relative aspect-[3/4] md:aspect-auto bg-sand/30 overflow-hidden">
                  <img
                    src={quickImageUrl}
                    alt={locale === 'en' ? quickDetail.name_en : quickDetail.name_bn}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="p-5 sm:p-6 flex flex-col gap-4 relative">
                  <button
                    type="button"
                    onClick={() => setQuickSlug(null)}
                    aria-label={t(locale, 'বন্ধ করুন', 'Close')}
                    className="absolute right-4 top-4 w-10 h-10 rounded-[10px] border border-line inline-flex items-center justify-center hover:bg-ivory cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <div className="pr-10">
                    <p className="text-xs text-ink-muted">
                      {locale === 'en'
                        ? quickDetail.category.name_en
                        : quickDetail.category.name_bn}
                    </p>
                    <h2 className="font-serif text-2xl font-semibold text-ink leading-snug mt-0.5">
                      {locale === 'en' ? quickDetail.name_en : quickDetail.name_bn}
                    </h2>
                    <p className="text-xl font-bold text-forest tabular-nums mt-2">
                      {formatMoneyLocale(
                        quickVariant?.price_bdt ?? quickDetail.base_price_bdt,
                        locale,
                      )}
                    </p>
                    <p className="text-xs text-ink-muted font-mono mt-0.5">
                      SKU: {quickVariant?.sku ?? '—'} ·{' '}
                      {quickVariant && quickVariant.stock_qty > 0
                        ? t(
                            locale,
                            `স্টক: ${toBnDigits(quickVariant.stock_qty)}টি`,
                            `${quickVariant.stock_qty} in stock`,
                          )
                        : t(locale, 'স্টকে নেই', 'Out of stock')}
                    </p>
                  </div>

                  {/* Quick Color */}
                  <div>
                    <p className="text-xs font-semibold text-ink mb-2">
                      {t(locale, 'রঙ', 'Color')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {quickDetail.colors.map((c) => {
                        const active = c.id === quickColorId;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setQuickColorId(c.id)}
                            className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[8px] border text-xs cursor-pointer ${
                              active
                                ? 'border-forest bg-forest-soft/60 font-semibold text-ink'
                                : 'border-line bg-ivory text-ink-muted'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-ink/20"
                              style={{ backgroundColor: c.hex }}
                            />
                            {locale === 'en' ? c.name_en : c.name_bn}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Size */}
                  <div>
                    <p className="text-xs font-semibold text-ink mb-2">
                      {t(locale, 'সাইজ', 'Size')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {quickDetail.sizes.map((s) => {
                        const combo = quickDetail.variants.find(
                          (v) => v.color_id === quickColorId && v.size_id === s.id,
                        );
                        const unavail = !combo || combo.stock_qty <= 0;
                        const active = s.id === quickSizeId;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            disabled={unavail}
                            onClick={() => setQuickSizeId(s.id)}
                            className={`min-h-[40px] min-w-[52px] px-3 rounded-[8px] border text-xs font-semibold ${
                              unavail
                                ? 'opacity-40 line-through border-line cursor-not-allowed'
                                : active
                                  ? 'bg-forest text-ivory border-forest cursor-pointer'
                                  : 'bg-ivory border-line text-ink cursor-pointer hover:border-forest'
                            }`}
                          >
                            {s.code}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <p className="text-xs text-ink-muted leading-relaxed">
                    {locale === 'en' ? quickDetail.short_desc_en : quickDetail.short_desc_bn}
                  </p>

                  <div className="mt-auto space-y-2.5 pt-2">
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={!quickVariant || quickVariant.stock_qty <= 0}
                        onClick={handleQuickBuyNow}
                        className="min-h-[46px] px-4 rounded-[10px] bg-midnight hover:bg-forest text-ivory disabled:opacity-45 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
                        {t(locale, 'এখনই কিনুন', 'Buy Now')}
                      </button>
                      <button
                        type="button"
                        disabled={!quickVariant || quickVariant.stock_qty <= 0}
                        onClick={handleQuickAddToCart}
                        className="min-h-[46px] px-4 rounded-[10px] border border-forest text-forest hover:bg-forest hover:text-ivory disabled:opacity-45 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                        {t(locale, 'ব্যাগে রাখুন', 'Add to Bag')}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const target = `/readymade/${quickDetail.slug}`;
                        setQuickSlug(null);
                        navigate(target);
                      }}
                      className="w-full min-h-[40px] text-xs font-semibold text-forest hover:underline inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {t(locale, 'পূর্ণ বিস্তারিত দেখুন', 'View Full Details')}
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Slide-over Readymade Bag Drawer */}
      {bagOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-midnight/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={t(locale, 'রেডিমেড ব্যাগ', 'Readymade Bag')}
          onClick={() => setBagOpen(false)}
        >
          <div
            className="w-full max-w-md bg-ivory-surface h-full flex flex-col shadow-2xl border-l border-gold-border/50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-ink tabular-nums">
                {t(locale, `রেডিমেড ব্যাগ (${toBnDigits(bagCount)})`, `Readymade Bag (${bagCount})`)}
              </h2>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                aria-label={t(locale, 'বন্ধ করুন', 'Close')}
                className="w-11 h-11 inline-flex items-center justify-center rounded-[10px] border border-line hover:bg-ivory cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {bagItems.length === 0 ? (
                <p className="text-sm text-ink-muted py-12 text-center">
                  {t(locale, 'আপনার রেডিমেড ব্যাগ এখনো খালি।', 'Your readymade bag is currently empty.')}
                </p>
              ) : (
                bagItems.map((item) => (
                  <div
                    key={item.variant_id}
                    className="flex gap-3 p-3 rounded-[12px] border border-line bg-ivory/70"
                  >
                    <img
                      src={item.image_url}
                      alt={locale === 'en' ? item.name_en : item.name_bn}
                      className="w-20 h-24 rounded-[8px] object-cover object-top shrink-0 border border-line"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink line-clamp-1">
                        {locale === 'en' ? item.name_en : item.name_bn}
                      </p>
                      <p className="text-xs text-ink-muted mt-0.5 flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-full border border-line inline-block"
                          style={{ backgroundColor: item.color_hex }}
                        />
                        {locale === 'en' ? item.color_name_en : item.color_name_bn} · {item.size_code}
                      </p>
                      <p className="text-xs font-semibold text-forest mt-1 tabular-nums">
                        {formatMoneyLocale(item.unit_price_bdt * item.qty, locale)}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateReadymadeCartQty(item.variant_id, item.qty - 1)}
                            className="w-9 h-9 rounded-[8px] border border-line bg-ivory-surface text-sm font-bold cursor-pointer active:scale-95 transition-transform"
                            aria-label={t(locale, 'পরিমাণ কমান', 'Decrease quantity')}
                          >
                            −
                          </button>
                          <span className="text-xs font-semibold tabular-nums w-6 text-center">
                            {locale === 'en' ? item.qty : toBnDigits(item.qty)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              updateReadymadeCartQty(item.variant_id, item.qty + 1);
                              showToast(t(locale, 'পরিমাণ আপডেট হয়েছে।', 'Quantity updated.'));
                            }}
                            className="w-9 h-9 rounded-[8px] border border-line bg-ivory-surface text-sm font-bold cursor-pointer active:scale-95 transition-transform"
                            aria-label={t(locale, 'পরিমাণ বাড়ান', 'Increase quantity')}
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            updateReadymadeCartQty(item.variant_id, 0);
                            showToast(t(locale, 'পোশাকটি ব্যাগ থেকে সরানো হয়েছে।', 'Item removed from bag.'));
                          }}
                          aria-label={t(locale, 'ব্যাগ থেকে মুছুন', 'Remove item')}
                          className="w-9 h-9 inline-flex items-center justify-center rounded-[8px] border border-line/80 text-ink-muted hover:text-danger hover:border-danger/40 hover:bg-danger-soft/50 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {bagItems.length > 0 && (
              <div className="p-5 pb-6 bt-safe-bottom border-t border-line bg-ivory space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-muted">{t(locale, 'উপমোট', 'Subtotal')}</span>
                  <span className="font-bold text-ink tabular-nums">
                    {formatMoneyLocale(bagSubtotal, locale)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCheckoutBag}
                  className="w-full min-h-[48px] rounded-[10px] bg-forest hover:bg-forest-hover text-ivory text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  {t(locale, 'চেকআউটে যান', 'Proceed to Checkout')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
