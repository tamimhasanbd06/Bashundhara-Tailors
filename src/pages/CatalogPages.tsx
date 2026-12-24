import { useEffect, useState } from 'react';
import { ProductsPageSection } from '../components/catalog/ProductsPageSection';
import { ProductDetailPageSection } from '../components/catalog/ProductDetailPageSection';
import { FabricsPageSection } from '../components/catalog/FabricsPageSection';
import { formatBdtFromMinor, parseLocaleDecimal, toBnDigits } from '../domain/format';
import { Product } from '../domain/types';
import { tailorService } from '../services';
import { useApp } from '../state/AppContext';

export function ProductsPage() {
  return <ProductsPageSection />;
}

export function ProductDetailPage({ slug }: { slug: string }) {
  return <ProductDetailPageSection slug={slug} />;
}

export function FabricsPage() {
  return <FabricsPageSection />;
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
