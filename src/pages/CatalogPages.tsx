import { useEffect, useMemo, useState } from 'react';
import { GarmentArt } from '../components/GarmentArt';
import { formatBdtFromMinor, parseLocaleDecimal, toBnDigits } from '../domain/format';
import { Fabric, GarmentCategory, Product } from '../domain/types';
import { tailorService } from '../services';
import { useApp } from '../state/AppContext';

export function ProductsPage() {
  const { route, navigate } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState(route.params.q ?? '');
  const [category, setCategory] = useState<GarmentCategory | ''>(
    (route.params.category as GarmentCategory) || '',
  );
  const [color, setColor] = useState('');
  const [maxWage, setMaxWage] = useState('');
  const [sort, setSort] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (route.params.category) {
      setCategory(route.params.category as GarmentCategory);
    }
  }, [route.params.category]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const maxNum = parseLocaleDecimal(maxWage);
      const list = await tailorService.listProducts({
        category,
        color,
        query,
        maxWageMinor: maxNum && maxNum > 0 ? Math.round(maxNum * 100) : null,
        sort,
      });
      if (!active) return;
      setProducts(list);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [category, color, query, maxWage, sort]);

  const colors = useMemo(() => ['গাঢ় সবুজ', 'আইভরি', 'সাদা', 'কালো'], []);

  const clearFilters = () => {
    setQuery('');
    setCategory('');
    setColor('');
    setMaxWage('');
    setSort('featured');
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-ink mb-2">সকল পোশাক</h1>
        <p className="text-sm text-ink-muted">
          ধরন, রং ও সর্বোচ্চ সেলাই মজুরি দিয়ে খুঁজুন। কাপড়ের দাম আলাদা।
        </p>
      </div>

      {/* অনুসন্ধান ও ছাঁকনি */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-8 p-4 border border-line rounded-lg bg-ivory-surface">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="পোশাক খুঁজুন"
          aria-label="পোশাক খুঁজুন"
          className="border border-line-strong rounded-md px-3 min-h-[44px] bg-white text-ink text-sm"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as GarmentCategory | '')}
          aria-label="ধরন"
          className="border border-line-strong rounded-md px-3 min-h-[44px] bg-white text-ink text-sm"
        >
          <option value="">সব ধরন</option>
          <option value="panjabi">পাঞ্জাবি</option>
          <option value="jubba">জুব্বা</option>
          <option value="pajama">পায়জামা</option>
        </select>
        <select
          value={color}
          onChange={(e) => setColor(e.target.value)}
          aria-label="রং"
          className="border border-line-strong rounded-md px-3 min-h-[44px] bg-white text-ink text-sm"
        >
          <option value="">সব রং</option>
          {colors.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="text"
          inputMode="numeric"
          value={maxWage}
          onChange={(e) => setMaxWage(e.target.value)}
          placeholder="সর্বোচ্চ মজুরি (৳)"
          aria-label="সর্বোচ্চ মজুরি"
          className="border border-line-strong rounded-md px-3 min-h-[44px] bg-white text-ink text-sm tabular-nums"
        />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as 'featured' | 'price_asc' | 'price_desc')}
          aria-label="সাজান"
          className="border border-line-strong rounded-md px-3 min-h-[44px] bg-white text-ink text-sm"
        >
          <option value="featured">প্রস্তাবিত</option>
          <option value="price_asc">কম দাম আগে</option>
          <option value="price_desc">বেশি দাম আগে</option>
        </select>
      </div>

      {loading ? (
        <div className="py-12 text-center text-ink-muted">লোড হচ্ছে...</div>
      ) : products.length === 0 ? (
        <div className="py-16 px-4 text-center border border-line rounded-lg bg-ivory-surface">
          <p className="text-lg font-semibold text-ink mb-2">পোশাক পাওয়া যায়নি</p>
          <p className="text-sm text-ink-muted mb-5">অন্য নাম বা ফিল্টার দিয়ে আবার দেখুন।</p>
          <button
            type="button"
            onClick={clearFilters}
            className="bg-forest text-white px-5 min-h-[44px] rounded-md text-sm font-medium cursor-pointer"
          >
            সব ফিল্টার মুছুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
                className="w-full aspect-[4/3]"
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
                <button
                  type="button"
                  onClick={() => navigate(`/products/${product.slug}`)}
                  className="w-full bg-forest hover:bg-forest-hover text-white min-h-[44px] rounded-md text-sm font-medium cursor-pointer transition-colors"
                >
                  বিস্তারিত
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProductDetailPage({ slug }: { slug: string }) {
  const { navigate, resetDraft } = useApp();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const found = await tailorService.getProductBySlug(slug);
      if (!active) return;
      setProduct(found);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return <div className="max-w-[1200px] mx-auto px-4 py-16 text-center text-ink-muted">লোড হচ্ছে...</div>;
  }

  if (!product) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-ink mb-2">পোশাকটি পাওয়া যায়নি (৪০৪)</h1>
        <button
          onClick={() => navigate('/products')}
          className="mt-4 bg-forest text-white px-5 min-h-[44px] rounded-md cursor-pointer"
        >
          সকল পোশাকে ফিরুন
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10">
      <button
        onClick={() => navigate('/products')}
        className="text-sm text-forest hover:underline mb-6 cursor-pointer"
      >
        ← সকল পোশাক
      </button>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
        <GarmentArt
          category={product.category}
          tone={product.visualTone}
          accent={product.visualAccent}
          label={product.nameBn}
          className="w-full aspect-square rounded-lg border border-line"
        />
        <div className="border border-line rounded-lg bg-ivory-surface p-6 md:p-8">
          <div className="text-xs text-ink-muted mb-2">
            {product.code} · {product.categoryLabelBn}
          </div>
          <h1 className="font-display text-3xl font-bold text-ink mb-4">{product.nameBn}</h1>
          <p className="text-ink-muted mb-6">{product.descriptionBn}</p>
          <dl className="divide-y divide-line border-y border-line text-sm mb-6">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-ink-muted">উপাদান (নমুনা)</dt>
              <dd className="font-medium text-ink">{product.materialBn}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-ink-muted">রং ও ফিট</dt>
              <dd className="font-medium text-ink">
                {product.colorBn} · {product.fitBn}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-ink-muted">সেলাই মজুরি (কাপড় ছাড়া)</dt>
              <dd className="font-bold text-ink tabular-nums">
                {formatBdtFromMinor(product.stitchingMinor)}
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
          <button
            type="button"
            onClick={() => {
              resetDraft({ productId: product.id, category: product.category });
              navigate(`/custom-order?productId=${product.id}`);
            }}
            className="w-full bg-forest hover:bg-forest-hover text-white font-semibold min-h-[48px] rounded-md cursor-pointer transition-colors"
          >
            নিজের মাপে বানান
          </button>
          <p className="text-xs text-ink-muted mt-3">
            মজুরি ও কাপড়ের মূল্য আলাদাভাবে হিসাব করা হয়। সব দাম নমুনা উদাহরণ।
          </p>
        </div>
      </div>
    </div>
  );
}

export function FabricsPage() {
  const { navigate, setDraft } = useApp();
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [color, setColor] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      const list = await tailorService.listFabrics(color || undefined);
      if (active) setFabrics(list);
    })();
    return () => {
      active = false;
    };
  }, [color]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink mb-2">কাপড়ের ক্যাটালগ</h1>
          <p className="text-sm text-ink-muted">
            দোকান থেকে কাপড় নিলে প্রতি গজের দর ও প্রাপ্যতা নিচে দেখুন। ক্রয়মূল্য গোপন রাখা হয়।
          </p>
        </div>
        <select
          value={color}
          onChange={(e) => setColor(e.target.value)}
          aria-label="রং ছাঁকুন"
          className="border border-line-strong rounded-md px-3 min-h-[44px] bg-white text-sm"
        >
          <option value="">সব রং</option>
          <option value="গাঢ় সবুজ">গাঢ় সবুজ</option>
          <option value="আইভরি">আইভরি</option>
          <option value="সাদা">সাদা</option>
          <option value="কালো">কালো</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {fabrics.map((fab) => (
          <div key={fab.id} className="border border-line rounded-lg overflow-hidden bg-ivory-surface flex flex-col">
            <GarmentArt
              category="fabric"
              tone={fab.swatchHex}
              accent="#bca270"
              label={fab.nameBn}
              className="w-full h-40"
            />
            <div className="p-4 flex flex-col flex-1">
              <div className="text-xs text-ink-muted mb-1">
                {fab.code} · {fab.colorBn}
              </div>
              <h2 className="font-semibold text-base text-ink mb-2">{fab.nameBn}</h2>
              <div className="text-xs text-ink-muted space-y-1 mb-4 tabular-nums">
                <div>ধরন: {fab.typeBn}</div>
                <div>প্রস্থ: {toBnDigits(fab.widthIn)} ইঞ্চি</div>
                <div>প্রাপ্য: {toBnDigits(fab.availableYards)} গজ</div>
              </div>
              <div className="font-bold text-ink tabular-nums mb-3 mt-auto">
                {formatBdtFromMinor(fab.pricePerYardMinor)} / গজ
              </div>
              <button
                type="button"
                onClick={() => {
                  setDraft((prev) => ({ ...prev, fabricSource: 'shop', fabricId: fab.id }));
                  navigate('/custom-order');
                }}
                className="w-full border border-forest text-forest hover:bg-forest hover:text-white min-h-[44px] rounded-md text-sm font-medium cursor-pointer"
              >
                এই কাপড় নেব
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PricingPage() {
  const { navigate } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedId, setSelectedId] = useState('P1');
  const [qtyInput, setQtyInput] = useState('১');
  const [includeEmbroidery, setIncludeEmbroidery] = useState(false);

  useEffect(() => {
    tailorService.listProducts().then(setProducts);
  }, []);

  const selected = products.find((p) => p.id === selectedId) ?? products[0];
  const qtyParsed = Math.max(1, Math.floor(parseLocaleDecimal(qtyInput) ?? 1));
  const stitchingTotal = (selected?.stitchingMinor ?? 0) * qtyParsed;
  const extraTotal = includeEmbroidery ? 35000 * qtyParsed : 0;

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink mb-2">সেবা ও মজুরির তালিকা</h1>
      <p className="text-sm text-ink-muted mb-8">
        শুধু সেলাই মজুরি ও অতিরিক্ত কাজের নমুনা হার। কাপড়ের দাম আলাদাভাবে যোগ হয়।
      </p>

      <div className="overflow-x-auto border border-line rounded-lg bg-ivory-surface mb-10">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-forest-soft border-b border-line text-ink">
              <th className="p-4 font-semibold">পোশাক</th>
              <th className="p-4 font-semibold">সাধারণ সেলাই</th>
              <th className="p-4 font-semibold">বাড়তি কাজ (এমব্রয়ডারি)</th>
              <th className="p-4 font-semibold">সম্ভাব্য সময়</th>
              <th className="p-4 font-semibold text-right">করণীয়</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-4 font-medium text-ink">{p.nameBn}</td>
                <td className="p-4 tabular-nums">{formatBdtFromMinor(p.stitchingMinor)}</td>
                <td className="p-4 tabular-nums">
                  {p.category === 'pajama' ? 'প্রযোজ্য নয়' : formatBdtFromMinor(35000)}
                </td>
                <td className="p-4 tabular-nums">
                  {toBnDigits(p.estimatedDaysMin)}–{toBnDigits(p.estimatedDaysMax)} দিন
                </td>
                <td className="p-4 text-right">
                  <button
                    onClick={() => navigate(`/custom-order?productId=${p.id}`)}
                    className="text-forest font-medium hover:underline cursor-pointer"
                  >
                    নকশা বাছুন
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* আনুমানিক খরচ ক্যালকুলেটর */}
      <div className="border border-line rounded-lg bg-ivory-surface p-6 max-w-2xl">
        <h2 className="font-display text-xl font-bold text-ink mb-4">আনুমানিক সেলাই হিসাব</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <label className="block text-sm">
            <span className="block text-ink-muted mb-1">পোশাক</span>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full border border-line-strong rounded-md px-3 min-h-[44px] bg-white"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nameBn}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="block text-ink-muted mb-1">পরিমাণ (বাংলা বা ইংরেজি সংখ্যা)</span>
            <input
              type="text"
              value={qtyInput}
              onChange={(e) => setQtyInput(e.target.value)}
              className="w-full border border-line-strong rounded-md px-3 min-h-[44px] bg-white tabular-nums"
            />
          </label>
        </div>
        {selected?.category !== 'pajama' && (
          <label className="inline-flex items-center gap-2 text-sm mb-5 cursor-pointer">
            <input
              type="checkbox"
              checked={includeEmbroidery}
              onChange={(e) => setIncludeEmbroidery(e.target.checked)}
              className="w-4 h-4 accent-forest"
            />
            <span>হালকা এমব্রয়ডারি (+{formatBdtFromMinor(35000)} / পিস)</span>
          </label>
        )}
        <div className="border-t border-line pt-4 space-y-1 text-sm tabular-nums">
          <div className="flex justify-between">
            <span className="text-ink-muted">সেলাই মজুরি ({toBnDigits(qtyParsed)}টি)</span>
            <span>{formatBdtFromMinor(stitchingTotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-muted">বাড়তি কাজ</span>
            <span>{formatBdtFromMinor(extraTotal)}</span>
          </div>
          <div className="flex justify-between font-bold text-base text-ink pt-2 border-t border-line">
            <span>মোট (কাপড় ছাড়া)</span>
            <span>{formatBdtFromMinor(stitchingTotal + extraTotal)}</span>
          </div>
        </div>
        <p className="text-xs text-ink-muted mt-3">
          চূড়ান্ত দাম ও সময় দোকান পর্যালোচনার পর নিশ্চিত করবে।
        </p>
      </div>
    </div>
  );
}
