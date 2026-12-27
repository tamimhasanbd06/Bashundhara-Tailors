'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  ExternalLink,
  Layers,
  MapPin,
  Ruler,
  Scissors,
} from 'lucide-react';
import { BRAND_DIRECTORY, toTelHref } from '../data/brandDirectory';
import { formatBdtFromMinor, toBnDigits } from '../domain/format';
import { Fabric, Product } from '../domain/types';
import { tailorService } from '../services';
import { GARMENT_CATEGORY_LABELS, t } from '../services/i18n';
import { useApp } from '../state/AppContext';
import { ProductSpriteTile } from '../components/home/HomeAssets';
import { LuxuryLogoLoader } from '../components/ui/LuxuryLogoLoader';
import {
  buildHomeDetailedFaqs,
  CORE_EIGHT_GARMENTS,
  getFabricSpriteCell,
  getProductSpriteCell,
  hasVerifiedShopLocation,
  HERO_PRIMARY_BANNER_SRC,
  HomeFaqEntry,
  selectFeaturedProducts,
  WHY_CHOOSE_FEATURES,
} from '../components/home/homeHelpers';

const ORDER_STEPS_FOUR: readonly {
  noBn: string;
  titleBn: string;
  descBn: string;
}[] = [
  {
    noBn: '০১',
    titleBn: 'পোশাক নির্বাচন',
    descBn: 'পাঞ্জাবি, জুব্বা, পায়জামা, কোট, কোটি, ব্লেজার, ফরমাল ড্রেস বা ব্লেজার প্যান্ট বেছে নিন।',
  },
  {
    noBn: '০২',
    titleBn: 'মাপ প্রদান',
    descBn: 'অনলাইনে নিজে মাপ দিন (নতুন বা আগের মাপ) অথবা সরাসরি দোকানে এসে মাপ দিন।',
  },
  {
    noBn: '০৩',
    titleBn: 'কাপড় ও নকশা নিশ্চিতকরণ',
    descBn: 'নিজের বা দোকানের কাপড়, কলার, হাতা ও বাড়তি কাজের খরচ যাচাই করে নিশ্চিত করুন।',
  },
  {
    noBn: '০৪',
    titleBn: 'ডেলিভারি',
    descBn: 'নির্ধারিত সময়ে প্রস্তুত পোশাক সংগ্রহ করুন; প্রয়োজনে আংশিক ডেলিভারি সুবিধা রয়েছে।',
  },
];

function FeatureIcon({ icon }: { icon: 'ruler' | 'scissors' | 'layers' | 'clock' }) {
  if (icon === 'ruler') return <Ruler className="w-5 h-5 text-forest shrink-0" aria-hidden="true" />;
  if (icon === 'scissors') return <Scissors className="w-5 h-5 text-forest shrink-0" aria-hidden="true" />;
  if (icon === 'layers') return <Layers className="w-5 h-5 text-forest shrink-0" aria-hidden="true" />;
  return <Clock className="w-5 h-5 text-forest shrink-0" aria-hidden="true" />;
}

/**
 * ছবি লোড ব্যর্থ হলে পরিষ্কার ফলব্যাকসহ স্থানীয় কার্ড ইমেজ
 */
function LocalCardImage({
  src,
  alt,
  className = 'w-full aspect-[4/3]',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-ivory flex items-center justify-center p-4 text-center text-xs text-ink-muted border-b border-line ${className}`}
      >
        <span>{alt}</span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-ivory border-b border-line ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="bt-img-zoom w-full h-full object-cover object-center select-none"
      />
    </div>
  );
}

/**
 * বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স — ইউনিফাইড হোমপেজ
 * প্রতিটি সেকশনে একই ব্যাকগ্রাউন্ড (bg-ivory-surface), পরিষ্কার border-t ডিভাইডার ও সুষম স্পেসিং (py-10 md:py-14)।
 * ক্রম:
 * ০১ একক ফুল-হাইট হিরো ব্যানার (কোনো স্লাইডার নেই)
 * ০২ আমাদের ৮টি পোশাক ও টেইলারিং সেবা
 * ০৩ নির্বাচিত নকশা / জনপ্রিয় কালেকশন
 * ০৪ ফেব্রিক্স ও কাপড়ের সংগ্রহ
 * ০৫ কীভাবে অর্ডার করবেন (৪ ধাপ)
 * ০৬ কেন বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স?
 * ০৭ প্রতিষ্ঠান পরিচিতি ও এলাকা (মাদানী নগর, সিদ্ধিরগঞ্জ)
 * ০৮ দ্রুত অ্যাকশন ব্যানার (CTA)
 * ০৯ বিস্তারিত FAQ অ্যাকর্ডিয়ন (৮টি প্রশ্ন-উত্তর)
 */
export function HomePage() {
  const { navigate, resetDraft, site, locale } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [faqs, setFaqs] = useState<HomeFaqEntry[]>(() => buildHomeDetailedFaqs([]));
  const [openFaq, setOpenFaq] = useState<string | null>('home-faq-garments');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const loadHomeData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, f, q] = await Promise.all([
        tailorService.listProducts(),
        tailorService.listFabrics(),
        tailorService.listFaqs(),
      ]);
      setProducts(selectFeaturedProducts(p, 4));
      setFabrics(f.filter((item) => item.published).slice(0, 3));
      setFaqs(buildHomeDetailedFaqs(q));
    } catch {
      setError('তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHomeData();
  }, [loadHomeData]);

  const shopVerified = hasVerifiedShopLocation(site);

  return (
    <div className="bg-ivory-surface text-ink overflow-x-clip">
      {/* ০১ • একক ফুল-হাইট হিরো ব্যানার (কোনো স্লাইডার, অ্যারো বা ডট নেই — 21:9 অনুপাতে কাটা-মুক্ত) */}
      <section aria-label={t(locale, 'প্রধান ব্যানার', 'Main banner')} className="w-full bg-[#e9dcc4] border-b border-line overflow-hidden">
        {/* ডেস্কটপ ও ট্যাবলেট (md+): পূর্ণ প্রস্থে একক ব্যানার ছবি (1493×640 ≈ 21:9) ও বামে স্থির টেক্সট */}
        <div className="hidden md:block relative w-full max-w-[var(--container-max-width)] mx-auto min-h-[340px] lg:min-h-[420px] aspect-[21/9] max-h-[780px] bg-[#e9dcc4] overflow-hidden">
          {heroImgFailed ? (
            <div className="absolute inset-0 bg-[#e9dcc4]" aria-hidden="true" />
          ) : (
            <img
              src={HERO_PRIMARY_BANNER_SRC}
              alt={t(
                locale,
                'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স — পাঞ্জাবি, জুব্বা, ব্লেজার, কোট ও কোটির সমন্বিত ডিসপ্লে',
                'Bashundhara Fabrics & Tailors — bespoke panjabi, jubba, blazer, coat, and koti display',
              )}
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-top select-none"
            />
          )}

          {/* বাম পাশে নরম স্যান্ড-আইভরি গ্রেডিয়েন্ট যেন সব স্ক্রিন সাইজে লেখার কনট্রাস্ট স্পষ্ট থাকে */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[46%] lg:w-[44%] bg-gradient-to-r from-[#ece1cb]/85 via-[#ece1cb]/45 to-transparent"
          />

          {/* বাম পাশে স্থির টেক্সট ও CTA (বাম দিকের প্রাকৃতিক খালি দেয়ালের ওপর — নেভবারের সাথে একই ১৪০০px অ্যালাইনমেন্ট) */}
          <div className="relative z-10 h-full w-full max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 flex items-center">
            <div className="max-w-[295px] lg:max-w-[420px] xl:max-w-[480px] py-4 lg:py-6">
              <p className="inline-flex items-center gap-1.5 lg:gap-2 text-xs lg:text-sm font-medium text-forest mb-1.5 lg:mb-3">
                <svg
                  className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 4 5 19" />
                  <circle cx="17.5" cy="6.5" r="1.4" />
                  <path d="M18.6 5.4c1.6-1.4 3.4-.2 2.4 1.8-.9 1.9-3.9 2.3-4.6 5.1-.5 2 .7 3.8-.8 5.2" />
                </svg>
                <span>{t(locale, BRAND_DIRECTORY.primaryNameBn, 'Bashundhara Fabrics & Tailors')}</span>
              </p>
              <h1 className="font-display text-[26px] lg:text-[40px] xl:text-[46px] font-bold leading-[1.16] text-ink mb-2 lg:mb-3.5">
                {locale === 'en' ? (
                  <>
                    Tailored to You,
                    <br />
                    Styled Your Way
                  </>
                ) : (
                  <>
                    আপনার মাপে,
                    <br />
                    আপনার পছন্দে
                  </>
                )}
              </h1>
              <p className="text-[12.5px] lg:text-[16px] xl:text-[17px] text-[#292929] leading-[1.45] lg:leading-relaxed max-w-[34ch] lg:max-w-[38ch] mb-3.5 lg:mb-6">
                {t(
                  locale,
                  'পাঞ্জাবি, জুব্বা, পায়জামা, কোট, ব্লেজার, কোটি, ব্লেজার প্যান্ট ও ফরমাল পোশাকের প্রিমিয়াম কাস্টম টেইলারিং।',
                  'Custom tailoring for panjabi, jubba, pajama, coat, blazer, koti, blazer pant, and formal shirts & trousers.',
                )}
              </p>
              <div className="flex flex-wrap gap-2.5 lg:gap-3">
                <button
                  type="button"
                  onClick={() => {
                    resetDraft();
                    navigate('/custom-order');
                  }}
                  className="bg-forest hover:bg-forest-hover text-white font-medium text-[13px] lg:text-[15px] px-4 lg:px-6 min-h-[42px] lg:min-h-[48px] rounded-[10px] cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors bt-btn-lift border border-gold/25 hover:border-gold/70"
                >
                  <span>{t(locale, 'নিজের মাপে বানান', 'Order Custom Fit')}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/products')}
                  className="border border-forest text-forest bg-ivory-surface/85 hover:bg-forest-soft hover:border-gold font-medium text-[13px] lg:text-[15px] px-4 lg:px-6 min-h-[42px] lg:min-h-[48px] rounded-[10px] cursor-pointer whitespace-nowrap shrink-0 transition-colors bt-btn-lift"
                >
                  {t(locale, 'কালেকশন দেখুন', 'Browse Collection')}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* মোবাইল (< md): উপরে একক ব্যানার ছবি (সব ৪টি পোশাক কাটা-মুক্ত), নিচে স্থির লেখা ও CTA */}
        <div className="md:hidden bg-ivory-surface">
          <div className="relative w-full aspect-[16/9] bg-[#e9dcc4] overflow-hidden">
            {heroImgFailed ? (
              <div className="w-full h-full bg-[#e9dcc4]" aria-hidden="true" />
            ) : (
              <img
                src={HERO_PRIMARY_BANNER_SRC}
                alt={t(
                  locale,
                  'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স — পাঞ্জাবি, জুব্বা, ব্লেজার, কোট ও কোটির সমন্বিত ডিসপ্লে',
                  'Bashundhara Fabrics & Tailors — bespoke panjabi, jubba, blazer, coat, and koti display',
                )}
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover object-[100%_top] select-none"
              />
            )}
          </div>
          <div className="px-4 py-6 bg-ivory-surface">
            <p className="inline-flex items-center gap-2 text-sm font-medium text-forest mb-2">
              <svg
                className="w-4 h-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 4 5 19" />
                <circle cx="17.5" cy="6.5" r="1.4" />
                <path d="M18.6 5.4c1.6-1.4 3.4-.2 2.4 1.8-.9 1.9-3.9 2.3-4.6 5.1-.5 2 .7 3.8-.8 5.2" />
              </svg>
              <span>{t(locale, BRAND_DIRECTORY.primaryNameBn, 'Bashundhara Fabrics & Tailors')}</span>
            </p>
            <h1 className="font-display text-[28px] sm:text-[32px] font-bold leading-[1.2] text-ink mb-3">
              {locale === 'en' ? (
                <>
                  Tailored to You,
                  <br />
                  Styled Your Way
                </>
              ) : (
                <>
                  আপনার মাপে,
                  <br />
                  আপনার পছন্দে
                </>
              )}
            </h1>
            <p className="text-sm text-[#292929] leading-relaxed mb-5">
              {t(
                locale,
                'পাঞ্জাবি, জুব্বা, পায়জামা, কোট, ব্লেজার, কোটি, ব্লেজার প্যান্ট ও ফরমাল পোশাকের প্রিমিয়াম কাস্টম টেইলারিং।',
                'Custom tailoring for panjabi, jubba, pajama, coat, blazer, koti, blazer pant, and formal shirts & trousers.',
              )}
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => {
                  resetDraft();
                  navigate('/custom-order');
                }}
                className="bg-forest hover:bg-forest-hover text-white font-medium px-6 min-h-[48px] rounded-[10px] cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors bt-btn-lift border border-gold/25 hover:border-gold/70"
              >
                <span>{t(locale, 'নিজের মাপে বানান', 'Order Custom Fit')}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="border border-forest text-forest bg-transparent hover:bg-forest-soft hover:border-gold font-medium px-6 min-h-[48px] rounded-[10px] cursor-pointer whitespace-nowrap transition-colors bt-btn-lift"
              >
                {t(locale, 'কালেকশন দেখুন', 'Browse Collection')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ০২ • আমাদের ৯টি পোশাক ও টেইলারিং সেবা */}
      <section className="bg-ivory-surface border-t border-line/70">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-12 md:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-3">
            <div>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">
                {t(locale, 'আমাদের ৯টি পোশাকের ক্যাটাগরি', 'Our 9 Garment Categories')}
              </h2>
              <p className="text-sm text-ink-muted mt-1.5 max-w-[65ch]">
                {t(
                  locale,
                  'শার্ট, প্যান্ট, পায়জামা, ব্লেজার, ব্লেজার প্যান্ট, কোটি, পাঞ্জাবি, জুব্বা ও শেরওয়ানি — সবগুলোর জন্য আলাদা ক্যাটালগ ও মাপ।',
                  'Dedicated catalog items and tailoring measurements for shirts, pants, pajamas, blazers, blazer pants, kotis, panjabis, jubbas, and sherwanis.',
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="text-sm font-medium text-forest hover:underline cursor-pointer whitespace-nowrap min-h-[44px] inline-flex items-center self-start sm:self-auto"
            >
              {t(locale, 'সব পোশাক দেখুন', 'View All Garments')}
            </button>
          </div>

          <div className="flex flex-wrap gap-2 mb-7">
            {Object.entries(GARMENT_CATEGORY_LABELS).map(([slug, label]) => (
              <button
                key={slug}
                type="button"
                onClick={() => navigate(`/products?category=${slug}`)}
                className="border border-line hover:border-forest hover:bg-forest-soft text-ink text-sm font-medium px-4 min-h-[40px] rounded-[10px] cursor-pointer whitespace-nowrap transition-colors"
              >
                {t(locale, label.bn, label.en)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
            {CORE_EIGHT_GARMENTS.map((garment) => (
              <article
                key={garment.id}
                className="group flex flex-col border border-line rounded-[14px] overflow-hidden bg-ivory-surface bt-card-hover"
              >
                <LocalCardImage
                  src={garment.imageSrc}
                  alt={garment.altBn}
                  className="w-full aspect-[4/3]"
                />
                <div className="p-4 flex flex-col flex-1">
                  <p className="text-xs text-ink-muted">{garment.nameEn}</p>
                  <h3 className="font-semibold text-lg text-ink mt-0.5 mb-1.5">
                    {garment.nameBn}
                  </h3>
                  <p className="text-sm text-ink-muted leading-relaxed mb-4 flex-1">
                    {garment.descBn}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 border-t border-line text-sm">
                    <button
                      type="button"
                      onClick={() => navigate(garment.href)}
                      className="text-forest font-medium hover:underline cursor-pointer min-h-[36px] inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>ডিজাইন</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(garment.orderHref)}
                      className="text-ink-muted hover:text-ink hover:underline cursor-pointer min-h-[36px] inline-flex items-center whitespace-nowrap"
                    >
                      অর্ডার
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(garment.measureHref)}
                      className="text-ink-muted hover:text-ink hover:underline cursor-pointer min-h-[36px] inline-flex items-center whitespace-nowrap"
                    >
                      মাপ দিন
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ০৩ • নির্বাচিত নকশা / জনপ্রিয় কালেকশন */}
      <section className="bt-editorial-wash border-t border-line/70">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-12 md:py-16">
          <div className="flex items-end justify-between mb-6 gap-4">
            <div>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">
                নির্বাচিত নকশা
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                নমুনা সেলাই মজুরি ও কাপড়ের হিসাব আলাদাভাবে দেখানো হয়েছে।
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="text-sm font-medium text-forest hover:underline cursor-pointer whitespace-nowrap min-h-[44px] inline-flex items-center"
            >
              সব নকশা দেখুন
            </button>
          </div>

          {error ? (
            <div
              role="alert"
              className="border border-danger/40 bg-danger-soft rounded-[14px] px-5 py-8 text-center space-y-4"
            >
              <p className="text-sm font-medium text-danger">{error}</p>
              <button
                type="button"
                onClick={() => void loadHomeData()}
                className="bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
              >
                আবার চেষ্টা করুন
              </button>
            </div>
          ) : loading ? (
            <div className="border border-line rounded-[14px] bg-ivory/40 py-10">
              <LuxuryLogoLoader
                compact
                labelBn="নির্বাচিত নকশা লোড হচ্ছে…"
                labelEn="Loading Featured Designs…"
              />
            </div>
          ) : products.length === 0 ? (
            <p className="text-ink-muted py-10 border border-line rounded-[14px] bg-ivory-surface text-center text-sm">
              বর্তমানে কোনো প্রকাশিত পোশাক নেই।
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="group flex flex-col border border-line rounded-[14px] overflow-hidden bg-ivory-surface bt-card-hover"
                >
                  {product.imageSrc ? (
                    <LocalCardImage
                      src={product.imageSrc}
                      alt={product.nameBn}
                      className="w-full aspect-square"
                    />
                  ) : (
                    <ProductSpriteTile
                      cell={getProductSpriteCell(product)}
                      alt={product.nameBn}
                      swatchHex={product.visualTone}
                      className="w-full aspect-square"
                    />
                  )}
                  <div className="p-4 flex flex-col flex-1">
                    <div className="text-xs text-ink-muted mb-1">
                      {product.categoryLabelBn} · {product.colorBn}
                    </div>
                    <h3 className="font-semibold text-base text-ink mb-2">{product.nameBn}</h3>
                    <div className="text-sm text-ink-muted tabular-nums mb-4 mt-auto">
                      সেলাই মজুরি {formatBdtFromMinor(product.stitchingMinor)} থেকে
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/products/${product.slug}`)}
                      className="w-full border border-forest text-forest hover:bg-forest hover:text-white min-h-[44px] rounded-[10px] text-sm font-medium transition-colors cursor-pointer"
                    >
                      বিস্তারিত দেখুন
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ০৪ • ফেব্রিক্স ও কাপড়ের সংগ্রহ */}
      <section className="bg-ivory-surface border-t border-line/70">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-12 md:py-16">
          <div className="flex items-end justify-between mb-6 gap-4">
            <div>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">
                ফেব্রিক্স ও কাপড়ের সংগ্রহ
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                দোকানের কাপড় বাছুন অথবা নিজের কাপড় নিয়ে এসে সেলাই করান।
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/fabrics')}
              className="text-sm font-medium text-forest hover:underline cursor-pointer whitespace-nowrap min-h-[44px] inline-flex items-center"
            >
              সব কাপড় দেখুন
            </button>
          </div>

          {loading ? (
            <div className="border border-line rounded-[14px] bg-ivory/40 py-10">
              <LuxuryLogoLoader
                compact
                labelBn="কাপড়ের সংগ্রহ লোড হচ্ছে…"
                labelEn="Loading Fabrics…"
              />
            </div>
          ) : fabrics.length === 0 ? (
            <p className="text-ink-muted py-8 border border-line rounded-[14px] bg-ivory-surface text-center text-sm">
              বর্তমানে কোনো প্রকাশিত কাপড় নেই।
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 lg:gap-6">
              {fabrics.map((fab) => (
                <article
                  key={fab.id}
                  className="group border border-line rounded-[14px] overflow-hidden bg-ivory-surface flex flex-col bt-card-hover"
                >
                  {fab.imageSrc ? (
                    <LocalCardImage
                      src={fab.imageSrc}
                      alt={fab.nameBn}
                      className="w-full h-48"
                    />
                  ) : (
                    <ProductSpriteTile
                      cell={getFabricSpriteCell(fab)}
                      alt={fab.nameBn}
                      swatchHex={fab.swatchHex}
                      className="w-full h-48"
                    />
                  )}
                  <div className="p-4 flex flex-col flex-1">
                    <div className="text-xs text-ink-muted mb-1">
                      {fab.colorBn} · প্রস্থ {toBnDigits(fab.widthIn)} ইঞ্চি
                    </div>
                    <h3 className="font-semibold text-base text-ink mb-2">{fab.nameBn}</h3>
                    <div className="flex items-center justify-between text-sm tabular-nums mt-auto">
                      <span className="font-semibold text-ink">
                        {formatBdtFromMinor(fab.pricePerYardMinor)} / গজ
                      </span>
                      <span className="text-ink-muted">
                        প্রাপ্য {toBnDigits(fab.availableYards)} গজ
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ০৫ • কীভাবে অর্ডার করবেন (৪ ধাপ) */}
      <section className="bt-editorial-wash border-t border-line/70">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-12 md:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
            <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">
              কীভাবে অর্ডার করবেন
            </h2>
            <button
              type="button"
              onClick={() => navigate('/measurement-guide')}
              className="text-sm font-medium text-forest hover:underline cursor-pointer self-start sm:self-auto min-h-[44px] inline-flex items-center whitespace-nowrap"
            >
              মাপের নিয়ম দেখুন
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
            {ORDER_STEPS_FOUR.map((step) => (
              <div
                key={step.noBn}
                className="bg-ivory-surface border border-line rounded-[14px] p-6 flex flex-col bt-card-hover"
              >
                <span className="font-display text-lg font-semibold text-gold-hover tabular-nums mb-3">
                  {step.noBn}
                </span>
                <h3 className="font-semibold text-lg text-ink mb-1.5">{step.titleBn}</h3>
                <p className="text-sm text-ink-muted leading-relaxed">{step.descBn}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ০৬ • কেন বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স? */}
      <section className="bg-ivory-surface border-t border-line/70">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-12 md:py-16">
          <div className="mb-7 max-w-[60ch]">
            <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">
              কেন {BRAND_DIRECTORY.primaryNameBn}?
            </h2>
            <p className="text-sm text-ink-muted mt-1.5">
              এক জায়গায় মাপ, অর্ডার, কাপড়ের হিসাব ও ডেলিভারি সমন্বয়।
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WHY_CHOOSE_FEATURES.map((feature) => (
              <div
                key={feature.id}
                className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-2.5"
              >
                <FeatureIcon icon={feature.icon} />
                <h3 className="font-semibold text-base text-ink">{feature.titleBn}</h3>
                <p className="text-sm text-ink-muted leading-relaxed">{feature.descBn}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ০৭ • প্রতিষ্ঠান পরিচিতি ও এলাকা (মাদানী নগর, সিদ্ধিরগঞ্জ) */}
      <section className="bt-editorial-wash border-t border-line/70" aria-label="প্রতিষ্ঠান পরিচিতি ও এলাকা">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-12 md:py-16">
          <div className="border border-line rounded-[14px] bg-ivory-surface p-6 md:p-8 lg:p-10 space-y-6 shadow-[var(--shadow-card)]">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-line pb-5">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-forest mt-1 shrink-0" aria-hidden="true" />
                <div className="space-y-1">
                  <h2 className="font-display text-2xl font-bold text-ink">
                    প্রতিষ্ঠান পরিচিতি ও এলাকা
                  </h2>
                  <p className="text-sm font-medium text-ink">
                    {BRAND_DIRECTORY.primaryNameBn} ({BRAND_DIRECTORY.englishName})
                  </p>
                  <p className="text-sm text-ink-muted">
                    এলাকা: {BRAND_DIRECTORY.verifiedAreaBn}
                    {shopVerified && site?.address ? ` · ${site.address}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="border border-line-strong text-ink hover:bg-forest-soft/50 px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer whitespace-nowrap transition-colors"
                >
                  বিস্তারিত পরিচিতি
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="border border-forest text-forest hover:bg-forest hover:text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer whitespace-nowrap transition-colors"
                >
                  যোগাযোগ করুন
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div className="space-y-2">
                <h3 className="font-semibold text-base text-ink">ব্যবসার পরিচয়</h3>
                <p className="text-ink-muted leading-relaxed">
                  {BRAND_DIRECTORY.tailoringScopeBn}।
                </p>
                <p className="text-xs text-ink-muted leading-relaxed pt-1">
                  {BRAND_DIRECTORY.formerOwnerNoteBn}।
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-semibold text-base text-ink">যাচাই নোট ও Facebook পেজ</h3>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {BRAND_DIRECTORY.verificationWarningBn}
                </p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {BRAND_DIRECTORY.facebookPageNoteBn}:{' '}
                  <a
                    href={BRAND_DIRECTORY.facebookPageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-forest hover:underline font-medium tabular-nums break-all"
                  >
                    <span>facebook.com/profile.php?id={BRAND_DIRECTORY.facebookPageId}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-line space-y-3">
              <p className="text-xs font-medium text-ink-muted">
                তালিকাভুক্ত শাখা পরিচিতি (পূর্ণ দোকান নম্বর ও শাখার সংখ্যা যাচাইসাপেক্ষ):
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {BRAND_DIRECTORY.branches.map((branch) => (
                  <article
                    key={branch.id}
                    className="border border-line rounded-[10px] bg-ivory-surface p-4 space-y-1.5"
                  >
                    <h3 className="text-sm font-semibold text-ink">{branch.labelBn}</h3>
                    <p className="text-xs text-ink-muted leading-relaxed">{branch.addressBn}</p>
                    <p className="text-xs font-medium text-ink tabular-nums pt-1">
                      হটলাইন:{' '}
                      {branch.hotlinesBn.map((phone, idx) => (
                        <span key={phone}>
                          {idx > 0 ? ' / ' : ''}
                          <a
                            href={toTelHref(phone)}
                            className="text-forest hover:underline whitespace-nowrap"
                          >
                            {phone}
                          </a>
                        </span>
                      ))}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ০৮ • দ্রুত অ্যাকশন ব্যানার (CTA) — ইউনিফাইড ব্যাকগ্রাউন্ডে সফট গোল্ড-হেয়ারলাইন কার্ড */}
      <section className="bg-ivory-surface border-t border-line/70">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-12 md:py-16">
          <div className="bt-editorial-wash border border-gold-border/90 rounded-[14px] p-6 md:p-10 lg:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-[var(--shadow-card)]">
            <div className="space-y-2 max-w-[58ch]">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">
                কাপড় আপনার হোক বা আমাদের—মাপমতো তৈরি করুন আজই
              </h2>
              <p className="text-sm md:text-base text-ink-muted leading-relaxed">
                নিজের কাপড় নিয়ে এলে আলাদা ট্যাগে হিসাব রাখা হয় এবং কেবল সেলাই মজুরি যোগ হয়। অনলাইনে নিজে মাপ দিন অথবা দোকানে এসে মাপ দিন।
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  resetDraft();
                  navigate('/custom-order');
                }}
                className="bt-btn-lift bg-forest hover:bg-forest-hover text-white font-medium px-6 min-h-[48px] rounded-[10px] border border-gold/30 hover:border-gold/70 cursor-pointer inline-flex items-center gap-2 whitespace-nowrap transition-colors"
              >
                <span>কাস্টম অর্ডার করুন</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/measure')}
                className="bt-btn-lift border border-forest text-forest bg-ivory-surface hover:bg-forest-soft/60 hover:border-gold font-medium px-6 min-h-[48px] rounded-[10px] cursor-pointer whitespace-nowrap transition-colors"
              >
                মাপ প্রদান করুন
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ০৯ • বিস্তারিত FAQ (সচরাচর জিজ্ঞাসা) — ৮টি প্রশ্ন-উত্তর */}
      <section className="bt-editorial-wash border-t border-line/70">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-12 md:py-16">
          <div className="flex items-end justify-between mb-6 gap-4">
            <div>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">
                সচরাচর জিজ্ঞাসা (FAQ)
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                ৮টি পোশাক, নিজের কাপড়, মাপ, ডেলিভারি সময়, অবস্থান ও Facebook পেজ সম্পর্কিত সাধারণ প্রশ্ন।
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/faq')}
              className="text-sm font-medium text-forest hover:underline cursor-pointer min-h-[44px] inline-flex items-center whitespace-nowrap"
            >
              আরও প্রশ্ন
            </button>
          </div>
          <div className="divide-y divide-line border border-line rounded-[14px] bg-ivory-surface">
            {faqs.map((item) => {
              const expanded = openFaq === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenFaq(expanded ? null : item.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left min-h-[54px] cursor-pointer hover:bg-ivory/60 transition-colors"
                  >
                    <span className="font-semibold text-base text-ink">{item.questionBn}</span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`w-5 h-5 text-ink-muted transition-transform motion-reduce:transition-none shrink-0 ${
                        expanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {expanded && (
                    <div className="px-5 pb-4 text-sm text-ink-muted leading-relaxed">
                      {item.answerBn}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
