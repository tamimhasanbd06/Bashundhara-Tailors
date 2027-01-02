import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Maximize2, RotateCw, Ruler, Scissors, X } from 'lucide-react';
import { formatBdtFromMinor, toBnDigits } from '../../domain/format';
import { MeasurementTemplate, Product } from '../../domain/types';
import { tailorService } from '../../services';
import { useApp } from '../../state/AppContext';
import { DemoNotice, MoneyText } from '../DesignPrimitives';
import { ProductSpriteTile } from '../home/HomeAssets';
import { MobilePageHeader, MobileStickyActions } from '../mobile';
import {
  APPROVED_MEASUREMENT_METHODS,
  buildCustomOrderHref,
  buildMeasurementChecklist,
  getDetailSpriteCell,
  isDetailOrderable,
  sanitizeProductSlug,
} from './productDetailHelpers';

/**
 * বসুন্ধরা টেইলার্স — ০৩-ক্যাটালগ / ০২-পোশাকের-বিস্তারিত (/products/:slug)
 * ক্রম: ফেরার পথ → ০১ ছবি (অনুমোদিত ঘর/ফলব্যাক ও বড় প্রিভিউ) → ০২ বিবরণ (মাপের-ছকসহ) → ০৩ করণীয়।
 * UI থেকে সরাসরি fetch বা localStorage নিষিদ্ধ; কেবল tailorService পোর্ট ব্যবহৃত।
 */
export function ProductDetailPageSection({ slug }: { slug: string }) {
  const { navigate, resetDraft } = useApp();
  const [product, setProduct] = useState<Product | null>(null);
  const [template, setTemplate] = useState<MeasurementTemplate | null>(null);
  const [templateError, setTemplateError] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState<boolean>(false);
  const [imgFailed, setImgFailed] = useState<boolean>(false);
  const zoomTriggerRef = useRef<HTMLButtonElement | null>(null);
  const zoomCloseRef = useRef<HTMLButtonElement | null>(null);
  const requestSeq = useRef(0);

  const cleanSlug = sanitizeProductSlug(slug);

  const loadProduct = useCallback(async (targetSlug: string) => {
    if (!targetSlug) {
      setProduct(null);
      setTemplate(null);
      setTemplateError(false);
      setError(null);
      setLoading(false);
      return;
    }

    const seq = (requestSeq.current += 1);
    setLoading(true);
    setError(null);
    setTemplateError(false);
    setZoomOpen(false);
    setImgFailed(false);

    try {
      const found = await tailorService.getProductBySlug(targetSlug);
      if (requestSeq.current !== seq) return;
      setProduct(found);

      if (found) {
        try {
          const tpl = await tailorService.getMeasurementTemplate(found.category);
          if (requestSeq.current === seq) {
            setTemplate(tpl);
          }
        } catch {
          if (requestSeq.current === seq) {
            setTemplate(null);
            setTemplateError(true);
          }
        }
      } else {
        setTemplate(null);
      }
    } catch {
      if (requestSeq.current !== seq) return;
      setProduct(null);
      setTemplate(null);
      setError('পোশাকের বিবরণ লোড করা যায়নি। সংযোগ যাচাই করে আবার চেষ্টা করুন।');
    } finally {
      if (requestSeq.current === seq) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadProduct(cleanSlug);
  }, [cleanSlug, loadProduct]);

  // বড় ছবির মোডাল কিবোর্ড (Esc) ও স্ক্রল লক + ফোকাস ফেরত
  useEffect(() => {
    if (!zoomOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    zoomCloseRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setZoomOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      zoomTriggerRef.current?.focus();
    };
  }, [zoomOpen]);

  const backButton = (
    <button
      type="button"
      onClick={() => navigate('/products')}
      className="hidden md:inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline min-h-[44px] mb-4 cursor-pointer"
    >
      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
      <span>সকল পোশাকে ফিরুন</span>
    </button>
  );

  if (loading) {
    return (
      <div
        className="min-h-[75vh] max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-8 md:py-12"
        aria-busy="true"
        data-testid="product-detail-skeleton"
      >
        <div className="h-9 w-36 rounded-[10px] bg-sand/50 animate-pulse mb-6 hidden md:block" />
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-start">
          <div className="md:col-span-6 aspect-[4/3] w-full rounded-[16px] bg-sand/60 border border-line/60 animate-pulse" />
          <div className="md:col-span-6 space-y-4">
            <div className="h-4 w-28 rounded bg-sand/50 animate-pulse" />
            <div className="h-9 w-4/5 rounded-[10px] bg-sand/65 animate-pulse" />
            <div className="h-4 w-full rounded bg-sand/45 animate-pulse" />
            <div className="h-4 w-5/6 rounded bg-sand/40 animate-pulse" />
            <div className="h-24 w-full rounded-[14px] bg-sand/55 animate-pulse" />
            <div className="h-12 w-48 rounded-[10px] bg-sand/60 animate-pulse" />
          </div>
        </div>
        <span className="sr-only">পোশাকের বিবরণ লোড হচ্ছে…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10">
        {backButton}
        <div
          role="alert"
          className="max-w-xl mx-auto py-12 px-6 text-center border border-danger/40 rounded-[14px] bg-danger-soft space-y-4"
        >
          <h1 className="font-display text-2xl font-bold text-ink">তথ্য লোড করা যায়নি</h1>
          <p className="text-sm text-danger">{error}</p>
          <button
            type="button"
            onClick={() => void loadProduct(cleanSlug)}
            className="inline-flex items-center gap-2 bg-forest hover:bg-forest-hover text-white px-6 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
            <span>আবার চেষ্টা করুন</span>
          </button>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-16 text-center space-y-4">
        <p className="text-xs font-medium text-forest">৪০৪ · পোশাক পাওয়া যায়নি</p>
        <h1 className="font-display text-3xl font-bold text-ink">পোশাকটি খুঁজে পাওয়া যায়নি</h1>
        <p className="text-sm text-ink-muted max-w-md mx-auto">
          ঠিকানাটি ভুল হতে পারে অথবা পোশাকটি বর্তমানে প্রকাশের তালিকায় নেই। সকল পোশাক থেকে বেছে নিন।
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="bg-forest hover:bg-forest-hover text-white px-6 min-h-[48px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            সকল পোশাকে ফিরুন
          </button>
        </div>
      </div>
    );
  }

  const spriteCell = getDetailSpriteCell(product);
  const activeImageSrc = product.imageSrc && !imgFailed ? product.imageSrc : null;
  const hasZoomableMedia = Boolean(activeImageSrc || spriteCell);
  const orderable = isDetailOrderable(product);
  const checklist = template ? buildMeasurementChecklist(template) : null;

  return (
    <>
      <MobilePageHeader
        title={product.nameBn}
        subtitle={product.categoryLabelBn}
        onBack={() => navigate('/products')}
      />
      <div className={`max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-10 ${orderable ? 'pb-24 md:pb-10' : ''} bt-fade-in`}>
        {backButton}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-start">
        {/* উপাদান ০১ • ছবি */}
        <section
          aria-label="পোশাকের ছবি"
          className="space-y-3 md:sticky md:top-[calc(var(--header-height)+24px)]"
        >
          <div className="group relative rounded-[14px] overflow-hidden border border-line bg-ivory-surface shadow-[var(--shadow-card)]">
            {activeImageSrc ? (
              <div className="relative w-full aspect-square overflow-hidden bg-sand/50">
                <img
                  src={activeImageSrc}
                  alt={`${product.nameBn} — ${product.colorBn}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="bt-img-zoom w-full h-full object-cover object-center select-none"
                />
              </div>
            ) : (
              <ProductSpriteTile
                cell={spriteCell}
                alt={`${product.nameBn} — ${product.colorBn}`}
                swatchHex={product.visualTone}
                showSampleTag={Boolean(spriteCell)}
                className="w-full aspect-square"
              />
            )}
            {hasZoomableMedia && (
              <button
                ref={zoomTriggerRef}
                type="button"
                aria-label="বড় করে ছবি দেখুন"
                onClick={() => setZoomOpen(true)}
                className="bt-btn-lift absolute top-3 right-3 inline-flex items-center gap-1.5 bg-ivory-surface/95 hover:bg-white text-ink border border-gold-border/80 px-3 min-h-[44px] rounded-[10px] text-xs font-medium cursor-pointer transition-colors"
              >
                <Maximize2 className="w-4 h-4 text-forest" aria-hidden="true" />
                <span>বড় করে দেখুন</span>
              </button>
            )}
          </div>

          <p className="text-xs text-ink-muted leading-relaxed">
            {activeImageSrc || spriteCell
              ? 'অনুমোদিত নমুনা ছবি। কাপড়ের আসল রঙ আলো ও পর্দাভেদে সামান্য ভিন্ন হতে পারে।'
              : 'এই রঙের আলাদা অনুমোদিত ছবি এখনো যোগ হয়নি, তাই ভুল রঙের ছবি না দেখিয়ে রঙের নমুনা দেখানো হচ্ছে।'}
          </p>
        </section>

        {/* উপাদান ০২ • বিবরণ ও উপাদান ০৩ • করণীয় */}
        <div className="space-y-6">
          <section
            aria-label="পোশাকের বিবরণ"
            className="border border-line rounded-[14px] bg-ivory-surface p-6 md:p-8 space-y-6"
          >
            <div>
              <p className="text-xs font-medium text-ink-muted mb-2 tabular-nums">
                {product.code} · {product.categoryLabelBn}
              </p>
              <h1 className="font-display text-3xl font-bold text-ink mb-3">{product.nameBn}</h1>
              <p className="text-sm text-ink-muted leading-relaxed">{product.descriptionBn}</p>
            </div>

            <dl className="divide-y divide-line border-y border-line text-sm">
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">রং</dt>
                <dd className="font-medium text-ink inline-flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="w-3.5 h-3.5 rounded-full border border-line-strong inline-block shrink-0"
                    style={{ backgroundColor: product.visualTone }}
                  />
                  <span>{product.colorBn}</span>
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">উপাদান (নমুনা)</dt>
                <dd className="font-medium text-ink text-right">{product.materialBn}</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">ফিট</dt>
                <dd className="font-medium text-ink">{product.fitBn}</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">সেলাই মজুরি (কাপড় ছাড়া)</dt>
                <dd className="font-bold text-ink">
                  <MoneyText minor={product.stitchingMinor} />
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">আনুমানিক কাপড় প্রয়োজন</dt>
                <dd className="font-medium text-ink tabular-nums">
                  {toBnDigits(product.requiredFabricYards)} গজ
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-ink-muted">আনুমানিক সময়</dt>
                <dd className="font-medium text-ink tabular-nums">
                  {toBnDigits(product.estimatedDaysMin)}–{toBnDigits(product.estimatedDaysMax)} দিন
                </dd>
              </div>
            </dl>

            {/* উপাদান ০৩ • করণীয় */}
            <section aria-label="অর্ডার করণীয়" className="space-y-3">
              {orderable ? (
                <button
                  type="button"
                  onClick={() => {
                    resetDraft({ productId: product.id, category: product.category });
                    navigate(buildCustomOrderHref(product));
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-hover text-white font-semibold min-h-[48px] rounded-[10px] text-sm cursor-pointer transition-colors"
                >
                  <Scissors className="w-4 h-4" aria-hidden="true" />
                  <span>নিজের মাপে বানান</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full border border-line bg-ivory text-ink-subtle font-semibold min-h-[48px] rounded-[10px] text-sm cursor-not-allowed"
                >
                  বন্ধ — অর্ডার অযোগ্য
                </button>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/fabrics')}
                  className="w-full border border-line-strong bg-white hover:bg-forest-soft text-ink min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer transition-colors"
                >
                  কাপড়ের ক্যাটালগ দেখুন
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/measurement-guide')}
                  className="w-full inline-flex items-center justify-center gap-1.5 border border-line-strong bg-white hover:bg-forest-soft text-ink min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer transition-colors"
                >
                  <Ruler className="w-4 h-4 text-forest" aria-hidden="true" />
                  <span>মাপের নির্দেশিকা</span>
                </button>
              </div>

              <p className="text-xs text-ink-muted leading-relaxed">
                মজুরি ({formatBdtFromMinor(product.stitchingMinor)}) ও কাপড়ের মূল্য আলাদাভাবে হিসাব করা হয়। চূড়ান্ত মূল্য ও তারিখ দোকান পর্যালোচনার পর নিশ্চিত করবে।
              </p>
            </section>
          </section>

          {/* মাপের ছক সারাংশ (মাপের-ছক.json) — L05 সম্পূর্ণ বাদ */}
          <section
            aria-label="প্রয়োজনীয় মাপ ও পদ্ধতি"
            className="border border-line rounded-[14px] bg-ivory-surface p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-ink">
                  {product.categoryLabelBn}র মাপের তালিকা
                </h2>
                <p className="text-xs text-ink-muted mt-1">
                  অনুমোদিত মাপের ছক অনুযায়ী ({checklist ? `${toBnDigits(checklist.totalCount)}টি অংশ` : 'ছক'})
                </p>
              </div>
              {checklist && (
                <span className="text-xs text-ink-muted tabular-nums shrink-0">
                  সংস্করণ {toBnDigits(checklist.version)}
                </span>
              )}
            </div>

            {checklist ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-ink">আবশ্যিক মাপ</h3>
                  <p className="text-ink-muted leading-relaxed">
                    {checklist.requiredLabels.join(' · ')}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-ink">ঐচ্ছিক মাপ</h3>
                  <p className="text-ink-muted leading-relaxed">
                    {checklist.optionalLabels.length > 0
                      ? checklist.optionalLabels.join(' · ')
                      : 'নেই'}
                  </p>
                </div>
              </div>
            ) : templateError ? (
              <p className="text-xs text-danger">মাপের তালিকা লোড করা যায়নি।</p>
            ) : null}

            <div className="border-t border-line pt-4 space-y-2.5">
              <h3 className="text-xs font-semibold text-ink">মাপ দেওয়ার অনুমোদিত পদ্ধতি (২টি)</h3>
              <ul className="divide-y divide-line text-xs text-ink-muted leading-relaxed">
                {APPROVED_MEASUREMENT_METHODS.map((method) => (
                  <li key={method.id} className="py-2.5 first:pt-1 last:pb-0">
                    <span className="font-semibold text-ink">{method.titleBn}: </span>
                    <span>{method.descBn}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <DemoNotice />
        </div>
      </div>

      {/* বড় ছবির প্রিভিউ মোডাল (শুধু অনুমোদিত ছবি থাকলে) */}
      {zoomOpen && hasZoomableMedia && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${product.nameBn} — বড় ছবি`}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setZoomOpen(false);
            }
          }}
        >
          <div className="bt-panel-in w-full max-w-[680px] rounded-[14px] border border-gold-border/70 bg-ivory-surface shadow-[var(--shadow-elevated)] overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-line">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-ink truncate">{product.nameBn}</p>
                <p className="text-xs text-ink-muted tabular-nums">
                  {product.code} · {product.colorBn}
                </p>
              </div>
              <button
                ref={zoomCloseRef}
                type="button"
                aria-label="বড় ছবি বন্ধ করুন"
                onClick={() => setZoomOpen(false)}
                className="w-11 h-11 inline-flex items-center justify-center rounded-[10px] border border-line text-ink hover:bg-forest-soft cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="bg-sand/60">
              {activeImageSrc ? (
                <div className="w-full aspect-square max-h-[75vh] overflow-hidden bg-sand/60 flex items-center justify-center">
                  <img
                    src={activeImageSrc}
                    alt={`${product.nameBn} — বড় প্রিভিউ`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <ProductSpriteTile
                  cell={spriteCell}
                  alt={`${product.nameBn} — বড় প্রিভিউ`}
                  swatchHex={product.visualTone}
                  showSampleTag
                  className="w-full aspect-square max-h-[75vh]"
                />
              )}
            </div>
          </div>
        </div>
      )}
      </div>

      {orderable && (
        <MobileStickyActions aboveNav>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] text-ink-muted leading-tight">সেলাই মজুরি</div>
              <div className="text-base font-bold text-ink tabular-nums truncate">
                <MoneyText minor={product.stitchingMinor} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                resetDraft({ productId: product.id, category: product.category });
                navigate(buildCustomOrderHref(product));
              }}
              className="inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-hover text-white font-semibold min-h-[48px] px-5 rounded-[10px] text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Scissors className="w-4 h-4" aria-hidden="true" />
              <span>নিজের মাপে বানান</span>
            </button>
          </div>
        </MobileStickyActions>
      )}
    </>
  );
}
