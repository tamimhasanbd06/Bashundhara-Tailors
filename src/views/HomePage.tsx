'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  ExternalLink,
  Layers,
  MapPin,
  PackageCheck,
  Ruler,
  Scissors,
  Shirt,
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
  HERO_PRIMARY_BANNER_WEBP_DESKTOP,
  HERO_PRIMARY_BANNER_WEBP_MOBILE,
  HomeFaqEntry,
  selectFeaturedProducts,
  WHY_CHOOSE_FEATURES,
} from '../components/home/homeHelpers';

const ORDER_STEPS_FOUR: readonly {
  noBn: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  icon: 'shirt' | 'ruler' | 'layers' | 'check';
}[] = [
  {
    noBn: '০১',
    titleBn: 'পোশাক নির্বাচন',
    titleEn: 'Select Garment',
    descBn: 'পাঞ্জাবি, জুব্বা, পায়জামা, কোট, কোটি, ব্লেজার, ফরমাল ড্রেস বা ব্লেজার প্যান্ট বেছে নিন।',
    descEn: 'Choose panjabi, jubba, pajama, coat, koti, blazer, formal set, or blazer pant.',
    icon: 'shirt',
  },
  {
    noBn: '০২',
    titleBn: 'মাপ প্রদান',
    titleEn: 'Provide Measurements',
    descBn: 'অনলাইনে নিজে মাপ দিন (নতুন বা আগের মাপ) অথবা সরাসরি দোকানে এসে মাপ দিন।',
    descEn: 'Submit your measurements online (new or saved) or visit our shop in person.',
    icon: 'ruler',
  },
  {
    noBn: '০৩',
    titleBn: 'কাপড় ও নকশা নিশ্চিতকরণ',
    titleEn: 'Confirm Fabric & Style',
    descBn: 'নিজের বা দোকানের কাপড়, কলার, হাতা ও বাড়তি কাজের খরচ যাচাই করে নিশ্চিত করুন।',
    descEn: 'Review your fabric source, collar, sleeve, and tailoring work charges clearly.',
    icon: 'layers',
  },
  {
    noBn: '০৪',
    titleBn: 'ডেলিভারি',
    titleEn: 'Delivery',
    descBn: 'নির্ধারিত সময়ে প্রস্তুত পোশাক সংগ্রহ করুন; প্রয়োজনে আংশিক ডেলিভারি সুবিধা রয়েছে।',
    descEn: 'Collect your tailored garments on schedule; partial delivery is supported.',
    icon: 'check',
  },
];

function FeatureIcon({ icon }: { icon: 'ruler' | 'scissors' | 'layers' | 'clock' }) {
  const cls = 'w-5 h-5 text-forest shrink-0';
  if (icon === 'ruler') return <Ruler className={cls} aria-hidden="true" />;
  if (icon === 'scissors') return <Scissors className={cls} aria-hidden="true" />;
  if (icon === 'layers') return <Layers className={cls} aria-hidden="true" />;
  return <Clock className={cls} aria-hidden="true" />;
}

function StepIcon({ icon }: { icon: 'shirt' | 'ruler' | 'layers' | 'check' }) {
  const cls = 'w-5 h-5 text-forest shrink-0';
  if (icon === 'shirt') return <Shirt className={cls} aria-hidden="true" />;
  if (icon === 'ruler') return <Ruler className={cls} aria-hidden="true" />;
  if (icon === 'layers') return <Layers className={cls} aria-hidden="true" />;
  return <PackageCheck className={cls} aria-hidden="true" />;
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
      <ProductSpriteTile
        cell={null}
        alt={alt}
        className={`w-full ${className}`}
      />
    );
  }

  return (
    <div className={`overflow-hidden bg-sand/40 border-b border-line/80 ${className}`}>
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
 * বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স — লাক্সারি এডিটোরিয়াল হোমপেজ (Phase 03)
 * - অভিন্ন ১৪০০px কন্টেইনার ও রেসপন্সিভ গাটার (নেভবার, হিরো, সব সেকশন ও ফুটারে পিক্সেল-সমতল)
 * - অনুমোদিত 21:9 হিরো ব্যানার ফটোগ্রাফি অক্ষুণ্ণ
 * - গভীর বন-সবুজ, শ্যাম্পেইন গোল্ড, উষ্ণ আইভরি, সফট স্যান্ড ও মিডনাইট ফরেস্ট প্যালেট
 */
export function HomePage() {
  const { navigate, resetDraft, setDraft, site, locale } = useApp();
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

  const atelierPromises = [
    {
      label: t(locale, 'সংরক্ষিত ব্যক্তিগত মাপ', 'Saved Personal Fit'),
      sub: t(locale, 'আলাদা সংস্করণে নিরাপদ রেকর্ড', 'Versioned measurement archive'),
    },
    {
      label: t(locale, 'নিজের কাপড় গ্রহণযোগ্য', 'Own Fabric Welcome'),
      sub: t(locale, 'আলাদা ট্যাগে স্বচ্ছ হিসাব', 'Tagged separately from store stock'),
    },
    {
      label: t(locale, 'স্বচ্ছ মজুরি ও কাপড়ের বিল', 'Itemized Tailoring Quotes'),
      sub: t(locale, 'সেলাই ও কাপড়ের খরচ আলাদা', 'Stitching & fabric billed clearly'),
    },
    {
      label: t(locale, 'আংশিক ডেলিভারি সুবিধা', 'Flexible Partial Delivery'),
      sub: t(locale, 'প্রস্তুত পোশাক ধাপে ধাপে সংগ্রহ', 'Collect finished pieces on time'),
    },
  ];

  return (
    <div className="bg-ivory-surface text-ink overflow-x-clip">
      {/* ০১ • অনুমোদিত একক হিরো ব্যানার (21:9 ডেস্কটপ / 16:9 মোবাইল — ফটোগ্রাফি অক্ষুণ্ণ) */}
      <section aria-label={t(locale, 'প্রধান ব্যানার', 'Main banner')} className="w-full bg-[#e9dcc4] border-b border-gold-border/60 overflow-hidden">
        {/* ডেস্কটপ ও ট্যাবলেট (md+) — ফুল-ব্লিড ব্যাকগ্রাউন্ড, ১৪০০px কন্টেইনারে কনটেন্ট অ্যালাইনমেন্ট */}
        <div className="hidden md:block relative w-full min-h-[420px] lg:min-h-[500px] xl:min-h-[580px] 2xl:min-h-[640px] max-h-[760px] bg-[#e9dcc4] overflow-hidden">
          {heroImgFailed ? (
            <div className="absolute inset-0 bg-[#e9dcc4]" aria-hidden="true" />
          ) : (
            <picture className="contents">
              <source
                media="(min-width: 768px)"
                type="image/webp"
                srcSet={HERO_PRIMARY_BANNER_WEBP_DESKTOP}
              />
              <source
                media="(max-width: 767px)"
                srcSet="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
              />
              <img
                src={HERO_PRIMARY_BANNER_SRC}
                alt={t(
                  locale,
                  'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স — পাঞ্জাবি, জুব্বা, ব্লেজার, কোট ও কোটির সমন্বিত ডিসপ্লে',
                  'Bashundhara Fabrics & Tailors — bespoke panjabi, jubba, blazer, coat, and koti display',
                )}
                width={1440}
                height={617}
                fetchPriority="high"
                decoding="sync"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover object-[86%_14%] lg:object-[78%_14%] xl:object-[72%_16%] select-none"
              />
            </picture>
          )}

          {/* সূক্ষ্ম উষ্ণ স্যান্ড স্ক্রিম — ফটোগ্রাফির স্বাভাবিক আলো বজায় রেখে ≥ ৪.৫:১ কনট্রাস্ট নিশ্চিত করে */}
          <div
            aria-hidden="true"
            className="bt-hero-scrim pointer-events-none absolute inset-0"
          />

          <div className="relative z-10 h-full min-h-[420px] lg:min-h-[500px] xl:min-h-[580px] 2xl:min-h-[640px] max-h-[760px] w-full max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 flex items-center">
            <div className="bt-fade-in max-w-[295px] lg:max-w-[460px] xl:max-w-[520px] py-8 lg:py-12">
              <div className="inline-flex items-center gap-2.5 text-xs lg:text-sm font-semibold text-forest mb-3 lg:mb-4">
                <span aria-hidden="true" className="w-7 h-px bg-gold inline-block shrink-0" />
                <span>{t(locale, BRAND_DIRECTORY.primaryNameBn, 'Bashundhara Fabrics & Tailors')}</span>
              </div>
              <h1 className="bt-hero-title font-display font-bold text-ink mb-3.5 lg:mb-5">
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
              <p className="text-[13.5px] lg:text-[16px] xl:text-[17px] text-[#262421] leading-[1.6] lg:leading-relaxed max-w-[28ch] lg:max-w-[39ch] mb-6 lg:mb-8">
                {t(
                  locale,
                  'পাঞ্জাবি, জুব্বা, পায়জামা, কোট, ব্লেজার, কোটি, ব্লেজার প্যান্ট ও ফরমাল পোশাকের প্রিমিয়াম কাস্টম টেইলারিং।',
                  'Custom tailoring for panjabi, jubba, pajama, coat, blazer, koti, blazer pant, and formal shirts & trousers.',
                )}
              </p>
              <div className="flex flex-wrap gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    resetDraft();
                    navigate('/custom-order');
                  }}
                  className="bt-btn-lift bg-forest hover:bg-forest-hover text-white font-semibold text-[13.5px] lg:text-[15px] px-6 lg:px-7 min-h-[46px] lg:min-h-[52px] rounded-[10px] border border-gold/40 hover:border-gold shadow-[0_10px_24px_-12px_rgba(11,34,26,0.55)] cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>{t(locale, 'নিজের মাপে বানান', 'Order Custom Fit')}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/products')}
                  className="bt-btn-lift border border-forest/75 text-forest bg-ivory-surface/92 hover:bg-forest hover:text-white hover:border-forest font-semibold text-[13.5px] lg:text-[15px] px-6 lg:px-7 min-h-[46px] lg:min-h-[52px] rounded-[10px] shadow-[0_4px_14px_-8px_rgba(23,22,20,0.2)] cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  {t(locale, 'কালেকশন দেখুন', 'Browse Collection')}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* মোবাইল (< md) — অনুমোদিত রেফারেন্স স্ক্রিন ০১ অ্যাপ হিরো */}
        <div className="md:hidden bg-[#f8f5ee]">
          <div className="relative w-full aspect-[4/3] bg-[#e9dcc4] overflow-hidden">
            {heroImgFailed ? (
              <div className="w-full h-full bg-[#e9dcc4]" aria-hidden="true" />
            ) : (
              <picture className="contents">
                <source
                  media="(max-width: 767px)"
                  type="image/webp"
                  srcSet={HERO_PRIMARY_BANNER_WEBP_MOBILE}
                />
                <source
                  media="(min-width: 768px)"
                  srcSet="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
                />
                <img
                  src={HERO_PRIMARY_BANNER_SRC}
                  alt={t(
                    locale,
                    'বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স — পাঞ্জাবি, জুব্বা, ব্লেজার, কোট ও কোটির সমন্বিত ডিসপ্লে',
                    'Bashundhara Fabrics & Tailors — bespoke panjabi, jubba, blazer, coat, and koti display',
                  )}
                  width={768}
                  height={329}
                  fetchPriority="high"
                  decoding="sync"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover object-[68%_18%] select-none"
                />
              </picture>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bt-hero-mobile-scrim"
            />
            <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-4 pt-10 text-ivory">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gold-light mb-1 drop-shadow-sm">
                <span aria-hidden="true" className="w-4 h-px bg-gold inline-block" />
                <span>{t(locale, BRAND_DIRECTORY.primaryNameBn, 'Bashundhara Fabrics & Tailors')}</span>
              </p>
              <p className="font-display text-[26px] font-bold leading-[1.16] text-white [text-wrap:balance] drop-shadow-sm">
                {locale === 'en' ? 'Tailored to You, Styled Your Way' : 'আপনার মাপে, আপনার পছন্দে'}
              </p>
              <div className="mt-2.5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    resetDraft();
                    navigate('/custom-tailoring');
                  }}
                  className="bg-forest hover:bg-forest-hover text-white text-[13px] font-semibold px-4 min-h-[42px] rounded-[10px] border border-gold/70 shadow-md inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.98] transition-transform"
                >
                  <span>{t(locale, 'নিজের মাপে বানান', 'Custom Fit')}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* স্ক্রিন ০১: সরাসরি হিরোর নিচে ২টি প্রধান সার্ভিস কার্ড (রেডিমেড ও পোশাক বানান) */}
          <div className="px-3.5 pt-3.5 pb-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/readymade')}
              className="min-h-[88px] rounded-[12px] bg-[#fffcf7] border border-[#b8924a]/65 px-3 py-3.5 flex flex-col items-center justify-center gap-2 text-center shadow-[0_2px_10px_-6px_rgba(11,34,26,0.16)] active:scale-[0.98] transition-transform cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-[#e6eee9] text-[#103d30] inline-flex items-center justify-center">
                <Shirt className="w-5 h-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <span className="font-serif text-[14.5px] font-semibold text-[#121c17] leading-tight">
                {t(locale, 'রেডিমেড', 'Readymade')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/custom-tailoring')}
              className="min-h-[88px] rounded-[12px] bg-[#fffcf7] border border-[#b8924a]/65 px-3 py-3.5 flex flex-col items-center justify-center gap-2 text-center shadow-[0_2px_10px_-6px_rgba(11,34,26,0.16)] active:scale-[0.98] transition-transform cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-[#e6eee9] text-[#103d30] inline-flex items-center justify-center">
                <Scissors className="w-5 h-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <span className="font-serif text-[14.5px] font-semibold text-[#121c17] leading-tight">
                {t(locale, 'পোশাক বানান', 'Tailoring')}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Dual Shopping Workflows: Desktop & Tablet (mobile already shows Screen 01 2-col cards above) */}
      <section className="hidden md:block bg-ivory-surface border-b border-gold-border/35">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 md:py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <article className="group rounded-[16px] border border-gold-border/60 bg-ivory overflow-hidden shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-elevated)] transition-all grid grid-cols-1 sm:grid-cols-12">
              <div className="sm:col-span-5 md:col-span-4 lg:col-span-5 aspect-[4/3] sm:aspect-auto overflow-hidden bg-forest-soft/30">
                <img
                  src="/assets/tailoring/panjabi-forest-cotton.jpg"
                  alt={t(locale, 'রেডিমেড পোশাক সংগ্রহ', 'Readymade Dress Collection')}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="sm:col-span-7 md:col-span-8 lg:col-span-7 p-5 lg:p-6 flex flex-col justify-between gap-3.5 lg:gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-[0.14em] uppercase text-forest">
                    {t(locale, 'তাৎক্ষণিক ক্রয়', 'READY TO WEAR')}
                  </p>
                  <h2 className="mt-1 font-serif text-xl lg:text-2xl font-semibold text-ink">
                    {t(locale, 'রেডিমেড পোশাক', 'Readymade Dress')}
                  </h2>
                  <p className="mt-2 text-xs sm:text-sm text-ink-muted leading-relaxed">
                    {t(
                      locale,
                      'পাঞ্জাবি, জুব্বা, কোটি, শার্ট, প্যান্ট, স্যুট ও শেরওয়ানি — রঙ ও সাইজ (M–XXXL) বেছে সরাসরি কিনুন।',
                      'Unique designs across Panjabi, Jubba, Koti, Shirt, Pant, Suit & Sherwani with color swatches and M–XXXL sizes.',
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/readymade')}
                  className="self-start inline-flex items-center gap-2 min-h-[44px] px-5 rounded-[10px] bg-forest hover:bg-forest-hover text-ivory text-sm font-semibold cursor-pointer transition-colors"
                >
                  <span>{t(locale, 'সংগ্রহ দেখুন', 'Shop Readymade')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>

            <article className="group rounded-[16px] border border-gold-border/60 bg-midnight text-ivory overflow-hidden shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-elevated)] transition-all grid grid-cols-1 sm:grid-cols-12">
              <div className="sm:col-span-5 md:col-span-4 lg:col-span-5 aspect-[4/3] sm:aspect-auto overflow-hidden bg-forest/40">
                <img
                  src="/assets/tailoring/workshop-cutting-table.jpg"
                  alt={t(locale, 'কাস্টম টেইলারিং', 'Custom Tailoring')}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="sm:col-span-7 md:col-span-8 lg:col-span-7 p-5 lg:p-6 flex flex-col justify-between gap-3.5 lg:gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-[0.14em] uppercase text-gold-light">
                    {t(locale, '৭ ধাপে নিজ মাপে', '7-STEP BESPOKE')}
                  </p>
                  <h2 className="mt-1 font-serif text-xl lg:text-2xl font-semibold text-ivory">
                    {t(locale, 'কাস্টম টেইলারিং', 'Custom Tailoring')}
                  </h2>
                  <p className="mt-2 text-xs sm:text-sm text-ivory/80 leading-relaxed">
                    {t(
                      locale,
                      'কাপড়ের দেশ, বুনন, মানানসই পোশাক, ডিজাইন অপশন ও ব্যক্তিগত মাপ দিয়ে আপনার পোশাক সাজিয়ে নিন।',
                      'Configure fabric origin, cloth weave, compatible garment, design details, and saved measurements step by step.',
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/custom-tailoring')}
                  className="self-start inline-flex items-center gap-2 min-h-[44px] px-5 rounded-[10px] bg-gold hover:bg-gold-light text-midnight text-sm font-semibold cursor-pointer transition-colors"
                >
                  <span>{t(locale, 'শুরু করুন', 'Start Tailoring')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* অ্যাটেলিয়ার আস্থার সংক্ষিপ্ত স্ট্রিপ (হেয়ারলাইন ডিভাইডার, কোনো পিল নয়) */}
      <div className="bg-sand/40 border-b border-line/80">
        <div className="max-w-[var(--container-max-width)] mx-auto px-3.5 sm:px-6 lg:px-10 py-4 md:py-5 grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-0 lg:divide-x lg:divide-gold-border/60">
          {atelierPromises.map((item, idx) => (
            <div key={item.label} className={idx === 0 ? 'lg:pr-6' : idx === 3 ? 'lg:pl-6' : 'lg:px-6'}>
              <p className="font-display text-sm font-semibold text-ink">{item.label}</p>
              <p className="text-xs text-ink-muted mt-0.5">{item.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ০২ • আমাদের ৯টি পোশাকের ক্যাটাগরি */}
      <section className="bg-ivory-surface">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-12 md:py-16 lg:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-4 md:mb-8 gap-3 md:gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-gold-hover tracking-[0.04em]">
                {t(locale, 'কাস্টম টেইলারিং সেবা', 'Bespoke Tailoring')}
              </p>
              <h2 className="bt-section-title font-display font-bold text-ink">
                {t(locale, 'আমাদের ৯টি পোশাকের ক্যাটাগরি', 'Our 9 Garment Categories')}
              </h2>
              <p className="text-sm md:text-base text-ink-muted max-w-[64ch]">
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
              className="bt-nav-link text-sm font-semibold text-forest cursor-pointer whitespace-nowrap min-h-[44px] inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <span>{t(locale, 'সব পোশাক দেখুন', 'View All Garments')}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="bt-mobile-scroll-x md:flex md:flex-wrap gap-2 pb-1 mb-5 md:mb-8">
            {Object.entries(GARMENT_CATEGORY_LABELS).map(([slug, label]) => (
              <button
                key={slug}
                type="button"
                onClick={() => navigate(`/products?category=${slug}`)}
                className="bt-btn-hover shrink-0 border border-gold-border/80 bg-ivory/75 hover:border-forest hover:bg-forest hover:text-white text-ink text-[13px] md:text-sm font-medium px-3.5 md:px-4 min-h-[40px] md:min-h-[44px] rounded-[10px] cursor-pointer whitespace-nowrap transition-colors"
              >
                {t(locale, label.bn, label.en)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {CORE_EIGHT_GARMENTS.map((garment) => (
              <article
                key={garment.id}
                className="group flex flex-col border border-line rounded-[12px] md:rounded-[14px] overflow-hidden bg-ivory-surface bt-card-hover"
              >
                <LocalCardImage
                  src={garment.imageSrc}
                  alt={garment.altBn}
                  className="w-full aspect-[4/3]"
                />
                <div className="p-3 md:p-5 flex flex-col flex-1">
                  <p className="text-[10.5px] md:text-xs font-medium text-gold-hover tracking-wide truncate">{garment.nameEn}</p>
                  <h3 className="font-display font-semibold text-[15px] md:text-xl text-ink mt-0.5 md:mt-1 mb-1 md:mb-2 leading-snug">
                    {garment.nameBn}
                  </h3>
                  <p className="hidden md:block text-sm text-ink-muted leading-relaxed mb-5 flex-1">
                    {garment.descBn}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-3.5 border-t border-line/80 text-sm mt-auto">
                    <button
                      type="button"
                      onClick={() => navigate(garment.href)}
                      className="text-forest font-semibold hover:underline cursor-pointer min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>{t(locale, 'ডিজাইন', 'Designs')}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(garment.orderHref)}
                      className="text-ink-muted hover:text-ink hover:underline cursor-pointer min-h-[44px] sm:min-h-[36px] inline-flex items-center whitespace-nowrap"
                    >
                      {t(locale, 'অর্ডার', 'Order')}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(garment.measureHref)}
                      className="text-ink-muted hover:text-ink hover:underline cursor-pointer min-h-[44px] sm:min-h-[36px] inline-flex items-center whitespace-nowrap"
                    >
                      {t(locale, 'মাপ দিন', 'Measure')}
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
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-12 md:py-16 lg:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-4 md:mb-8 gap-3 md:gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-gold-hover tracking-[0.04em]">
                {t(locale, 'বাছাইকৃত সংগ্রহ', 'Signature Selection')}
              </p>
              <h2 className="bt-section-title font-display font-bold text-ink">
                {t(locale, 'নির্বাচিত নকশা', 'Selected Designs')}
              </h2>
              <p className="text-sm md:text-base text-ink-muted">
                {t(
                  locale,
                  'নমুনা সেলাই মজুরি ও কাপড়ের হিসাব আলাদাভাবে দেখানো হয়েছে।',
                  'Sample stitching wages and fabric costs are itemized separately.',
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="bt-nav-link text-sm font-semibold text-forest cursor-pointer whitespace-nowrap min-h-[44px] inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <span>{t(locale, 'সব নকশা দেখুন', 'View All Designs')}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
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
                className="bt-btn-lift bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
              >
                {t(locale, 'আবার চেষ্টা করুন', 'Try Again')}
              </button>
            </div>
          ) : loading ? (
            <div className="border border-line rounded-[14px] bg-ivory-surface/70 py-12">
              <LuxuryLogoLoader
                compact
                labelBn="নির্বাচিত নকশা লোড হচ্ছে…"
                labelEn="Loading Featured Designs…"
              />
            </div>
          ) : products.length === 0 ? (
            <p className="text-ink-muted py-10 border border-line rounded-[14px] bg-ivory-surface text-center text-sm">
              {t(locale, 'বর্তমানে কোনো প্রকাশিত পোশাক নেই।', 'No published garments available yet.')}
            </p>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="group flex flex-col border border-line rounded-[12px] md:rounded-[14px] overflow-hidden bg-ivory-surface bt-card-hover"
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
                  <div className="p-3 md:p-5 flex flex-col flex-1">
                    <div className="text-[11px] md:text-xs text-ink-muted mb-1 truncate">
                      {product.categoryLabelBn} · {product.colorBn}
                    </div>
                    <h3 className="font-display font-semibold text-[14px] md:text-lg text-ink mb-1.5 md:mb-2 line-clamp-2 leading-snug">
                      {product.nameBn}
                    </h3>
                    <div className="text-[12.5px] md:text-sm font-semibold md:font-medium text-forest md:text-ink tabular-nums mb-3 md:mb-5 mt-auto">
                      {t(locale, 'মজুরি', 'From')} {formatBdtFromMinor(product.stitchingMinor)}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/products/${product.slug}`)}
                      className="bt-btn-lift w-full border border-forest text-forest hover:bg-forest hover:text-white min-h-[40px] md:min-h-[44px] rounded-[10px] text-[12.5px] md:text-sm font-medium transition-colors cursor-pointer"
                    >
                      {t(locale, 'বিস্তারিত', 'Details')}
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
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-12 md:py-16 lg:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-4 md:mb-8 gap-3 md:gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-gold-hover tracking-[0.04em]">
                {t(locale, 'বুনন ও টেক্সটাইল', 'Fine Textiles')}
              </p>
              <h2 className="bt-section-title font-display font-bold text-ink">
                {t(locale, 'ফেব্রিক্স ও কাপড়ের সংগ্রহ', 'Fabric Collection')}
              </h2>
              <p className="text-sm md:text-base text-ink-muted">
                {t(
                  locale,
                  'দোকানের কাপড় বাছুন অথবা নিজের কাপড় নিয়ে এসে সেলাই করান।',
                  'Select from our curated fabrics or bring your own cloth for custom tailoring.',
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/fabrics')}
              className="bt-nav-link text-sm font-semibold text-forest cursor-pointer whitespace-nowrap min-h-[44px] inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <span>{t(locale, 'সব কাপড় দেখুন', 'Explore All Fabrics')}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          {loading ? (
            <div className="border border-line rounded-[14px] bg-ivory/40 py-12">
              <LuxuryLogoLoader
                compact
                labelBn="কাপড়ের সংগ্রহ লোড হচ্ছে…"
                labelEn="Loading Fabrics…"
              />
            </div>
          ) : fabrics.length === 0 ? (
            <p className="text-ink-muted py-8 border border-line rounded-[14px] bg-ivory-surface text-center text-sm">
              {t(locale, 'বর্তমানে কোনো প্রকাশিত কাপড় নেই।', 'No published fabrics available yet.')}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {fabrics.map((fab) => (
                <article
                  key={fab.id}
                  className="group border border-line rounded-[14px] overflow-hidden bg-ivory-surface flex flex-col bt-card-hover"
                >
                  {fab.imageSrc ? (
                    <LocalCardImage
                      src={fab.imageSrc}
                      alt={fab.nameBn}
                      className="w-full aspect-[4/3]"
                    />
                  ) : (
                    <ProductSpriteTile
                      cell={getFabricSpriteCell(fab)}
                      alt={fab.nameBn}
                      swatchHex={fab.swatchHex}
                      className="w-full aspect-[4/3]"
                    />
                  )}
                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-ink-muted mb-2">
                      <span className="inline-flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="w-3.5 h-3.5 rounded-full border border-gold-border ring-1 ring-ivory-surface shadow-inner inline-block shrink-0"
                          style={{ backgroundColor: fab.swatchHex }}
                        />
                        <span>{fab.colorBn}</span>
                      </span>
                      <span className="tabular-nums">
                        {t(locale, `প্রস্থ ${toBnDigits(fab.widthIn)} ইঞ্চি`, `Width ${fab.widthIn}"`)}
                      </span>
                    </div>
                    <h3 className="font-display font-semibold text-xl text-ink mb-3">
                      {fab.nameBn}
                    </h3>
                    <div className="flex items-baseline justify-between text-sm tabular-nums pt-3 border-t border-line/80 mt-auto mb-4">
                      <span className="font-semibold text-base text-ink">
                        {formatBdtFromMinor(fab.pricePerYardMinor)}{' '}
                        <span className="text-xs font-normal text-ink-muted">
                          {t(locale, '/ গজ', '/ yd')}
                        </span>
                      </span>
                      <span className="text-xs text-ink-muted">
                        {t(locale, `প্রাপ্য ${toBnDigits(fab.availableYards)} গজ`, `${fab.availableYards} yds available`)}
                      </span>
                    </div>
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
                      className="bt-btn-lift w-full border border-gold-border hover:border-forest text-ink hover:bg-forest hover:text-white min-h-[44px] rounded-[10px] text-sm font-medium transition-colors cursor-pointer"
                    >
                      {t(locale, 'এই কাপড়ে অর্ডার করুন', 'Tailor With This Fabric')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ০৫ • কীভাবে অর্ডার করবেন (৪ ধাপের ভিজ্যুয়াল প্রসেস ও কানেক্টর) */}
      <section className="bt-editorial-wash border-t border-line/70">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-12 md:py-16 lg:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 md:gap-4 mb-5 md:mb-10">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-gold-hover tracking-[0.04em]">
                {t(locale, 'সহজ ৪ ধাপ', 'The Atelier Process')}
              </p>
              <h2 className="bt-section-title font-display font-bold text-ink">
                {t(locale, 'কীভাবে অর্ডার করবেন', 'How to Order')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/measurement-guide')}
              className="bt-nav-link text-sm font-semibold text-forest cursor-pointer self-start sm:self-auto min-h-[44px] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>{t(locale, 'মাপের নিয়ম দেখুন', 'Measurement Guide')}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="relative">
            {/* ডেস্কটপ শ্যাম্পেইন-গোল্ড কানেক্টর লাইন */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-11 left-[12.5%] right-[12.5%] h-px bg-gradient-to-r from-gold-border via-gold to-gold-border pointer-events-none"
            />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
              {ORDER_STEPS_FOUR.map((step) => (
                <div
                  key={step.noBn}
                  className="relative bg-ivory-surface border border-line rounded-[12px] md:rounded-[14px] p-3.5 md:p-6 flex flex-col bt-card-hover"
                >
                  <div className="flex items-center justify-between gap-2 md:gap-3 mb-2.5 md:mb-5">
                    <span className="relative z-10 inline-flex items-center justify-center w-9 h-9 md:w-11 md:h-11 rounded-full bg-ivory border border-gold-border text-forest shadow-sm">
                      <StepIcon icon={step.icon} />
                    </span>
                    <span className="font-display text-base md:text-xl font-semibold text-gold-hover tabular-nums">
                      {step.noBn}
                    </span>
                  </div>
                  <h3 className="font-display font-semibold text-[15px] md:text-xl text-ink mb-1 md:mb-2 leading-snug">
                    {t(locale, step.titleBn, step.titleEn)}
                  </h3>
                  <p className="text-[12px] md:text-sm text-ink-muted leading-snug md:leading-relaxed">
                    {t(locale, step.descBn, step.descEn)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ০৬ • কেন বসুন্ধরা ফেব্রিক্স এন্ড টেইলার্স? */}
      <section className="bg-ivory-surface border-t border-line/70">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-12 md:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-4 space-y-2.5 md:space-y-4">
              <p className="text-xs font-semibold text-gold-hover tracking-[0.04em]">
                {t(locale, 'আমাদের কারুকাজ', 'Craftsmanship & Care')}
              </p>
              <h2 className="bt-section-title font-display font-bold text-ink leading-tight">
                {t(locale, `কেন ${BRAND_DIRECTORY.primaryNameBn}?`, 'Why Bashundhara Fabrics & Tailors?')}
              </h2>
              <div className="w-12 h-px bg-gold" aria-hidden="true" />
              <p className="text-sm md:text-base text-ink-muted leading-relaxed">
                {t(
                  locale,
                  'এক জায়গায় মাপ, অর্ডার, কাপড়ের হিসাব ও ডেলিভারি সমন্বয় — প্রতিটি পোশাক যত্নসহকারে তৈরি ও যাচাই করা হয়।',
                  'Measurements, fabric accounting, tailoring production, and scheduled delivery coordinated in one calm workflow.',
                )}
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-2 gap-3 sm:gap-5 lg:gap-6">
              {WHY_CHOOSE_FEATURES.map((feature) => (
                <div
                  key={feature.id}
                  className="border border-line rounded-[12px] md:rounded-[14px] bg-ivory/45 p-3.5 md:p-6 space-y-2 md:space-y-3 bt-card-hover"
                >
                  <span className="inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 rounded-[10px] bg-ivory-surface border border-gold-border/80">
                    <FeatureIcon icon={feature.icon} />
                  </span>
                  <h3 className="font-display font-semibold text-[15px] md:text-lg text-ink leading-snug">{feature.titleBn}</h3>
                  <p className="text-[12px] md:text-sm text-ink-muted leading-snug md:leading-relaxed">{feature.descBn}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ০৭ • প্রতিষ্ঠান পরিচিতি ও এলাকা (এডিটোরিয়াল দুই-কলাম লেআউট) */}
      <section className="bt-editorial-wash border-t border-line/70" aria-label={t(locale, 'প্রতিষ্ঠান পরিচিতি ও এলাকা', 'Brand Profile & Area')}>
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-12 md:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-8 lg:gap-12 items-start">
            {/* বাম কলাম: ব্র্যান্ড পরিচিতি ও যাচাই নোট */}
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gold-hover tracking-[0.04em]">
                  {t(locale, 'প্রতিষ্ঠান পরিচিতি', 'Atelier Profile')}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                  {BRAND_DIRECTORY.primaryNameBn}
                </h2>
                <p className="text-sm font-medium text-ink-muted">
                  {BRAND_DIRECTORY.englishName}
                </p>
              </div>

              <p className="text-sm text-ink flex items-start gap-2.5 leading-relaxed">
                <MapPin className="w-4 h-4 text-forest mt-1 shrink-0" aria-hidden="true" />
                <span>
                  {BRAND_DIRECTORY.verifiedAreaBn}
                  {shopVerified && site?.address ? ` · ${site.address}` : ''}
                </span>
              </p>

              <p className="text-sm text-ink-muted leading-relaxed">
                {BRAND_DIRECTORY.tailoringScopeBn}। {BRAND_DIRECTORY.formerOwnerNoteBn}।
              </p>

              <div className="pt-3 border-t border-line space-y-2 text-xs text-ink-muted leading-relaxed">
                <p>{BRAND_DIRECTORY.verificationWarningBn}</p>
                <p>
                  {BRAND_DIRECTORY.facebookPageNoteBn}:{' '}
                  <a
                    href={BRAND_DIRECTORY.facebookPageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 min-h-[28px] text-forest hover:underline font-medium tabular-nums break-all"
                  >
                    <span>facebook.com/profile.php?id={BRAND_DIRECTORY.facebookPageId}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                </p>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="bt-btn-lift border border-gold-border text-ink bg-ivory-surface hover:bg-forest-soft/50 hover:border-forest px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer whitespace-nowrap transition-colors"
                >
                  {t(locale, 'বিস্তারিত পরিচিতি', 'About Us')}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="bt-btn-lift border border-forest text-forest bg-transparent hover:bg-forest hover:text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer whitespace-nowrap transition-colors"
                >
                  {t(locale, 'যোগাযোগ করুন', 'Contact Us')}
                </button>
              </div>
            </div>

            {/* ডান কলাম: তালিকাভুক্ত শাখা পরিচিতি */}
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-medium text-ink-muted">
                {t(
                  locale,
                  'তালিকাভুক্ত শাখা পরিচিতি (পূর্ণ দোকান নম্বর ও শাখার সংখ্যা যাচাইসাপেক্ষ):',
                  'Listed branch references (exact shop numbers and branch count pending verification):',
                )}
              </p>
              <div className="grid grid-cols-1 gap-2.5 md:gap-4">
                {BRAND_DIRECTORY.branches.map((branch) => (
                  <article
                    key={branch.id}
                    className="border border-line rounded-[12px] md:rounded-[14px] bg-ivory-surface p-3.5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 bt-card-hover"
                  >
                    <div className="space-y-1">
                      <h3 className="font-display text-base font-semibold text-ink">
                        {branch.labelBn}
                      </h3>
                      <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                        {branch.addressBn}
                      </p>
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-ink tabular-nums sm:text-right shrink-0">
                      <p className="text-xs text-ink-muted mb-0.5">
                        {t(locale, 'হটলাইন', 'Hotline')}
                      </p>
                      <div className="flex flex-wrap sm:justify-end gap-x-2">
                        {branch.hotlinesBn.map((phone, idx) => (
                          <span key={phone}>
                            {idx > 0 ? '/ ' : ''}
                            <a
                              href={toTelHref(phone)}
                              className="inline-flex items-center min-h-[28px] text-forest font-semibold hover:underline whitespace-nowrap"
                            >
                              {phone}
                            </a>
                          </span>
                        ))}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ০৮ • মিডনাইট ফরেস্ট লাক্সারি CTA ব্যান্ড */}
      <section className="bt-forest-editorial bg-midnight-forest border-y border-gold/40 text-ivory">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-7 sm:py-16 md:py-20 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 lg:gap-8">
          <div className="space-y-3 max-w-[60ch]">
            <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-gold-light tracking-[0.05em]">
              <span aria-hidden="true" className="w-6 h-px bg-gold inline-block shrink-0" />
              <span>{t(locale, 'কাস্টম অর্ডার সেবা', 'Bespoke Commission')}</span>
            </div>
            <h2 className="bt-section-title font-display font-bold text-ivory leading-tight">
              {t(
                locale,
                'কাপড় আপনার হোক বা আমাদের—মাপমতো তৈরি করুন আজই',
                'Your Fabric or Ours — Tailored Precisely to You',
              )}
            </h2>
            <p className="text-sm md:text-base text-ivory/85 leading-relaxed">
              {t(
                locale,
                'নিজের কাপড় নিয়ে এলে আলাদা ট্যাগে হিসাব রাখা হয় এবং কেবল সেলাই মজুরি যোগ হয়। অনলাইনে নিজে মাপ দিন অথবা দোকানে এসে মাপ দিন।',
                'Bring your own cloth and we tag it separately, billing only stitching labor. Submit measurements online or visit us in person.',
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-3.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                resetDraft();
                navigate('/custom-order');
              }}
              className="bt-btn-lift bg-gold hover:bg-gold-light text-midnight-forest font-semibold px-7 min-h-[50px] rounded-[10px] cursor-pointer inline-flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <span>{t(locale, 'কাস্টম অর্ডার করুন', 'Start Custom Order')}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/measure')}
              className="bt-btn-lift border border-ivory/45 text-ivory bg-transparent hover:border-gold-light hover:text-gold-light font-medium px-7 min-h-[50px] rounded-[10px] cursor-pointer whitespace-nowrap transition-colors"
            >
              {t(locale, 'মাপ প্রদান করুন', 'Submit Measurements')}
            </button>
          </div>
        </div>
      </section>

      {/* ০৯ • বিস্তারিত FAQ (মসৃণ CSS গ্রিড অ্যাকর্ডিয়ন) */}
      <section className="bg-ivory-surface">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-12 md:py-16 lg:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-4 md:mb-8 gap-3 md:gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-gold-hover tracking-[0.04em]">
                {t(locale, 'সাধারণ জিজ্ঞাসা', 'Client Care')}
              </p>
              <h2 className="bt-section-title font-display font-bold text-ink">
                {t(locale, 'সচরাচর জিজ্ঞাসা (FAQ)', 'Frequently Asked Questions')}
              </h2>
              <p className="text-sm text-ink-muted">
                {t(
                  locale,
                  'পোশাক, নিজের কাপড়, মাপ, ডেলিভারি সময়, অবস্থান ও Facebook পেজ সম্পর্কিত সাধারণ প্রশ্ন।',
                  'Answers on garments, own fabric, measurements, delivery windows, location, and our Facebook page.',
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/faq')}
              className="bt-nav-link text-sm font-semibold text-forest cursor-pointer min-h-[44px] inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
            >
              <span>{t(locale, 'আরও প্রশ্ন', 'All FAQs')}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-line border border-line rounded-[14px] bg-ivory/40 shadow-[var(--shadow-card)] overflow-hidden">
            {faqs.map((item) => {
              const expanded = openFaq === item.id;
              const panelId = `faq-panel-${item.id}`;
              return (
                <div
                  key={item.id}
                  className={expanded ? 'bg-ivory-surface transition-colors' : 'transition-colors'}
                >
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpenFaq(expanded ? null : item.id)}
                    className="w-full px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3 sm:gap-4 text-left min-h-[48px] sm:min-h-[58px] cursor-pointer hover:bg-ivory-surface transition-colors"
                  >
                    <span className="font-display font-semibold text-[15px] sm:text-lg text-ink leading-snug">
                      {item.questionBn}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`w-5 h-5 text-gold-hover transition-transform duration-200 motion-reduce:transition-none shrink-0 ${
                        expanded ? 'rotate-180 text-forest' : ''
                      }`}
                    />
                  </button>
                  <div
                    id={panelId}
                    role="region"
                    aria-hidden={!expanded}
                    data-open={expanded}
                    className="bt-accordion-grid"
                  >
                    <div className="bt-accordion-inner">
                      <div className="px-5 sm:px-6 pb-5 text-sm text-ink-muted leading-relaxed max-w-[78ch]">
                        {item.answerBn}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
