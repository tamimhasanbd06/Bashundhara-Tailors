import { useEffect, useState } from 'react';
import { ArrowRight, ChevronDown, Scissors, Ruler, FileText, MapPin } from 'lucide-react';
import { GarmentArt } from '../components/GarmentArt';
import { formatBdtFromMinor, toBnDigits } from '../domain/format';
import { Fabric, FaqItem, Product } from '../domain/types';
import { tailorService } from '../services';
import { useApp } from '../state/AppContext';

export function HomePage() {
  const { navigate, resetDraft } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [p, f, q] = await Promise.all([
          tailorService.listProducts(),
          tailorService.listFabrics(),
          tailorService.listFaqs(),
        ]);
        if (!active) return;
        setProducts(p.slice(0, 4));
        setFabrics(f.slice(0, 3));
        setFaqs(q.slice(0, 2));
      } catch {
        if (!active) return;
        setError('তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-16 text-center">
        <p className="text-danger mb-4">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="bg-forest text-white px-5 min-h-[44px] rounded-md cursor-pointer"
        >
          আবার চেষ্টা করুন
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* ০১ • ব্যানার */}
      <section className="bg-ivory-surface border-b border-line">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-12 md:py-16 grid grid-cols-1 md:grid-cols-2 gap-10 items-stretch">
          <div className="flex flex-col justify-center order-2 md:order-1">
            <p className="text-sm text-ink-muted mb-3">বসুন্ধরা টেইলার্স · ঢাকা (ডেমো)</p>
            <h1 className="font-display text-[32px] md:text-[48px] font-bold leading-[1.2] text-ink mb-4">
              আপনার মাপে, আপনার পছন্দে
            </h1>
            <p className="text-base md:text-lg text-ink-muted max-w-[46ch] mb-8">
              কাপড় আর নকশা বেছে নিজের মাপে পোশাক তৈরি করুন। নিজের কাপড় দিলেও আলাদা ট্যাগে নিরাপদ হিসাব থাকবে।
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  resetDraft();
                  navigate('/custom-order');
                }}
                className="bg-forest hover:bg-forest-hover text-white font-medium px-6 min-h-[48px] rounded-md cursor-pointer inline-flex items-center gap-2 transition-colors"
              >
                <span>নিজের মাপে বানান</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="border border-line-strong text-ink hover:border-forest hover:text-forest font-medium px-6 min-h-[48px] rounded-md cursor-pointer transition-colors"
              >
                কালেকশন দেখুন
              </button>
            </div>
          </div>

          <div className="order-1 md:order-2 min-h-[280px] md:min-h-[380px]">
            <GarmentArt
              category="panjabi"
              tone="#184936"
              accent="#ecd69f"
              label="গাঢ় সবুজ পাঞ্জাবির নকশা"
              className="w-full h-full rounded-lg border border-gold/40"
            />
          </div>
        </div>
      </section>

      {/* ০২ • পোশাকের ধরন */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 py-14">
        <div className="flex items-end justify-between mb-6 gap-4">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">কী বানাতে চান?</h2>
          <button
            onClick={() => navigate('/products')}
            className="text-sm font-medium text-forest hover:underline cursor-pointer whitespace-nowrap"
          >
            সব পোশাক দেখুন
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            { cat: 'panjabi' as const, title: 'পাঞ্জাবি', sub: 'ব্যান্ড কলার ও নকশাসহ', tone: '#184936' },
            { cat: 'jubba' as const, title: 'জুব্বা', sub: 'দীর্ঘ কাট ও গোপন প্লাকেট', tone: '#e8e4d8' },
            { cat: 'pajama' as const, title: 'পায়জামা', sub: 'কোমর ও মুহুরির নিখুঁত মাপ', tone: '#dce4de' },
          ].map((item) => (
            <button
              key={item.cat}
              type="button"
              onClick={() => navigate(`/products?category=${item.cat}`)}
              className="text-left group border border-line rounded-lg overflow-hidden bg-ivory-surface hover:border-forest transition-colors cursor-pointer"
            >
              <GarmentArt
                category={item.cat}
                tone={item.tone}
                accent="#bca270"
                label={`${item.title} নমুনা`}
                className="w-full aspect-[4/3]"
              />
              <div className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-lg text-ink group-hover:text-forest">{item.title}</div>
                  <div className="text-sm text-ink-muted">{item.sub}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-forest shrink-0" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ০৩ • নির্বাচিত ডিজাইন */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 pb-14">
        <div className="flex items-end justify-between mb-6 gap-4">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">নির্বাচিত নকশা</h2>
          <button
            onClick={() => navigate('/products')}
            className="text-sm font-medium text-forest hover:underline cursor-pointer whitespace-nowrap"
          >
            সব পোশাক দেখুন
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-72 bg-forest-soft/50 rounded-lg border border-line animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="text-ink-muted py-8 border border-line rounded-lg text-center">
            বর্তমানে কোনো প্রকাশিত পোশাক নেই।
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <div
                key={product.id}
                className="flex flex-col border border-line rounded-lg overflow-hidden bg-ivory-surface"
              >
                <GarmentArt
                  category={product.category}
                  tone={product.visualTone}
                  accent={product.visualAccent}
                  label={product.nameBn}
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
                    className="w-full border border-forest text-forest hover:bg-forest hover:text-white min-h-[44px] rounded-md text-sm font-medium transition-colors cursor-pointer"
                  >
                    বিস্তারিত দেখুন
                  </button>
                </div>
              </div>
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
            <p className="text-ivory/85 max-w-[56ch]">
              নিজের কাপড় নিয়েও অর্ডার করতে পারেন। কাপড়ের দাম শূন্য রেখে আলাদা ট্যাগ নম্বরে ব্যবহার ও অবশিষ্ট ফেরতের হিসাব রাখা হবে।
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              resetDraft({ fabricSource: 'customer', fabricId: undefined });
              navigate('/custom-order?source=customer');
            }}
            className="bg-ivory text-obsidian hover:bg-gold-light font-semibold px-6 min-h-[48px] rounded-md cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            নিজের কাপড় দেব
          </button>
        </div>
      </section>

      {/* ০৫ • কাপড়ের সংগ্রহ */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 py-14">
        <div className="flex items-end justify-between mb-6 gap-4">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">সুতি কাপড়ের সংগ্রহ</h2>
          <button
            onClick={() => navigate('/fabrics')}
            className="text-sm font-medium text-forest hover:underline cursor-pointer whitespace-nowrap"
          >
            কাপড় দেখুন
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {fabrics.map((fab) => (
            <div key={fab.id} className="border border-line rounded-lg overflow-hidden bg-ivory-surface">
              <GarmentArt
                category="fabric"
                tone={fab.swatchHex}
                accent="#bca270"
                label={fab.nameBn}
                className="w-full h-40"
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
            </div>
          ))}
        </div>
      </section>

      {/* ০৬ • অর্ডারের ধাপ */}
      <section className="bg-forest-soft border-y border-line">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">কীভাবে অর্ডার করবেন</h2>
            <button
              onClick={() => navigate('/measurement-guide')}
              className="text-sm font-medium text-forest hover:underline cursor-pointer self-start sm:self-auto"
            >
              মাপের নিয়ম দেখুন
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { no: '০১', title: 'পোশাক বাছুন', desc: 'পাঞ্জাবি, জুব্বা বা পায়জামার নকশা নির্বাচন করুন।' },
              { no: '০২', title: 'মাপ দিন', desc: 'আগের মাপ নিন, নতুন মাপ লিখুন বা দোকানে মাপ দিন।' },
              { no: '০৩', title: 'খরচ দেখুন', desc: 'কাপড়, সেলাই মজুরি ও বাড়তি কাজের আলাদা হিসাব।' },
              { no: '০৪', title: 'অনুরোধ পাঠান', desc: 'দোকান দাম ও সম্ভাব্য তারিখ যাচাই করে নিশ্চিত করবে।' },
            ].map((step) => (
              <div key={step.no} className="bg-ivory-surface border border-line rounded-lg p-5">
                <div className="text-sm font-bold text-forest tabular-nums mb-2">{step.no}</div>
                <h3 className="font-semibold text-lg text-ink mb-1">{step.title}</h3>
                <p className="text-sm text-ink-muted">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ০৮ • সুবিধা */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 py-14">
        <h2 className="font-display text-2xl md:text-3xl font-bold text-ink mb-6">
          এক জায়গায় মাপ, অর্ডার ও বাকি টাকার হিসাব
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <button
            onClick={() => navigate('/login?next=/account')}
            className="text-left border border-line bg-ivory-surface rounded-lg p-6 hover:border-forest transition-colors cursor-pointer"
          >
            <Ruler className="w-6 h-6 text-forest mb-3" />
            <div className="font-semibold text-lg text-ink mb-1">মাপের ইতিহাস</div>
            <p className="text-sm text-ink-muted">নিজের ও পরিবারের সদস্যদের মাপ আলাদা সংস্করণে সংরক্ষিত থাকে।</p>
          </button>
          <button
            onClick={() => navigate('/track-order')}
            className="text-left border border-line bg-ivory-surface rounded-lg p-6 hover:border-forest transition-colors cursor-pointer"
          >
            <Scissors className="w-6 h-6 text-forest mb-3" />
            <div className="font-semibold text-lg text-ink mb-1">কাজের অবস্থা</div>
            <p className="text-sm text-ink-muted">মাপ যাচাই থেকে কাটিং, সেলাই, ট্রায়াল ও প্রস্তুতি পর্যন্ত অনুসরণ করুন।</p>
          </button>
          <button
            onClick={() => navigate('/login?next=/account')}
            className="text-left border border-line bg-ivory-surface rounded-lg p-6 hover:border-forest transition-colors cursor-pointer"
          >
            <FileText className="w-6 h-6 text-forest mb-3" />
            <div className="font-semibold text-lg text-ink mb-1">বিল ও রসিদ</div>
            <p className="text-sm text-ink-muted">প্রতিটি অগ্রিম ও আংশিক জমার আলাদা রসিদ এবং বাকি টাকার হিসাব।</p>
          </button>
        </div>
      </section>

      {/* ১০ • দোকানের ঠিকানা */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 pb-14">
        <div className="border border-line rounded-lg bg-ivory-surface p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <MapPin className="w-6 h-6 text-forest mt-1 shrink-0" />
            <div>
              <h2 className="font-display text-2xl font-bold text-ink mb-1">দোকানে আসুন</h2>
              <p className="text-sm text-ink-muted">
                দোকানের চূড়ান্ত ঠিকানা, সময়সূচি ও যাচাইকৃত ফোন নম্বর প্রকাশের আগে নিশ্চিত করা হচ্ছে।
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/contact')}
            className="border border-forest text-forest hover:bg-forest hover:text-white px-5 min-h-[44px] rounded-md text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            যোগাযোগ করুন
          </button>
        </div>
      </section>

      {/* ১১ • সাধারণ প্রশ্ন */}
      <section className="max-w-[1200px] mx-auto px-4 md:px-6 pb-6">
        <div className="flex items-end justify-between mb-6 gap-4">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">সাধারণ প্রশ্ন</h2>
          <button
            onClick={() => navigate('/faq')}
            className="text-sm font-medium text-forest hover:underline cursor-pointer"
          >
            আরও প্রশ্ন
          </button>
        </div>
        <div className="divide-y divide-line border border-line rounded-lg bg-ivory-surface">
          {faqs.map((item) => {
            const expanded = openFaq === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenFaq(expanded ? null : item.id)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left min-h-[52px] cursor-pointer"
                >
                  <span className="font-semibold text-base text-ink">{item.questionBn}</span>
                  <ChevronDown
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
