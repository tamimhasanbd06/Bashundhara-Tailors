import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, ChevronDown, FileText, MapPin, Ruler, Scissors } from 'lucide-react';
import { BRAND_DIRECTORY, toTelHref } from '../data/brandDirectory';
import { formatBdtFromMinor, toBnDigits } from '../domain/format';
import { Fabric, Product } from '../domain/types';
import { tailorService } from '../services';
import { useApp } from '../state/AppContext';
import { HeroBannerImage, ProductSpriteTile } from '../components/home/HomeAssets';
import {
  ApprovedReview,
  buildHomeFaqs,
  getApprovedReviews,
  getFabricSpriteCell,
  getProductSpriteCell,
  hasVerifiedShopLocation,
  HOME_CATEGORY_CARDS,
  HOME_ORDER_STEPS,
  HomeFaqEntry,
  selectFeaturedProducts,
} from '../components/home/homeHelpers';

/**
 * বসুন্ধরা টেইলার্স — ০২-প্রথম-পাতা / ০১-হোমপেজ
 * ক্রম: ০১ ব্যানার → ০২ পোশাকের-ধরন → ০৩ নির্বাচিত-ডিজাইন → ০৪ কাস্টম-সেলাই
 *      → ০৫ কাপড়ের-সংগ্রহ → ০৬ অর্ডারের-ধাপ → ০৭ গ্যালারি → ০৮ সুবিধা
 *      → ০৯ মতামত (যাচাইকৃত না থাকলে সম্পূর্ণ বাদ) → ১০ দোকানের-ঠিকানা → ১১ সাধারণ-প্রশ্ন
 */
export function HomePage() {
  const { navigate, resetDraft, site } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [faqs, setFaqs] = useState<HomeFaqEntry[]>(() => buildHomeFaqs([]));
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ০৯-মতামত: যাচাইকৃত ও সম্মতিসহ মতামত না থাকায় তালিকা খালি (কোনো নকল তারকা বা মন্তব্য নেই)
  const approvedReviews: ApprovedReview[] = getApprovedReviews([]);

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
      setFaqs(buildHomeFaqs(q));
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
    <div>
      {/* ০১ • ব্যানার — প্রচ্ছদ.png (ডানে মডেল, বাঁয়ে খালি অংশ; ফোনে ছবির নিচে লেখা) */}
      <section className="bg-[#ece1cb] border-b border-line overflow-hidden">
        {/* ডেস্কটপ ও ট্যাবলেট (md+): প্রচ্ছদ.png পূর্ণ পটভূমিতে, বাঁয়ের খালি অংশে লেখা */}
        <div className="hidden md:block relative max-w-[1200px] mx-auto aspect-[16/7.6] min-h-[380px] max-h-[540px]">
          <HeroBannerImage
            alt="গাঢ় সবুজ পাঞ্জাবির নকশা"
            className="absolute inset-0 w-full h-full object-cover object-right"
          />
          <div className="relative z-10 h-full flex flex-col justify-center px-6 lg:px-10 max-w-[540px]">
            <p className="text-sm font-medium text-forest mb-3">বসুন্ধরা টেইলার্স</p>
            <h1 className="font-display text-[38px] lg:text-[48px] font-bold leading-[1.2] text-ink mb-4">
              আপনার মাপে, আপনার পছন্দে
            </h1>
            <p className="text-base lg:text-lg text-[#292929] max-w-[38ch] mb-8">
              কাপড় আর নকশা বেছে নিজের মাপে পোশাক তৈরি করুন।
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  resetDraft();
                  navigate('/custom-order');
                }}
                className="bg-forest hover:bg-forest-hover text-white font-medium px-6 min-h-[48px] rounded-[10px] cursor-pointer inline-flex items-center gap-2 whitespace-nowrap transition-colors"
              >
                <span>নিজের মাপে বানান</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="border border-forest bg-ivory-surface/85 hover:bg-ivory-surface text-ink font-medium px-6 min-h-[48px] rounded-[10px] cursor-pointer whitespace-nowrap transition-colors"
              >
                কালেকশন দেখুন
              </button>
            </div>
          </div>
        </div>

        {/* মোবাইল (< md): প্রথমে ছবি, তার নিচে লেখা */}
        <div className="md:hidden">
          <div className="w-full aspect-[16/10] overflow-hidden">
            <HeroBannerImage
              alt="গাঢ় সবুজ পাঞ্জাবির নকশা"
              className="w-full h-full object-cover object-[80%_20%]"
            />
          </div>
          <div className="px-4 py-7 bg-ivory-surface">
            <p className="text-sm font-medium text-forest mb-2">বসুন্ধরা টেইলার্স</p>
            <h1 className="font-display text-[30px] font-bold leading-[1.25] text-ink mb-3">
              আপনার মাপে, আপনার পছন্দে
            </h1>
            <p className="text-base text-ink-muted mb-6">
              কাপড় আর নকশা বেছে নিজের মাপে পোশাক তৈরি করুন।
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => {
                  resetDraft();
                  navigate('/custom-order');
                }}
                className="bg-forest hover:bg-forest-hover text-white font-medium px-6 min-h-[48px] rounded-[10px] cursor-pointer inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>নিজের মাপে বানান</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="border border-line-strong bg-ivory-surface text-ink font-medium px-6 min-h-[48px] rounded-[10px] cursor-pointer transition-colors"
              >
                কালেকশন দেখুন
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ০২ • পোশাকের ধরন — পণ্যের-ছবি.png এর প্রথম তিন ঘর */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 py-14">
        <div className="flex items-end justify-between mb-6 gap-4">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">কী বানাতে চান?</h2>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-sm font-medium text-forest hover:underline cursor-pointer whitespace-nowrap min-h-[44px] inline-flex items-center"
          >
            সব পোশাক দেখুন
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {HOME_CATEGORY_CARDS.map((item) => (
            <button
              key={item.category}
              type="button"
              onClick={() => navigate(`/products?category=${item.category}`)}
              className="text-left group border border-line rounded-[14px] overflow-hidden bg-ivory-surface hover:border-forest transition-colors cursor-pointer"
            >
              <ProductSpriteTile
                cell={item.sprite}
                alt={`${item.titleBn} নকশা`}
                className="w-full aspect-square"
              />
              <div className="p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-lg text-ink group-hover:text-forest transition-colors">
                    {item.titleBn}
                  </div>
                  <div className="text-sm text-ink-muted">{item.subBn}</div>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-ink-muted group-hover:text-forest shrink-0 transition-colors"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ০৩ • নির্বাচিত ডিজাইন — সর্বোচ্চ ৪টি প্রকাশিত পণ্য */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 pb-14">
        <div className="flex items-end justify-between mb-6 gap-4">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">নির্বাচিত নকশা</h2>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-sm font-medium text-forest hover:underline cursor-pointer whitespace-nowrap min-h-[44px] inline-flex items-center"
          >
            সব পোশাক দেখুন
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" aria-busy="true">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-80 bg-forest-soft/50 rounded-[14px] border border-line animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="text-ink-muted py-10 border border-line rounded-[14px] bg-ivory-surface text-center text-sm">
            বর্তমানে কোনো প্রকাশিত পোশাক নেই।
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <article
                key={product.id}
                className="flex flex-col border border-line rounded-[14px] overflow-hidden bg-ivory-surface"
              >
                <ProductSpriteTile
                  cell={getProductSpriteCell(product)}
                  alt={product.nameBn}
                  swatchHex={product.visualTone}
                  className="w-full aspect-square"
                />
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
      </section>

      {/* ০৪ • কাস্টম সেলাই (নিজের কাপড়) */}
      <section className="bg-obsidian text-ivory border-y-2 border-gold/60">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-gold-light mb-2">
              কাপড় আপনার, সেলাই আমাদের
            </h2>
            <p className="text-ivory/85 max-w-[54ch]">
              নিজের কাপড় নিয়েও অর্ডার করতে পারেন। কাপড়ের দাম শূন্য রেখে আলাদা ট্যাগ নম্বরে হিসাব রাখা হবে।
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              resetDraft({ fabricSource: 'customer', fabricId: undefined });
              navigate('/custom-order?source=customer');
            }}
            className="bg-ivory text-obsidian hover:bg-gold-light font-semibold px-6 min-h-[48px] rounded-[10px] cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            নিজের কাপড় দেব
          </button>
        </div>
      </section>

      {/* ০৫ • কাপড়ের সংগ্রহ — চতুর্থ ঘরের সবুজ বুনন */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 py-14">
        <div className="flex items-end justify-between mb-6 gap-4">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">সুতি কাপড়ের সংগ্রহ</h2>
          <button
            type="button"
            onClick={() => navigate('/fabrics')}
            className="text-sm font-medium text-forest hover:underline cursor-pointer whitespace-nowrap min-h-[44px] inline-flex items-center"
          >
            কাপড় দেখুন
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6" aria-busy="true">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-56 bg-forest-soft/50 rounded-[14px] border border-line animate-pulse" />
            ))}
          </div>
        ) : fabrics.length === 0 ? (
          <p className="text-ink-muted py-8 border border-line rounded-[14px] bg-ivory-surface text-center text-sm">
            বর্তমানে কোনো প্রকাশিত কাপড় নেই।
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {fabrics.map((fab) => (
              <article key={fab.id} className="border border-line rounded-[14px] overflow-hidden bg-ivory-surface">
                <ProductSpriteTile
                  cell={getFabricSpriteCell(fab)}
                  alt={fab.nameBn}
                  swatchHex={fab.swatchHex}
                  className="w-full h-44"
                />
                <div className="p-4">
                  <div className="text-xs text-ink-muted mb-1">
                    {fab.colorBn} · প্রস্থ {toBnDigits(fab.widthIn)} ইঞ্চি
                  </div>
                  <div className="font-semibold text-base text-ink mb-2">{fab.nameBn}</div>
                  <div className="flex items-center justify-between text-sm tabular-nums">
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
      </section>

      {/* ০৬ • অর্ডারের ধাপ — ফোনে উল্লম্ব, L05 বাদ */}
      <section className="bg-forest-soft border-y border-line">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">কীভাবে অর্ডার করবেন</h2>
            <button
              type="button"
              onClick={() => navigate('/measurement-guide')}
              className="text-sm font-medium text-forest hover:underline cursor-pointer self-start sm:self-auto min-h-[44px] inline-flex items-center"
            >
              মাপের নিয়ম
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {HOME_ORDER_STEPS.map((step) => (
              <div key={step.noBn} className="bg-ivory-surface border border-line rounded-[14px] p-5">
                <div className="text-sm font-bold text-forest tabular-nums mb-2">{step.noBn}</div>
                <h3 className="font-semibold text-lg text-ink mb-1">{step.titleBn}</h3>
                <p className="text-sm text-ink-muted">{step.descBn}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ০৭ • গ্যালারি — ৩টি অনুমোদিত ডেমো নমুনা */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 pt-14">
        <div className="flex items-end justify-between mb-6 gap-4">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">নকশা দেখুন</h2>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-sm font-medium text-forest hover:underline cursor-pointer whitespace-nowrap min-h-[44px] inline-flex items-center"
          >
            সব নকশা দেখুন
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {HOME_CATEGORY_CARDS.map((item) => (
            <button
              key={`gallery-${item.category}`}
              type="button"
              onClick={() => navigate(`/products?category=${item.category}`)}
              className="border border-line rounded-[14px] overflow-hidden bg-ivory-surface hover:border-forest transition-colors cursor-pointer text-left"
            >
              <ProductSpriteTile
                cell={item.sprite}
                alt={`${item.titleBn} — নমুনা`}
                showSampleTag
                className="w-full aspect-square"
              />
            </button>
          ))}
        </div>
      </section>

      {/* ০৮ • সুবিধা */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 py-14">
        <h2 className="font-display text-2xl md:text-3xl font-bold text-ink mb-6">
          এক জায়গায় মাপ, অর্ডার ও বাকি টাকার হিসাব
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <button
            type="button"
            onClick={() => navigate('/login?next=/account')}
            className="text-left border border-line bg-ivory-surface rounded-[14px] p-6 hover:border-forest transition-colors cursor-pointer"
          >
            <Ruler className="w-6 h-6 text-forest mb-3" aria-hidden="true" />
            <div className="font-semibold text-lg text-ink mb-1">মাপের ইতিহাস</div>
            <p className="text-sm text-ink-muted">নিজের ও পরিবারের সদস্যদের মাপ আলাদা সংস্করণে সংরক্ষিত থাকে।</p>
          </button>
          <button
            type="button"
            onClick={() => navigate('/track-order')}
            className="text-left border border-line bg-ivory-surface rounded-[14px] p-6 hover:border-forest transition-colors cursor-pointer"
          >
            <Scissors className="w-6 h-6 text-forest mb-3" aria-hidden="true" />
            <div className="font-semibold text-lg text-ink mb-1">কাজের অবস্থা</div>
            <p className="text-sm text-ink-muted">মাপ যাচাই থেকে কাটিং, সেলাই, ট্রায়াল ও প্রস্তুতি পর্যন্ত অনুসরণ করুন।</p>
          </button>
          <button
            type="button"
            onClick={() => navigate('/login?next=/account')}
            className="text-left border border-line bg-ivory-surface rounded-[14px] p-6 hover:border-forest transition-colors cursor-pointer"
          >
            <FileText className="w-6 h-6 text-forest mb-3" aria-hidden="true" />
            <div className="font-semibold text-lg text-ink mb-1">রসিদ ও বিল</div>
            <p className="text-sm text-ink-muted">প্রতিটি অগ্রিম ও আংশিক জমার আলাদা রসিদ এবং বাকি টাকার হিসাব।</p>
          </button>
        </div>
      </section>

      {/* ০৯ • মতামত — যাচাইকৃত ও সম্মতিসহ মতামত না থাকলে সম্পূর্ণ সরানো */}
      {approvedReviews.length > 0 && (
        <section className="max-w-[1200px] mx-auto px-4 md:px-6 pb-14">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-ink mb-6">গ্রাহকের অভিজ্ঞতা</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {approvedReviews.map((review) => (
              <blockquote
                key={review.id}
                className="border border-line bg-ivory-surface rounded-[14px] p-5 space-y-3"
              >
                <p className="text-sm text-ink">{review.textBn}</p>
                <footer className="text-xs text-ink-muted">— {review.authorBn}</footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}

      {/* ১০ • দোকানের ঠিকানা — অনুমোদিত শাখা ও হটলাইন তালিকা (J06 চালু নয়) */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 pb-14" aria-label="শাখা ও যোগাযোগ">
        <div className="border border-line rounded-[14px] bg-ivory-surface p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-line pb-5">
            <div className="flex items-start gap-3">
              <MapPin className="w-6 h-6 text-forest mt-1 shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="font-display text-2xl font-bold text-ink">দোকানে আসুন</h2>
                <p className="text-sm font-medium text-ink">
                  {BRAND_DIRECTORY.primaryNameBn} / {BRAND_DIRECTORY.alternateNameBn} ({BRAND_DIRECTORY.englishName})
                </p>
                <p className="text-xs text-ink-muted">
                  {shopVerified && site?.address ? `${site.address} · ` : ''}
                  {BRAND_DIRECTORY.tailoringScopeBn}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="border border-forest text-forest hover:bg-forest hover:text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              যোগাযোগ করুন
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {BRAND_DIRECTORY.branches.map((branch) => (
              <article
                key={branch.id}
                className="border border-line rounded-[10px] bg-white p-4 space-y-1.5"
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

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-ink-muted pt-1">
            <span>{BRAND_DIRECTORY.facebookPageNoteBn}</span>
            <span>{BRAND_DIRECTORY.alterationPolicyNoteBn}</span>
          </div>
        </div>
      </section>

      {/* ১১ • সাধারণ প্রশ্ন — একটি করে খোলা যাবে */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 pb-6">
        <div className="flex items-end justify-between mb-6 gap-4">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">সাধারণ প্রশ্ন</h2>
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
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left min-h-[52px] cursor-pointer"
                >
                  <span className="font-semibold text-base text-ink">{item.questionBn}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`w-5 h-5 text-ink-muted transition-transform shrink-0 ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expanded && <div className="px-5 pb-4 text-sm text-ink-muted">{item.answerBn}</div>}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
