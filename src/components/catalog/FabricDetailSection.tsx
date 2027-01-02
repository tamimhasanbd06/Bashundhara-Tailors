'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Globe,
  Maximize2,
  Scissors,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';
import type {
  CtFabric,
  CtFabricCountry,
  CtFabricGarmentCompat,
  CtFabricVariant,
  CtGarmentType,
  CtTailoringCharge,
} from '../../domain/commerce';
import { toBnDigits } from '../../domain/format';
import { formatMoneyLocale, t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { ShareButton } from '../seo/ShareButton';

interface FabricWithVariants extends CtFabric {
  variants: CtFabricVariant[];
  compatible_garment_ids: string[];
}

interface CatalogResponse {
  countries: (CtFabricCountry & { fabric_count: number })[];
  fabrics: FabricWithVariants[];
  garments: CtGarmentType[];
  compat: CtFabricGarmentCompat[];
  charges: CtTailoringCharge[];
}

function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function matchFabricBySlug(fabrics: FabricWithVariants[], rawSlug: string): FabricWithVariants | undefined {
  const norm = rawSlug.trim().toLowerCase();
  if (!norm) return undefined;
  return fabrics.find(
    (f) =>
      f.id.toLowerCase() === norm ||
      f.code.toLowerCase() === norm ||
      slugifyName(f.name_en) === norm,
  );
}

export function FabricDetailSection({ slug }: { slug: string }) {
  const { locale, navigate } = useApp();
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ bn: string; en: string } | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const fmtNum = (val: number) => (locale === 'en' ? String(val) : toBnDigits(val));

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/commerce/custom-tailoring', { cache: 'no-store' });
        if (!res.ok) throw new Error('Failed to load fabric catalog');
        const data = (await res.json()) as CatalogResponse;
        if (!active) return;
        setCatalog(data);
        const found = matchFabricBySlug(data.fabrics, slug);
        if (found && found.variants.length > 0) {
          setSelectedVariantId(found.variants[0].id);
        }
        setActiveImageIdx(0);
      } catch {
        if (!active) return;
        setError({
          bn: 'কাপড়ের তথ্য লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
          en: 'Failed to load fabric details. Please try again.',
        });
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  // Hide mobile bottom nav when fullscreen lightbox is open
  useEffect(() => {
    if (!lightboxOpen) return;
    document.body.dataset.btFullscreen = 'true';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      delete document.body.dataset.btFullscreen;
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxOpen]);

  const fabric = useMemo(
    () => (catalog ? matchFabricBySlug(catalog.fabrics, slug) : undefined),
    [catalog, slug],
  );

  const country = useMemo(
    () => (catalog && fabric ? catalog.countries.find((c) => c.id === fabric.country_id) : undefined),
    [catalog, fabric],
  );

  const activeVariant = useMemo(() => {
    if (!fabric) return undefined;
    return fabric.variants.find((v) => v.id === selectedVariantId) ?? fabric.variants[0];
  }, [fabric, selectedVariantId]);

  const galleryImages = useMemo(() => {
    if (!fabric) return [];
    const seen = new Set<string>();
    const list: { url: string; alt: string; label: string; variantId?: string }[] = [];
    const push = (url: string, alt: string, label: string, variantId?: string) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      list.push({ url, alt, label, variantId });
    };
    if (fabric.image_url) {
      push(
        fabric.image_url,
        locale === 'en' ? fabric.name_en : fabric.name_bn,
        t(locale, 'মূল বুনন', 'Primary Weave'),
      );
    }
    for (const v of fabric.variants) {
      if (v.image_url) {
        push(
          v.image_url,
          `${locale === 'en' ? fabric.name_en : fabric.name_bn} — ${locale === 'en' ? v.color_name_en : v.color_name_bn}`,
          locale === 'en' ? v.color_name_en : v.color_name_bn,
          v.id,
        );
      }
    }
    return list;
  }, [fabric, locale]);

  const compatibleGarments = useMemo(() => {
    if (!catalog || !fabric) return [];
    return catalog.compat
      .filter((cm) => cm.fabric_id === fabric.id)
      .map((cm) => {
        const garment = catalog.garments.find((g) => g.id === cm.garment_type_id);
        const charge = catalog.charges.find((ch) => ch.garment_type_id === cm.garment_type_id);
        return garment ? { garment, recommended: cm.is_recommended, charge } : null;
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [catalog, fabric]);

  const relatedFabrics = useMemo(() => {
    if (!catalog || !fabric) return [];
    const others = catalog.fabrics.filter((f) => f.id !== fabric.id);
    const sameCountry = others.filter((f) => f.country_id === fabric.country_id);
    const rest = others.filter((f) => f.country_id !== fabric.country_id);
    return [...sameCountry, ...rest].slice(0, 4);
  }, [catalog, fabric]);

  const currentImage = galleryImages[activeImageIdx] ?? galleryImages[0];
  const customizeHref = useMemo(() => {
    if (!fabric) return '/custom-tailoring';
    const qs = new URLSearchParams();
    qs.set('country', fabric.country_id);
    qs.set('fabric', fabric.id);
    if (activeVariant) qs.set('color', activeVariant.id);
    qs.set('step', '3');
    return `/custom-tailoring?${qs.toString()}`;
  }, [fabric, activeVariant]);

  const unitLabel = fabric?.unit === 'yard' ? t(locale, 'গজ', 'yard') : fabric?.unit ?? '';
  const activeStock = activeVariant ? activeVariant.stock_yards : fabric?.stock_yards ?? 0;

  if (loading) {
    return (
      <div
        key="fabric-skeleton"
        className="bg-ivory min-h-screen pb-24 md:pb-16"
        aria-busy="true"
        aria-label={t(locale, 'কাপড়ের বিস্তারিত লোড হচ্ছে', 'Loading fabric details')}
        data-testid="fabric-detail-skeleton"
      >
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 pt-5">
          {/* Breadcrumb bar skeleton */}
          <div className="flex items-center justify-between gap-3 pb-5">
            <div className="h-11 w-28 rounded-[10px] bg-sand/60 animate-pulse" />
            <div className="h-11 w-24 rounded-[10px] bg-sand/50 animate-pulse" />
          </div>
          {/* Split 12-column gallery + details skeleton matching live layout */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-start">
            <div className="md:col-span-5 xl:col-span-6 space-y-3">
              <div className="aspect-[4/4] sm:aspect-[4/3] md:aspect-[4/5] xl:aspect-[4/3] w-full rounded-[16px] bg-sand/60 border border-gold-border/40 animate-pulse" />
              <div className="flex gap-2.5 overflow-hidden">
                <div className="w-20 h-20 rounded-[10px] bg-sand/50 shrink-0 animate-pulse" />
                <div className="w-20 h-20 rounded-[10px] bg-sand/45 shrink-0 animate-pulse" />
                <div className="w-20 h-20 rounded-[10px] bg-sand/40 shrink-0 animate-pulse" />
              </div>
              <div className="h-4 w-4/5 rounded bg-sand/45 animate-pulse" />
            </div>
            <div className="md:col-span-7 xl:col-span-6 space-y-5">
              <div className="space-y-2.5">
                <div className="h-4 w-40 rounded bg-sand/50 animate-pulse" />
                <div className="h-9 w-3/4 rounded-[10px] bg-sand/65 animate-pulse" />
                <div className="h-4 w-full rounded bg-sand/45 animate-pulse" />
                <div className="h-4 w-5/6 rounded bg-sand/40 animate-pulse" />
              </div>
              <div className="h-24 w-full rounded-[14px] bg-sand/55 border border-gold-border/40 animate-pulse" />
              <div className="space-y-2.5">
                <div className="h-4 w-44 rounded bg-sand/50 animate-pulse" />
                <div className="flex flex-wrap gap-2.5">
                  <div className="h-11 w-24 rounded-[10px] bg-sand/50 animate-pulse" />
                  <div className="h-11 w-24 rounded-[10px] bg-sand/45 animate-pulse" />
                  <div className="h-11 w-24 rounded-[10px] bg-sand/45 animate-pulse" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="h-12 rounded-[10px] bg-sand/60 animate-pulse" />
                <div className="h-12 rounded-[10px] bg-sand/45 animate-pulse" />
              </div>
              <div className="h-48 w-full rounded-[14px] bg-sand/45 border border-line/60 animate-pulse" />
              <div className="h-36 w-full rounded-[14px] bg-sand/40 border border-line/50 animate-pulse" />
            </div>
          </div>
          <span className="sr-only">
            {t(locale, 'কাপড়ের বিস্তারিত লোড হচ্ছে…', 'Loading fabric details…')}
          </span>
        </div>
      </div>
    );
  }

  if (error || !fabric) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 sm:py-24 text-center space-y-4">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          {error
            ? t(locale, 'তথ্য লোড করা যায়নি', 'Unable to load fabric')
            : t(locale, 'কাপড়টি পাওয়া যায়নি', 'Fabric Not Found')}
        </h1>
        <p className="text-sm text-ink-muted">
          {error
            ? locale === 'en'
              ? error.en
              : error.bn
            : t(
                locale,
                'আপনার খোঁজা কাপড়টি আমাদের সক্রিয় কাস্টম টেইলারিং সংগ্রহে নেই।',
                'The requested fabric is not available in our active custom tailoring collection.',
              )}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/fabrics"
            className="min-h-[44px] px-5 rounded-[10px] bg-forest hover:bg-forest-hover text-ivory text-sm font-semibold inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            {t(locale, 'সব কাপড়ে ফিরুন', 'Back to Fabrics')}
          </Link>
          <Link
            href="/custom-tailoring"
            className="min-h-[44px] px-5 rounded-[10px] border border-gold-border text-ink text-sm font-semibold inline-flex items-center gap-2 hover:bg-ivory-surface"
          >
            {t(locale, 'কাস্টম টেইলারিং', 'Custom Tailoring')}
          </Link>
        </div>
      </div>
    );
  }

  const handleSelectVariant = (v: CtFabricVariant) => {
    setSelectedVariantId(v.id);
    const imgIdx = galleryImages.findIndex((img) => img.url === v.image_url);
    if (imgIdx >= 0) setActiveImageIdx(imgIdx);
  };

  return (
    <div key="fabric-loaded" className="bg-ivory min-h-screen pb-24 md:pb-16">
      {/* Top Breadcrumb Bar */}
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 pt-5 pb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/fabrics')}
          className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-forest min-h-[40px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t(locale, 'সকল কাপড়', 'All Fabrics')}</span>
        </button>
        <div className="flex items-center gap-2.5">
          {country && (
            <span className="hidden sm:inline text-xs text-ink-muted">
              {locale === 'en' ? country.name_en : country.name_bn}
            </span>
          )}
          <ShareButton
            title={locale === 'en' ? fabric.name_en : fabric.name_bn}
            text={locale === 'en' ? fabric.description_en : fabric.description_bn}
            path={`/fabrics/${fabric.id.toLowerCase()}`}
          />
        </div>
      </div>

      {/* Main Split Layout: Mobile stacked (image first), Tablet 5/7 split, Desktop 6/6 split */}
      <section className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 pt-2">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* LEFT: Fabric Gallery & Interactive Texture Zoom */}
          <div className="md:col-span-5 xl:col-span-6 space-y-3 md:sticky md:top-20">
            <div
              onMouseMove={(e) => {
                if (!zoomActive) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                setZoomOrigin({ x, y });
              }}
              onMouseLeave={() => setZoomActive(false)}
              className="relative aspect-[4/4] sm:aspect-[4/3] md:aspect-[4/5] xl:aspect-[4/3] w-full rounded-[16px] overflow-hidden border border-gold-border/60 bg-ivory-surface shadow-[var(--shadow-card)]"
            >
              {currentImage ? (
                <img
                  src={currentImage.url}
                  alt={currentImage.alt}
                  referrerPolicy="no-referrer"
                  style={
                    zoomActive
                      ? {
                          transform: 'scale(2.1)',
                          transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                        }
                      : undefined
                  }
                  className="w-full h-full object-cover transition-transform duration-200 cursor-zoom-in"
                  onClick={() => setZoomActive((z) => !z)}
                />
              ) : null}

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label={t(locale, 'আগের ছবি', 'Previous image')}
                    onClick={() =>
                      setActiveImageIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-ivory-surface/92 border border-line text-ink inline-flex items-center justify-center shadow cursor-pointer hover:border-forest"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={t(locale, 'পরের ছবি', 'Next image')}
                    onClick={() => setActiveImageIdx((i) => (i + 1) % galleryImages.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-ivory-surface/92 border border-line text-ink inline-flex items-center justify-center shadow cursor-pointer hover:border-forest"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </>
              )}

              <div className="absolute right-3 bottom-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomActive((z) => !z)}
                  aria-label={t(locale, 'টেক্সচার জুম টগল করুন', 'Toggle texture zoom')}
                  className={`min-h-[40px] px-3 rounded-[9px] text-xs font-semibold inline-flex items-center gap-1.5 shadow cursor-pointer border transition-colors ${
                    zoomActive
                      ? 'bg-forest text-ivory border-forest'
                      : 'bg-midnight/85 text-ivory border-white/15 hover:bg-midnight'
                  }`}
                >
                  <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{zoomActive ? t(locale, 'জুম বন্ধ', 'Exit Zoom') : t(locale, 'টেক্সচার জুম', 'Zoom')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={t(locale, 'ফুলস্ক্রিন গ্যালারি খুলুন', 'Open fullscreen gallery')}
                  className="w-10 h-10 rounded-[9px] bg-midnight/85 text-ivory border border-white/15 inline-flex items-center justify-center shadow cursor-pointer hover:bg-midnight"
                >
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {galleryImages.length > 1 && (
              <div className="bt-mobile-scroll-x flex gap-2.5 pb-1">
                {galleryImages.map((img, idx) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => {
                      setActiveImageIdx(idx);
                      if (img.variantId) setSelectedVariantId(img.variantId);
                      setZoomActive(false);
                    }}
                    className={`relative shrink-0 w-20 h-20 rounded-[10px] overflow-hidden border transition-all cursor-pointer ${
                      idx === activeImageIdx
                        ? 'border-forest ring-2 ring-forest/30'
                        : 'border-line opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.alt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <p className="text-xs text-ink-muted leading-relaxed">
              {locale === 'en' ? fabric.texture_note_en : fabric.texture_note_bn}
            </p>
          </div>

          {/* RIGHT: Specifications, Shades, Price & Primary CTA */}
          <div className="md:col-span-7 xl:col-span-6 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs text-ink-muted flex flex-wrap items-center gap-2">
                <span className="font-mono text-forest font-semibold">{fabric.code}</span>
                {country && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Globe className="w-3.5 h-3.5 text-gold-dark" aria-hidden="true" />
                      {locale === 'en' ? country.name_en : country.name_bn}
                    </span>
                  </>
                )}
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl xl:text-4xl font-bold text-ink leading-tight">
                {locale === 'en' ? fabric.name_en : fabric.name_bn}
              </h1>
              <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
                {locale === 'en' ? fabric.description_en : fabric.description_bn}
              </p>
            </div>

            {/* Price & Live Stock Box */}
            <div className="rounded-[14px] border border-gold-border/60 bg-ivory-surface p-4 sm:p-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs text-ink-muted">
                  {t(locale, 'দর (প্রতি ইউনিট)', 'Price per unit')}
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-forest tabular-nums leading-tight mt-0.5">
                  {formatMoneyLocale(fabric.price_per_unit_bdt, locale)}
                  <span className="text-sm font-normal text-ink-muted"> / {unitLabel}</span>
                </p>
              </div>
              <div className="text-right space-y-0.5 tabular-nums">
                {activeVariant && (
                  <p className="text-xs font-mono text-ink-muted">SKU: {activeVariant.sku}</p>
                )}
                <p
                  className={`text-sm font-semibold ${
                    activeStock > 0 ? 'text-forest' : 'text-danger'
                  }`}
                >
                  {activeStock > 0
                    ? t(
                        locale,
                        `স্টকে আছে (${fmtNum(activeStock)} ${unitLabel})`,
                        `In stock (${fmtNum(activeStock)} ${unitLabel})`,
                      )
                    : t(locale, 'স্টক শেষ', 'Out of stock')}
                </p>
                <p className="text-xs text-ink-muted">
                  {t(
                    locale,
                    `মোট সংগ্রহ: ${fmtNum(fabric.stock_yards)} ${unitLabel}`,
                    `Total stock: ${fmtNum(fabric.stock_yards)} ${unitLabel}`,
                  )}
                </p>
              </div>
            </div>

            {/* Available Shades */}
            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-ink">
                {t(locale, 'উপলব্ধ রঙের শেড:', 'Available shades:')}{' '}
                <span className="font-normal text-ink-muted">
                  {activeVariant
                    ? locale === 'en'
                      ? activeVariant.color_name_en
                      : activeVariant.color_name_bn
                    : '—'}
                </span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {fabric.variants.map((v) => {
                  const selected = activeVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVariant(v)}
                      aria-pressed={selected}
                      className={`min-h-[44px] px-3.5 rounded-[10px] border inline-flex items-center gap-2 text-xs sm:text-sm cursor-pointer transition-all ${
                        selected
                          ? 'border-forest bg-forest-soft/60 text-forest font-semibold ring-1 ring-forest/30'
                          : 'border-line bg-ivory-surface text-ink hover:border-gold-border'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-5 h-5 rounded-full border border-line-strong shrink-0 inline-flex items-center justify-center"
                        style={{ backgroundColor: v.hex }}
                      >
                        {selected && (
                          <Check className="w-3 h-3 text-white drop-shadow" aria-hidden="true" />
                        )}
                      </span>
                      <span>{locale === 'en' ? v.color_name_en : v.color_name_bn}</span>
                      <span className="text-xs text-ink-muted tabular-nums">
                        ({fmtNum(v.stock_yards)} {unitLabel})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary CTA (Tablet & Desktop) */}
            <div className="hidden md:flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={activeStock <= 0}
                onClick={() => navigate(customizeHref)}
                className="bt-btn-lift flex-1 min-w-[220px] min-h-[52px] px-6 rounded-[12px] bg-forest hover:bg-forest-hover text-ivory text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Scissors className="w-4 h-4 text-gold-light" aria-hidden="true" />
                <span>{t(locale, 'এই কাপড় দিয়ে বানান', 'Customize with this Fabric')}</span>
              </button>
              <Link
                href="/fabrics"
                className="min-h-[52px] px-5 rounded-[12px] border border-gold-border bg-ivory-surface hover:bg-sand/40 text-ink text-sm font-semibold inline-flex items-center justify-center"
              >
                {t(locale, 'অন্য কাপড় দেখুন', 'Browse All')}
              </Link>
            </div>

            {/* Technical Specifications Table (strictly existing DB fields) */}
            <div className="rounded-[14px] border border-line bg-ivory-surface overflow-hidden">
              <div className="px-4 sm:px-5 py-3 border-b border-line bg-ivory/70">
                <h2 className="font-serif text-lg font-semibold text-ink">
                  {t(locale, 'কাপড়ের বিবরণ ও স্পেসিফিকেশন', 'Fabric Specifications')}
                </h2>
              </div>
              <dl className="divide-y divide-line text-sm">
                <div className="px-4 sm:px-5 py-3 flex justify-between gap-4">
                  <dt className="text-ink-muted shrink-0">{t(locale, 'কোড', 'Code')}</dt>
                  <dd className="font-mono font-semibold text-ink text-right">{fabric.code}</dd>
                </div>
                {country && (
                  <div className="px-4 sm:px-5 py-3 flex justify-between gap-4">
                    <dt className="text-ink-muted shrink-0">{t(locale, 'উৎস দেশ', 'Country of Origin')}</dt>
                    <dd className="text-ink text-right">
                      {locale === 'en'
                        ? `${country.name_en} — ${country.origin_region_en}`
                        : `${country.name_bn} — ${country.origin_region_bn}`}
                    </dd>
                  </div>
                )}
                <div className="px-4 sm:px-5 py-3 flex justify-between gap-4">
                  <dt className="text-ink-muted shrink-0">{t(locale, 'উপাদান', 'Composition')}</dt>
                  <dd className="text-ink text-right">
                    {locale === 'en' ? fabric.composition_en : fabric.composition_bn}
                  </dd>
                </div>
                <div className="px-4 sm:px-5 py-3 flex justify-between gap-4">
                  <dt className="text-ink-muted shrink-0">{t(locale, 'বুনন', 'Weave')}</dt>
                  <dd className="text-ink text-right">
                    {locale === 'en' ? fabric.weave_en : fabric.weave_bn}
                  </dd>
                </div>
                <div className="px-4 sm:px-5 py-3 flex justify-between gap-4 tabular-nums">
                  <dt className="text-ink-muted shrink-0">GSM</dt>
                  <dd className="font-semibold text-ink text-right">{fmtNum(fabric.gsm)} GSM</dd>
                </div>
                <div className="px-4 sm:px-5 py-3 flex justify-between gap-4 tabular-nums">
                  <dt className="text-ink-muted shrink-0">{t(locale, 'বহর / প্রস্থ', 'Width')}</dt>
                  <dd className="font-semibold text-ink text-right">
                    {fmtNum(fabric.width_in)} {t(locale, 'ইঞ্চি', 'in')}
                  </dd>
                </div>
                <div className="px-4 sm:px-5 py-3 flex justify-between gap-4 tabular-nums">
                  <dt className="text-ink-muted shrink-0">{t(locale, 'দর', 'Rate')}</dt>
                  <dd className="font-semibold text-forest text-right">
                    {formatMoneyLocale(fabric.price_per_unit_bdt, locale)} / {unitLabel}
                  </dd>
                </div>
                {fabric.source_note && (
                  <div className="px-4 sm:px-5 py-3 text-xs text-ink-muted leading-relaxed bg-ivory/40">
                    {fabric.source_note}
                  </div>
                )}
              </dl>
            </div>

            {/* Compatible Garments */}
            {compatibleGarments.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-serif text-xl font-semibold text-ink flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-gold-dark" aria-hidden="true" />
                  <span>{t(locale, 'মানানসই পোশাকসমূহ', 'Compatible Garments')}</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {compatibleGarments.map(({ garment, recommended, charge }) => (
                    <button
                      key={garment.id}
                      type="button"
                      onClick={() => navigate(customizeHref)}
                      className="text-left rounded-[12px] border border-line hover:border-gold-border bg-ivory-surface overflow-hidden flex flex-col cursor-pointer transition-colors"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-sand/30 relative">
                        <img
                          src={garment.image_url}
                          alt={locale === 'en' ? garment.name_en : garment.name_bn}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                        {recommended && (
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-[7px] bg-gold text-midnight text-[11px] font-semibold leading-none shadow-sm">
                            {t(locale, 'সুপারিশকৃত', 'Recommended')}
                          </span>
                        )}
                      </div>
                      <div className="p-3 space-y-1">
                        <h3 className="font-semibold text-sm text-ink">
                          {locale === 'en' ? garment.name_en : garment.name_bn}
                        </h3>
                        <p className="text-xs text-forest font-medium tabular-nums">
                          {charge
                            ? `${formatMoneyLocale(charge.base_charge_bdt, locale)} ${t(locale, 'মজুরি', 'making')}`
                            : '—'}
                          <span className="text-ink-muted font-normal">
                            {' '}· ~{fmtNum(garment.lead_days)} {t(locale, 'দিন', 'days')}
                          </span>
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Fabrics */}
      {relatedFabrics.length > 0 && (
        <section className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 mt-12 pt-8 border-t border-line space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-ink">
              {t(locale, 'সম্পর্কিত কাপড়সমূহ', 'Related Fabrics')}
            </h2>
            <Link href="/fabrics" className="text-sm font-medium text-forest hover:underline">
              {t(locale, 'সব দেখুন', 'View all')}
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {relatedFabrics.map((rf) => {
              const rc = catalog?.countries.find((c) => c.id === rf.country_id);
              return (
                <Link
                  key={rf.id}
                  href={`/fabrics/${rf.id.toLowerCase()}`}
                  className="group bt-card-hover rounded-[14px] border border-line bg-ivory-surface overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-sand/30">
                    <img
                      src={rf.image_url}
                      alt={locale === 'en' ? rf.name_en : rf.name_bn}
                      referrerPolicy="no-referrer"
                      className="bt-img-zoom w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3.5 flex flex-col flex-1 gap-1">
                    <p className="text-[11px] text-ink-muted flex items-center gap-1.5">
                      <span className="font-mono">{rf.code}</span>
                      {rc && <span>· {locale === 'en' ? rc.name_en : rc.name_bn}</span>}
                    </p>
                    <h3 className="font-semibold text-sm text-ink leading-snug">
                      {locale === 'en' ? rf.name_en : rf.name_bn}
                    </h3>
                    <p className="mt-auto pt-1.5 text-sm font-bold text-forest tabular-nums">
                      {formatMoneyLocale(rf.price_per_unit_bdt, locale)}
                      <span className="text-xs font-normal text-ink-muted">
                        {' '}/ {t(locale, 'গজ', 'yd')}
                      </span>
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Mobile Sticky Customization CTA (above bottom nav) */}
      <div className="md:hidden fixed inset-x-0 bt-sticky-above-nav z-30 bg-ivory-surface border-t border-gold-border/75 px-4 py-3 shadow-[0_-6px_22px_-12px_rgba(11,34,26,0.22)] no-print">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-ink-muted leading-none">
              {t(locale, 'প্রতি গজ', 'Per yard')}
            </p>
            <p className="text-base font-bold text-forest tabular-nums leading-tight mt-0.5">
              {formatMoneyLocale(fabric.price_per_unit_bdt, locale)}
            </p>
          </div>
          <button
            type="button"
            disabled={activeStock <= 0}
            onClick={() => navigate(customizeHref)}
            className="flex-1 min-h-[48px] px-4 rounded-[11px] bg-forest hover:bg-forest-hover text-ivory text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
          >
            <Scissors className="w-4 h-4 text-gold-light shrink-0" aria-hidden="true" />
            <span className="truncate">
              {t(locale, 'এই কাপড় দিয়ে বানান', 'Customize with this Fabric')}
            </span>
          </button>
        </div>
      </div>

      {/* Fullscreen Lightbox Gallery */}
      {lightboxOpen && currentImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(locale, 'ফুলস্ক্রিন কাপড় গ্যালারি', 'Fullscreen fabric gallery')}
          className="fixed inset-0 z-[70] bg-obsidian/96 text-ivory flex flex-col p-4 sm:p-6"
        >
          <div className="flex items-center justify-between gap-3 pb-3">
            <div className="min-w-0">
              <p className="font-serif text-base sm:text-lg font-semibold truncate">
                {locale === 'en' ? fabric.name_en : fabric.name_bn}
              </p>
              <p className="text-xs text-ivory/70">{currentImage.label}</p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label={t(locale, 'বন্ধ করুন', 'Close')}
              className="w-11 h-11 rounded-[10px] border border-white/25 inline-flex items-center justify-center hover:bg-white/10 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative flex-1 min-h-0 flex items-center justify-center">
            <img
              src={currentImage.url}
              alt={currentImage.alt}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-full object-contain rounded-[10px]"
            />
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length)
                  }
                  aria-label={t(locale, 'আগের ছবি', 'Previous')}
                  className="absolute left-2 sm:left-4 w-11 h-11 rounded-full bg-obsidian/80 border border-white/25 inline-flex items-center justify-center cursor-pointer hover:bg-white/15"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((i) => (i + 1) % galleryImages.length)}
                  aria-label={t(locale, 'পরের ছবি', 'Next')}
                  className="absolute right-2 sm:right-4 w-11 h-11 rounded-full bg-obsidian/80 border border-white/25 inline-flex items-center justify-center cursor-pointer hover:bg-white/15"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4 overflow-x-auto">
              {galleryImages.map((img, idx) => (
                <button
                  key={img.url}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-16 h-16 rounded-[8px] overflow-hidden border-2 shrink-0 cursor-pointer ${
                    idx === activeImageIdx ? 'border-gold' : 'border-white/20 opacity-65'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
