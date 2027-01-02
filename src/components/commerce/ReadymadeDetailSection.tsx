'use client';

import { TouchEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  X,
  Zap,
} from 'lucide-react';
import type {
  RmProductCardDto,
  RmProductDetailDto,
  RmVariant,
} from '../../domain/commerce';
import { addToReadymadeCart, setDirectCheckout } from '../../services/commerceClient';
import { toBnDigits } from '../../domain/format';
import { formatMoneyLocale, t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { ShareButton } from '../seo/ShareButton';
import { MobileBottomSheet, MobilePageHeader, MobileStickyActions } from '../mobile';

export function ReadymadeDetailSection({ slug }: { slug: string }) {
  const { locale, navigate, showToast } = useApp();
  const [product, setProduct] = useState<RmProductDetailDto | null>(null);
  const [related, setRelated] = useState<RmProductCardDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ bn: string; en: string } | null>(null);
  const [selectedColorId, setSelectedColorId] = useState<string>('');
  const [selectedSizeId, setSelectedSizeId] = useState<string>('');
  const [activeImageUrl, setActiveImageUrl] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);

  const ctaRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/commerce/readymade/${encodeURIComponent(slug)}`, {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('not found');
        const data = (await res.json()) as RmProductDetailDto;
        if (!active) return;
        setProduct(data);

        const defaultVariant =
          data.variants.find((v) => v.stock_qty > 0) ?? data.variants[0];
        const firstColor = defaultVariant?.color_id ?? data.colors[0]?.id ?? '';
        const firstSize = defaultVariant?.size_id ?? data.sizes[0]?.id ?? '';
        setSelectedColorId(firstColor);
        setSelectedSizeId(firstSize);
        const colorImg =
          data.images.find((img) => img.color_id === firstColor)?.url ??
          data.images[0]?.url ??
          '';
        setActiveImageUrl(colorImg);

        // Fetch related designs from same category or featured collection
        fetch('/api/commerce/readymade', { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : null))
          .then((catalog: { products?: RmProductCardDto[] } | null) => {
            if (!active || !catalog?.products) return;
            const others = catalog.products.filter((p) => p.slug !== data.slug);
            const sameCat = others.filter((p) => p.category_slug === data.category_slug);
            const rest = others.filter((p) => p.category_slug !== data.category_slug && p.featured);
            setRelated([...sameCat, ...rest].slice(0, 4));
          })
          .catch(() => {});
      } catch {
        if (!active) return;
        setError({
          bn: 'পোশাকের তথ্য পাওয়া যায়নি।',
          en: 'This readymade design could not be found.',
        });
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  // Show sticky purchase bar when primary CTA scrolls out of view
  useEffect(() => {
    const el = ctaRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        setShowStickyBar(!entries[0].isIntersecting);
      },
      { threshold: 0.1 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [product]);

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const colorFirst = product.images.filter((i) => i.color_id === selectedColorId);
    const shared = product.images.filter((i) => i.color_id === null);
    const others = product.images.filter(
      (i) => i.color_id !== null && i.color_id !== selectedColorId,
    );
    const dedup = new Set<string>();
    return [...colorFirst, ...shared, ...others].filter((i) => {
      if (dedup.has(i.url)) return false;
      dedup.add(i.url);
      return true;
    });
  }, [product, selectedColorId]);

  const activeIdx = useMemo(() => {
    const idx = galleryImages.findIndex((i) => i.url === activeImageUrl);
    return idx >= 0 ? idx : 0;
  }, [galleryImages, activeImageUrl]);

  const stepGallery = useCallback(
    (delta: 1 | -1) => {
      if (galleryImages.length <= 1) return;
      const next = (activeIdx + delta + galleryImages.length) % galleryImages.length;
      setActiveImageUrl(galleryImages[next].url);
    },
    [galleryImages, activeIdx],
  );

  useEffect(() => {
    if (!zoomOpen && !sizeGuideOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomOpen(false);
        setSizeGuideOpen(false);
      } else if (zoomOpen && e.key === 'ArrowRight') {
        stepGallery(1);
      } else if (zoomOpen && e.key === 'ArrowLeft') {
        stepGallery(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomOpen, sizeGuideOpen, stepGallery]);

  const handleTouchStart = (e: TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e: TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const dx = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 40) {
      stepGallery(dx < 0 ? 1 : -1);
    }
  };

  const selectedVariant: RmVariant | undefined = useMemo(() => {
    if (!product) return undefined;
    return product.variants.find(
      (v) => v.color_id === selectedColorId && v.size_id === selectedSizeId,
    );
  }, [product, selectedColorId, selectedSizeId]);

  const selectedColor = product?.colors.find((c) => c.id === selectedColorId);
  const selectedSize = product?.sizes.find((s) => s.id === selectedSizeId);

  const handleSelectColor = (colorId: string) => {
    if (!product) return;
    setSelectedColorId(colorId);
    const matchedImage = product.images.find((img) => img.color_id === colorId);
    if (matchedImage) setActiveImageUrl(matchedImage.url);
    const currentCombo = product.variants.find(
      (v) => v.color_id === colorId && v.size_id === selectedSizeId && v.stock_qty > 0,
    );
    if (!currentCombo) {
      const firstAvail = product.variants.find((v) => v.color_id === colorId && v.stock_qty > 0);
      if (firstAvail) setSelectedSizeId(firstAvail.size_id);
    }
    setQty(1);
  };

  const canBuy = Boolean(
    selectedVariant && selectedVariant.stock_qty >= qty && selectedVariant.is_active,
  );

  const handleAddToCart = () => {
    if (!product || !selectedVariant || !selectedColor || !selectedSize || !canBuy) return;
    addToReadymadeCart({
      variant_id: selectedVariant.id,
      product_id: product.id,
      slug: product.slug,
      name_bn: product.name_bn,
      name_en: product.name_en,
      color_name_bn: selectedColor.name_bn,
      color_name_en: selectedColor.name_en,
      color_hex: selectedColor.hex,
      size_code: selectedSize.code,
      sku: selectedVariant.sku,
      image_url:
        activeImageUrl || galleryImages[0]?.url || '/assets/commerce/rm_panjabi_ivory.webp',
      unit_price_bdt: selectedVariant.price_bdt,
      qty,
    });
    showToast(
      t(locale, 'রেডিমেড ব্যাগে সফলভাবে যোগ হয়েছে।', 'Added to your readymade bag.'),
    );
  };

  /**
   * Buy Now goes directly to checkout with ONLY this selected variant + qty
   * while strictly preserving whatever is already inside the readymade cart.
   */
  const handleBuyNow = () => {
    if (!selectedVariant || !canBuy) return;
    setDirectCheckout({
      source: 'buy_now',
      created_at: new Date().toISOString(),
      readymade_items: [{ variant_id: selectedVariant.id, qty }],
    });
    navigate('/commerce-checkout');
  };

  if (loading) {
    return (
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 animate-pulse">
          <div className="aspect-[3/4] rounded-[16px] bg-forest-soft/50" />
          <div className="space-y-4">
            <div className="h-4 w-28 bg-line rounded" />
            <div className="h-10 w-3/4 bg-line rounded" />
            <div className="h-6 w-1/3 bg-line rounded" />
            <div className="h-24 w-full bg-line/70 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-20 text-center">
        <p className="text-lg font-medium text-ink">
          {error ? (locale === 'en' ? error.en : error.bn) : null}
        </p>
        <button
          type="button"
          onClick={() => navigate('/readymade')}
          className="mt-5 min-h-[44px] px-6 rounded-[10px] bg-forest text-ivory text-sm font-semibold cursor-pointer"
        >
          {t(locale, 'রেডিমেড সংগ্রহে ফিরুন', 'Back to Readymade')}
        </button>
      </div>
    );
  }

  const stockQty = selectedVariant?.stock_qty ?? 0;

  return (
    <div className="bg-ivory min-h-[75vh] pb-28 md:pb-24">
      <MobilePageHeader
        title={locale === 'en' ? product.name_en : product.name_bn}
        subtitle={locale === 'en' ? product.category.name_en : product.category.name_bn}
        onBack={() => navigate('/readymade')}
        backLabel={t(locale, 'সকল রেডিমেড পোশাক', 'All Readymade Designs')}
        rightSlot={
          <ShareButton
            title={locale === 'en' ? product.name_en : product.name_bn}
            text={
              locale === 'en'
                ? `${product.name_en} — Bashundhara Fabrics & Tailors`
                : `${product.name_bn} — বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স`
            }
            path={`/readymade/${product.slug}`}
          />
        }
      />

      <div className="hidden md:flex max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-4 items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('/readymade')}
          className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-forest min-h-[44px] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {t(locale, 'সকল রেডিমেড পোশাক', 'All Readymade Designs')}
        </button>
        <div className="flex items-center gap-3">
          <span className="text-xs text-ink-muted hidden sm:inline">
            {locale === 'en' ? product.category.name_en : product.category.name_bn}
          </span>
          <ShareButton
            title={locale === 'en' ? product.name_en : product.name_bn}
            text={
              locale === 'en'
                ? `${product.name_en} — Bashundhara Fabrics & Tailors`
                : `${product.name_bn} — বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স`
            }
            path={`/readymade/${product.slug}`}
          />
        </div>
      </div>

      <section className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-7 xl:gap-12 items-start">
          {/* Gallery Column with Touch Swipe */}
          <div className="md:col-span-5 xl:col-span-6 space-y-3 md:space-y-4 md:sticky md:top-[84px]">
            <div
              className="relative aspect-[3/4] md:aspect-[4/5] xl:aspect-[3/4] rounded-[16px] overflow-hidden border border-gold-border/50 bg-sand/30 shadow-[var(--shadow-card)] group select-none"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <img
                src={activeImageUrl || galleryImages[0]?.url}
                alt={locale === 'en' ? product.name_en : product.name_bn}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top cursor-zoom-in transition-transform duration-500 group-hover:scale-[1.03]"
                onClick={() => setZoomOpen(true)}
              />

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepGallery(-1)}
                    aria-label={t(locale, 'আগের ছবি', 'Previous image')}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-ivory-surface/90 text-ink hover:bg-midnight hover:text-ivory inline-flex items-center justify-center shadow cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepGallery(1)}
                    aria-label={t(locale, 'পরের ছবি', 'Next image')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-ivory-surface/90 text-ink hover:bg-midnight hover:text-ivory inline-flex items-center justify-center shadow cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label={t(locale, 'ছবি বড় করে দেখুন', 'Zoom product image')}
                className="absolute right-3 bottom-3 w-11 h-11 rounded-[10px] bg-midnight/85 text-ivory hover:bg-midnight inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <Maximize2 className="w-4 h-4" aria-hidden="true" />
              </button>

              {galleryImages.length > 1 && (
                <div className="md:hidden absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-[#0b221a]/45 px-2.5 py-1.5 rounded-full" aria-hidden="true">
                  {galleryImages.map((img, idx) => (
                    <span
                      key={img.id}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === activeIdx ? 'w-4 bg-[#e5cf9c]' : 'w-1.5 bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {galleryImages.map((img) => {
                const isActive = img.url === activeImageUrl;
                return (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => {
                      setActiveImageUrl(img.url);
                      if (img.color_id) handleSelectColor(img.color_id);
                    }}
                    className={`w-20 h-24 rounded-[10px] overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                      isActive
                        ? 'border-forest ring-2 ring-gold/40'
                        : 'border-line hover:border-gold-border'
                    }`}
                    aria-label={locale === 'en' ? img.alt_en : img.alt_bn}
                  >
                    <img src={img.url} alt="" className="w-full h-full object-cover object-top" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contiguous Purchase Module */}
          <div className="md:col-span-7 xl:col-span-6 space-y-5 xl:space-y-6">
            <div>
              <p className="text-xs font-medium text-ink-muted">
                {locale === 'en' ? product.category.name_en : product.category.name_bn}
                {product.badge_bn && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="font-semibold text-gold-dark">
                      {locale === 'en' ? product.badge_en : product.badge_bn}
                    </span>
                  </>
                )}
              </p>
              <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold text-ink leading-tight [text-wrap:balance]">
                {locale === 'en' ? product.name_en : product.name_bn}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed">
                {locale === 'en' ? product.details_en : product.details_bn}
              </p>
            </div>

            {/* Live Variant Price, SKU & Stock */}
            <div className="rounded-[14px] border border-gold-border/50 bg-ivory-surface p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-ink-muted">
                  {t(locale, 'মূল্য (নির্বাচিত ভ্যারিয়েন্ট)', 'Selected Variant Price')}
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-forest tabular-nums mt-0.5">
                  {selectedVariant
                    ? formatMoneyLocale(selectedVariant.price_bdt, locale)
                    : formatMoneyLocale(product.base_price_bdt, locale)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-mono text-ink-muted">
                  SKU: {selectedVariant?.sku ?? '—'}
                </p>
                <p
                  className={`mt-1 text-xs font-semibold ${
                    stockQty > 3
                      ? 'text-forest'
                      : stockQty > 0
                        ? 'text-amber-800'
                        : 'text-red-800'
                  }`}
                >
                  {stockQty > 3
                    ? t(locale, `স্টকে আছে (${toBnDigits(stockQty)}টি)`, `In Stock (${stockQty} pcs)`)
                    : stockQty > 0
                      ? t(locale, `সীমিত স্টক (${toBnDigits(stockQty)}টি বাকি)`, `Low Stock (${stockQty} left)`)
                      : t(locale, 'এই কম্বিনেশন স্টকে নেই', 'Out of Stock')}
                </p>
              </div>
            </div>

            {/* Color Swatches — circular on mobile (Screen 02), labeled buttons on md+ */}
            <div>
              <p className="text-sm font-semibold text-ink mb-2.5">
                {t(locale, 'রং বাছুন:', 'Color:')}{' '}
                <span className="font-normal text-ink-muted">
                  {selectedColor
                    ? locale === 'en'
                      ? selectedColor.name_en
                      : selectedColor.name_bn
                    : '—'}
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                {product.colors.map((c) => {
                  const active = c.id === selectedColorId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectColor(c.id)}
                      aria-pressed={active}
                      aria-label={locale === 'en' ? c.name_en : c.name_bn}
                      className={`inline-flex items-center justify-center md:justify-start gap-2 w-11 h-11 md:w-auto md:h-auto md:min-h-[44px] md:px-3.5 rounded-full md:rounded-[10px] border-2 md:border text-sm cursor-pointer transition-all ${
                        active
                          ? 'border-forest bg-forest-soft/60 font-semibold text-ink ring-2 ring-gold/50 md:ring-1 md:ring-forest'
                          : 'border-line bg-ivory-surface text-ink-muted hover:border-gold-border'
                      }`}
                    >
                      <span
                        className="w-7 h-7 md:w-5 md:h-5 rounded-full border border-ink/20 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span className="hidden md:inline">{locale === 'en' ? c.name_en : c.name_bn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Selector (M–XXXL) */}
            <div>
              <div className="flex items-center justify-between gap-3 mb-2.5">
                <p className="text-sm font-semibold text-ink">
                  {t(locale, 'সাইজ:', 'Size:')}{' '}
                  <span className="font-normal text-ink-muted">{selectedSize?.code ?? '—'}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline min-h-[36px] cursor-pointer"
                >
                  <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                  {t(locale, 'সাইজ গাইড', 'Size Guide')}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {product.sizes.map((s) => {
                  const combo = product.variants.find(
                    (v) => v.color_id === selectedColorId && v.size_id === s.id,
                  );
                  const unavailable = !combo || !combo.is_active || combo.stock_qty <= 0;
                  const active = s.id === selectedSizeId;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={unavailable}
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedSizeId(s.id);
                        setQty(1);
                      }}
                      className={`min-h-[46px] min-w-[68px] px-4 rounded-[10px] border text-sm font-semibold transition-colors ${
                        unavailable
                          ? 'border-line/70 bg-line/25 text-ink-muted/50 line-through cursor-not-allowed'
                          : active
                            ? 'bg-forest text-ivory border-forest cursor-pointer'
                            : 'bg-ivory-surface text-ink border-line hover:border-forest cursor-pointer'
                      }`}
                    >
                      {s.code}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Primary CTA Block */}
            <div ref={ctaRef} className="space-y-3 pt-2">
              <div className="flex items-center gap-4">
                <span className="text-sm font-semibold text-ink">
                  {t(locale, 'পরিমাণ:', 'Quantity:')}
                </span>
                <div className="inline-flex items-center border border-line rounded-[10px] bg-ivory-surface overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                    className="w-11 h-11 text-lg font-medium hover:bg-ivory cursor-pointer"
                    aria-label={t(locale, 'পরিমাণ কমান', 'Decrease quantity')}
                  >
                    −
                  </button>
                  <span className="w-12 text-center text-sm font-semibold tabular-nums">
                    {locale === 'en' ? qty : toBnDigits(qty)}
                  </span>
                  <button
                    type="button"
                    disabled={stockQty <= qty}
                    onClick={() =>
                      setQty((prev) => Math.min(Math.max(1, stockQty), Math.min(20, prev + 1)))
                    }
                    className="w-11 h-11 text-lg font-medium hover:bg-ivory disabled:opacity-40 cursor-pointer"
                    aria-label={t(locale, 'পরিমাণ বাড়ান', 'Increase quantity')}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={handleBuyNow}
                  className="min-h-[52px] px-6 rounded-[12px] bg-midnight hover:bg-forest text-ivory disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-gold-light" aria-hidden="true" />
                  {t(locale, 'এখনই কিনুন', 'Buy Now')}
                </button>
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={handleAddToCart}
                  className="min-h-[52px] px-6 rounded-[12px] border-2 border-forest text-forest hover:bg-forest hover:text-ivory disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  {t(locale, 'ব্যাগে যোগ করুন', 'Add to Cart')}
                </button>
              </div>
              <p className="text-xs text-ink-muted flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                {t(
                  locale,
                  '“এখনই কিনুন” চাপলে আপনার আগের কার্ট অক্ষুণ্ণ রেখে সরাসরি এই আইটেমের চেকআউট খুলবে।',
                  '“Buy Now” takes you directly to checkout with this variant while preserving your existing cart.',
                )}
              </p>
            </div>

            {/* Fabric, Fit & Care Specs */}
            <div className="rounded-[14px] border border-line bg-ivory-surface divide-y divide-line text-sm">
              <div className="p-4 flex justify-between gap-4">
                <span className="text-ink-muted">{t(locale, 'কাপড়', 'Fabric')}</span>
                <span className="font-medium text-ink text-right">
                  {locale === 'en' ? product.fabric_summary_en : product.fabric_summary_bn}
                </span>
              </div>
              <div className="p-4 flex justify-between gap-4">
                <span className="text-ink-muted">{t(locale, 'ফিট', 'Fit')}</span>
                <span className="font-medium text-ink text-right">
                  {locale === 'en' ? product.fit_en : product.fit_bn}
                </span>
              </div>
              <div className="p-4 flex justify-between gap-4">
                <span className="text-ink-muted">{t(locale, 'যত্ন', 'Care')}</span>
                <span className="font-medium text-ink text-right max-w-xs">
                  {locale === 'en' ? product.care_en : product.care_bn}
                </span>
              </div>
            </div>

            {/* Bespoke Upsell */}
            <div className="rounded-[14px] border border-gold-border/60 bg-forest-soft/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-forest">
                  {t(locale, 'নিজের মাপে কাস্টম সেলাই চান?', 'Prefer bespoke measurements?')}
                </p>
                <p className="text-xs text-ink-muted mt-0.5">
                  {t(
                    locale,
                    'দেশ ও কাপড় বেছে ৭ ধাপে কাস্টম অর্ডার করুন।',
                    'Choose fabric origin, weave, design options & measurements in 7 steps.',
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/custom-tailoring')}
                className="min-h-[44px] px-4 rounded-[10px] bg-forest text-ivory text-xs font-semibold cursor-pointer shrink-0 inline-flex items-center justify-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                {t(locale, 'কাস্টম টেইলারিং', 'Configure Custom')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Related Products Grid */}
      {related.length > 0 && (
        <section className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 pt-16 mt-12 border-t border-line">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-medium text-ink-muted">
                {t(locale, 'আপনার পছন্দ হতে পারে', 'You May Also Like')}
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink mt-1">
                {t(locale, 'সম্পর্কিত ডিজাইনসমূহ', 'Related Designs')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/readymade')}
              className="text-sm font-semibold text-forest hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              {t(locale, 'সব দেখুন', 'View All')}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {related.map((item) => (
              <article
                key={item.id}
                className="group flex flex-col rounded-[14px] bg-ivory-surface border border-line hover:border-gold-border shadow-[var(--shadow-card)] transition-all overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/readymade/${item.slug}`)}
                  className="aspect-[3/4] w-full overflow-hidden bg-sand/30 cursor-pointer block"
                >
                  <img
                    src={item.primary_image}
                    alt={locale === 'en' ? item.name_en : item.name_bn}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </button>
                <div className="p-4 flex-1 flex flex-col">
                  <p className="text-xs text-ink-muted">
                    {locale === 'en' ? item.category_name_en : item.category_name_bn}
                  </p>
                  <h3 className="mt-0.5 font-serif text-base font-semibold text-ink line-clamp-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/readymade/${item.slug}`)}
                      className="hover:text-forest cursor-pointer text-left"
                    >
                      {locale === 'en' ? item.name_en : item.name_bn}
                    </button>
                  </h3>
                  <p className="mt-auto pt-2 text-sm font-bold text-forest tabular-nums">
                    {formatMoneyLocale(item.min_price_bdt, locale)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Screen 02 Fixed Mobile Purchase Bar (Bag icon + Buy Now) */}
      <MobileStickyActions aboveNav>
        <button
          type="button"
          disabled={!canBuy}
          onClick={handleAddToCart}
          aria-label={t(locale, 'ব্যাগে যোগ করুন', 'Add to Cart')}
          className="w-[50px] h-[48px] shrink-0 rounded-[10px] border border-[#103d30] bg-[#fffcf7] text-[#103d30] hover:bg-[#e6eee9] disabled:opacity-45 inline-flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
        >
          <ShoppingBag className="w-5 h-5" strokeWidth={1.9} aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={!canBuy}
          onClick={handleBuyNow}
          className="flex-1 h-[48px] rounded-[10px] bg-[#103d30] hover:bg-[#09291f] text-[#fffcf7] disabled:opacity-45 text-[15px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform"
        >
          <span>{t(locale, 'এখনই কিনুন', 'Buy Now')}</span>
          <span className="text-[12.5px] font-medium text-[#e5cf9c] tabular-nums">
            · {formatMoneyLocale(selectedVariant?.price_bdt ?? product.base_price_bdt, locale)}
          </span>
        </button>
      </MobileStickyActions>

      {/* Desktop/Tablet Sticky Purchase Bar (shows when main CTA scrolls out) */}
      {showStickyBar && (
        <div className="hidden md:block fixed bottom-0 inset-x-0 z-30 bg-ivory-surface/98 backdrop-blur-md border-t border-gold-border/60 shadow-[0_-4px_20px_-8px_rgba(11,34,26,0.2)] no-print">
          <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-ink truncate">
                {locale === 'en' ? product.name_en : product.name_bn}
              </p>
              <p className="text-xs font-bold text-forest tabular-nums">
                {formatMoneyLocale(
                  selectedVariant?.price_bdt ?? product.base_price_bdt,
                  locale,
                )}
                {selectedSize && ` · ${selectedSize.code}`}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={!canBuy}
                onClick={handleAddToCart}
                className="inline-flex min-h-[42px] px-4 rounded-[10px] border border-forest text-forest hover:bg-forest hover:text-ivory disabled:opacity-45 text-xs font-semibold items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                {t(locale, 'ব্যাগে রাখুন', 'Add to Cart')}
              </button>
              <button
                type="button"
                disabled={!canBuy}
                onClick={handleBuyNow}
                className="min-h-[42px] px-5 rounded-[10px] bg-midnight hover:bg-forest text-ivory disabled:opacity-45 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5 text-gold-light" aria-hidden="true" />
                {t(locale, 'এখনই কিনুন', 'Buy Now')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Zoom Modal with Prev/Next */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-midnight/90 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t(locale, 'বড় ছবি প্রদর্শনী', 'Image zoom preview')}
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label={t(locale, 'বন্ধ করুন', 'Close')}
              className="absolute right-3 top-3 z-10 w-11 h-11 rounded-[10px] bg-ivory text-ink inline-flex items-center justify-center cursor-pointer shadow-lg"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => stepGallery(-1)}
                  aria-label={t(locale, 'আগের ছবি', 'Previous image')}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-ivory text-ink inline-flex items-center justify-center cursor-pointer shadow-lg"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => stepGallery(1)}
                  aria-label={t(locale, 'পরের ছবি', 'Next image')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-ivory text-ink inline-flex items-center justify-center cursor-pointer shadow-lg"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </>
            )}
            <img
              src={activeImageUrl || galleryImages[0]?.url}
              alt={locale === 'en' ? product.name_en : product.name_bn}
              className="w-full max-h-[85vh] object-contain rounded-[14px] bg-ivory-surface"
            />
          </div>
        </div>
      )}

      {/* Size Guide — Mobile Bottom Sheet / Desktop Centered Modal */}
      <MobileBottomSheet
        open={sizeGuideOpen}
        title={
          locale === 'en'
            ? `${product.category.name_en} Size Guide (Inches)`
            : `${product.category.name_bn} সাইজ গাইড (ইঞ্চি)`
        }
        onClose={() => setSizeGuideOpen(false)}
        closeLabel={t(locale, 'বন্ধ করুন', 'Close')}
        maxWidthClass="sm:max-w-xl"
      >
        {sizeGuideOpen && (
          <div className="overflow-x-auto">
            {Array.isArray(product.category?.size_guide) && product.category.size_guide.length > 0 ? (
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-ink-muted text-xs">
                    <th className="py-2.5 pr-3">{t(locale, 'সাইজ', 'Size')}</th>
                    <th className="py-2.5 px-3">{t(locale, 'বুক', 'Chest')}</th>
                    <th className="py-2.5 px-3">{t(locale, 'কোমর', 'Waist')}</th>
                    <th className="py-2.5 px-3">{t(locale, 'লম্বা', 'Length')}</th>
                    <th className="py-2.5 pl-3">{t(locale, 'কাঁধ', 'Shoulder')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60 tabular-nums">
                  {product.category.size_guide.map((row) => (
                    <tr key={row.size_code}>
                      <td className="py-2.5 pr-3 font-semibold text-ink">{row.size_code}</td>
                      <td className="py-2.5 px-3">{row.chest_in}</td>
                      <td className="py-2.5 px-3">{row.waist_in ?? '—'}</td>
                      <td className="py-2.5 px-3">{row.length_in}</td>
                      <td className="py-2.5 pl-3">{row.shoulder_in}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="space-y-2 text-sm text-ink-muted leading-relaxed">
                <p>
                  {t(
                    locale,
                    'এই ক্যাটাগরির জন্য সাধারণ বাংলাদেশি মেন্সওয়্যার সাইজ গাইড অনুসরণ করুন: M (বুক ৪০″), L (বুক ৪২″), XL (বুক ৪৪″), XXL (বুক ৪৬″), XXXL (বুক ৪৮″)।',
                    'Standard menswear sizing applies: M (40" chest), L (42"), XL (44"), XXL (46"), XXXL (48").',
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSizeGuideOpen(false);
                    navigate('/measurement-guide');
                  }}
                  className="text-sm font-semibold text-forest hover:underline cursor-pointer"
                >
                  {t(locale, 'বিস্তারিত মাপের নির্দেশিকা দেখুন →', 'Open full measurement guide →')}
                </button>
              </div>
            )}
          </div>
        )}
      </MobileBottomSheet>
    </div>
  );
}
