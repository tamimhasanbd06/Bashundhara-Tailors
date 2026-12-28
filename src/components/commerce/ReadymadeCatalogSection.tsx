'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Search, ShoppingBag, Sparkles, X } from 'lucide-react';
import type { ReadymadeCartItem, RmCategory, RmProductCardDto } from '../../domain/commerce';
import {
  getReadymadeCart,
  setDirectCheckout,
  updateReadymadeCartQty,
} from '../../services/commerceClient';
import { formatMoneyLocale, t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';

export function ReadymadeCatalogSection({
  initialCategory = 'all',
}: {
  initialCategory?: string;
}) {
  const { locale, navigate, showToast } = useApp();
  const [categories, setCategories] = useState<RmCategory[]>([]);
  const [products, setProducts] = useState<RmProductCardDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState(initialCategory || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [bagOpen, setBagOpen] = useState(false);
  const [bagItems, setBagItems] = useState<ReadymadeCartItem[]>([]);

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
        setError(
          t(
            locale,
            'রেডিমেড পোশাক তালিকা লোড করা যায়নি। আবার চেষ্টা করুন।',
            'Unable to load the readymade collection. Please try again.',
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

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCategory !== 'all' && p.category_slug !== activeCategory) return false;
      if (!q) return true;
      const hay = `${p.name_bn} ${p.name_en} ${p.short_desc_bn} ${p.short_desc_en} ${p.category_name_bn} ${p.category_name_en}`.toLowerCase();
      return hay.includes(q);
    });
  }, [products, activeCategory, searchQuery]);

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

  return (
    <div className="bg-ivory min-h-[70vh]">
      {/* Editorial Header Band */}
      <section className="bg-midnight text-ivory border-b border-gold-border/35">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-12 md:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-gold-light mb-3 inline-flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {t(locale, 'রেডিমেড পোশাক সংগ্রহ', 'READY-TO-WEAR COLLECTION')}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-ivory leading-[1.15]">
                {t(
                  locale,
                  'নিখুঁত কাটিংয়ে প্রস্তুত রেডিমেড পোশাক',
                  'Tailored Readymade Menswear',
                )}
              </h1>
              <p className="mt-4 text-sm sm:text-base text-ivory/80 leading-relaxed max-w-xl">
                {t(
                  locale,
                  'পাঞ্জাবি, জুব্বা, কোটি, ফরমাল শার্ট, প্যান্ট, স্যুট ও শেরওয়ানি — প্রতিটি ডিজাইনের আলাদা কার্ড। পছন্দের রঙ ও সাইজ বেছে সরাসরি অর্ডার করুন।',
                  'One curated card per unique design across Panjabi, Jubba, Koti, Formal Shirt, Pant, Suit, and Sherwani. Select your color and size inside.',
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/custom-tailoring')}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-[10px] border border-gold-light/60 text-gold-light hover:bg-gold-light hover:text-midnight text-sm font-semibold transition-colors cursor-pointer"
              >
                {t(locale, 'কাস্টম টেইলারিং করুন', 'Custom Tailoring')}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setBagOpen(true)}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-[10px] bg-gold text-midnight hover:bg-gold-light text-sm font-semibold transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span className="tabular-nums">
                  {t(locale, `রেডিমেড ব্যাগ (${bagCount})`, `Readymade Bag (${bagCount})`)}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Filters & Search Toolbar */}
      <section className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-line pb-5">
          <div
            role="tablist"
            aria-label={t(locale, 'পোশাকের ধরন', 'Garment categories')}
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={`min-h-[44px] px-4 rounded-[10px] text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                activeCategory === 'all'
                  ? 'bg-forest text-ivory border-forest'
                  : 'bg-ivory-surface text-ink-muted border-line hover:border-forest hover:text-ink'
              }`}
            >
              {t(locale, 'সকল পোশাক', 'All Designs')}
            </button>
            {categories.map((cat) => {
              const active = activeCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat.slug)}
                  className={`min-h-[44px] px-4 rounded-[10px] text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-forest text-ivory border-forest'
                      : 'bg-ivory-surface text-ink-muted border-line hover:border-forest hover:text-ink'
                  }`}
                >
                  {locale === 'en' ? cat.name_en : cat.name_bn}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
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
        </div>

        <p className="mt-4 text-xs text-ink-muted tabular-nums">
          {t(
            locale,
            `${filtered.length}টি ইউনিক ডিজাইন প্রদর্শিত হচ্ছে (প্রতিটি কার্ডে সকল রঙ ও সাইজ পাওয়া যাবে)`,
            `Showing ${filtered.length} unique designs (all colors and sizes available inside each card)`,
          )}
        </p>
      </section>

      {/* Catalog Grid */}
      <section className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-6 pb-16">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-[14px] border border-line bg-ivory-surface overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/5] bg-forest-soft/50" />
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
            <p className="text-sm text-red-900 font-medium">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[14px] border border-line bg-ivory-surface p-12 text-center">
            <p className="text-base font-medium text-ink">
              {t(locale, 'এই ফিল্টারে কোনো ডিজাইন পাওয়া যায়নি।', 'No designs matched your filter.')}
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setSearchQuery('');
              }}
              className="mt-4 min-h-[44px] px-5 rounded-[10px] bg-forest text-ivory text-sm font-medium cursor-pointer"
            >
              {t(locale, 'সকল ডিজাইন দেখুন', 'Show All Designs')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filtered.map((item) => {
              const priceText =
                item.min_price_bdt === item.max_price_bdt
                  ? formatMoneyLocale(item.min_price_bdt, locale)
                  : `${formatMoneyLocale(item.min_price_bdt, locale)} – ${formatMoneyLocale(item.max_price_bdt, locale)}`;

              return (
                <article
                  key={item.id}
                  className="group flex flex-col rounded-[14px] bg-ivory-surface border border-line hover:border-gold-border shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-elevated)] transition-all duration-300 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/readymade/${item.slug}`)}
                    className="relative aspect-[4/5] w-full overflow-hidden bg-forest-soft/30 cursor-pointer text-left"
                  >
                    <img
                      src={item.primary_image}
                      alt={locale === 'en' ? item.name_en : item.name_bn}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-x-0 top-0 p-3 flex items-start justify-between gap-2 pointer-events-none">
                      <span className="px-2.5 py-1 rounded-[6px] text-[11px] font-semibold bg-midnight/85 text-ivory backdrop-blur-xs">
                        {locale === 'en' ? item.category_name_en : item.category_name_bn}
                      </span>
                      {item.badge_bn && (
                        <span className="px-2.5 py-1 rounded-[6px] text-[11px] font-semibold bg-gold text-midnight">
                          {locale === 'en' ? item.badge_en : item.badge_bn}
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col">
                    <h2 className="font-serif text-lg font-semibold text-ink leading-snug line-clamp-1">
                      <button
                        type="button"
                        onClick={() => navigate(`/readymade/${item.slug}`)}
                        className="hover:text-forest transition-colors cursor-pointer text-left"
                      >
                        {locale === 'en' ? item.name_en : item.name_bn}
                      </button>
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm text-ink-muted leading-relaxed line-clamp-2">
                      {locale === 'en' ? item.short_desc_en : item.short_desc_bn}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5" aria-label={t(locale, 'রঙের বিকল্প', 'Available colors')}>
                        {item.colors.map((c) => (
                          <span
                            key={c.id}
                            title={locale === 'en' ? c.name_en : c.name_bn}
                            className="w-4 h-4 rounded-full border border-line/90 shadow-xs"
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-medium text-ink-muted tabular-nums">
                        {item.sizes.join(' · ')}
                      </span>
                    </div>

                    <div className="mt-auto pt-4 border-t border-line/80 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm sm:text-base font-bold text-forest tabular-nums">
                          {priceText}
                        </p>
                        <p className={`text-[11px] font-medium ${item.in_stock ? 'text-forest/80' : 'text-red-700'}`}>
                          {item.in_stock
                            ? t(locale, 'স্টকে আছে', 'In stock')
                            : t(locale, 'স্টক শেষ', 'Out of stock')}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate(`/readymade/${item.slug}`)}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-[10px] bg-forest hover:bg-forest-hover text-ivory text-xs font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        {t(locale, 'দেখুন', 'Select')}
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
              <h2 className="font-serif text-xl font-semibold text-ink">
                {t(locale, `রেডিমেড ব্যাগ (${bagCount})`, `Readymade Bag (${bagCount})`)}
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
                      className="w-20 h-24 rounded-[8px] object-cover shrink-0 border border-line"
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
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateReadymadeCartQty(item.variant_id, item.qty - 1)}
                          className="w-8 h-8 rounded-[6px] border border-line bg-ivory-surface text-sm font-bold cursor-pointer"
                          aria-label={t(locale, 'পরিমাণ কমান', 'Decrease quantity')}
                        >
                          −
                        </button>
                        <span className="text-xs font-semibold tabular-nums w-6 text-center">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => {
                            updateReadymadeCartQty(item.variant_id, item.qty + 1);
                            showToast(t(locale, 'পরিমাণ আপডেট হয়েছে।', 'Quantity updated.'));
                          }}
                          className="w-8 h-8 rounded-[6px] border border-line bg-ivory-surface text-sm font-bold cursor-pointer"
                          aria-label={t(locale, 'পরিমাণ বাড়ান', 'Increase quantity')}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {bagItems.length > 0 && (
              <div className="p-5 border-t border-line bg-ivory space-y-3">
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
