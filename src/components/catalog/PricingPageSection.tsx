import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCw, Scissors } from 'lucide-react';
import { formatBdtFromMinor, toBnDigits } from '../../domain/format';
import { Product } from '../../domain/types';
import { tailorService } from '../../services';
import { useApp } from '../../state/AppContext';
import { DemoNotice, MoneyText } from '../DesignPrimitives';
import {
  calculateStitchingEstimate,
  EMBROIDERY_EXTRA_MINOR,
  isEmbroideryApplicable,
  parsePricingQtyInput,
  PRICING_POLICY_NOTES,
} from './pricingHelpers';

/**
 * বসুন্ধরা টেইলার্স — ০৩-ক্যাটালগ / ০৪-মজুরির-তালিকা (/pricing)
 * ক্রম: শিরোনাম → ০১ তালিকা → ০২ হিসাব → নীতি নোট (L05 বাদ, যাচাইসাপেক্ষ অল্টারেশন নোট)।
 * UI থেকে সরাসরি fetch বা localStorage নিষিদ্ধ; কেবল tailorService পোর্ট ব্যবহৃত।
 */
export function PricingPageSection() {
  const { navigate, resetDraft } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>('P1');
  const [qtyInput, setQtyInput] = useState<string>('১');
  const [includeEmbroidery, setIncludeEmbroidery] = useState<boolean>(false);
  const requestSeq = useRef(0);

  const loadProducts = useCallback(async () => {
    const seq = (requestSeq.current += 1);
    setLoading(true);
    setError(null);
    try {
      const list = await tailorService.listProducts();
      if (requestSeq.current !== seq) return;
      setProducts(list);
      if (list.length > 0 && !list.some((p) => p.id === selectedId)) {
        setSelectedId(list[0].id);
      }
    } catch {
      if (requestSeq.current !== seq) return;
      setError('মজুরির তালিকা লোড করা যায়নি। সংযোগ যাচাই করে আবার চেষ্টা করুন।');
    } finally {
      if (requestSeq.current === seq) {
        setLoading(false);
      }
    }
  }, [selectedId]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const selected = products.find((p) => p.id === selectedId) ?? products[0];
  const qtyParsed = parsePricingQtyInput(qtyInput);
  const embroideryAllowed = isEmbroideryApplicable(selected);
  const estimate = calculateStitchingEstimate({
    product: selected,
    qty: qtyParsed.qty ?? 0,
    includeEmbroidery,
  });

  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 space-y-10">
      {/* শিরোনাম */}
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-ink">সেবা ও মজুরির তালিকা</h1>
        <p className="text-sm text-ink-muted max-w-2xl">
          শুধু সেলাই মজুরি ও অতিরিক্ত কাজের নমুনা হার। কাপড়ের দাম আলাদাভাবে যোগ হয় এবং চূড়ান্ত মূল্য ও তারিখ দোকান পর্যালোচনার পর নিশ্চিত করবে।
        </p>
      </div>

      {/* উপাদান ০১ • তালিকা */}
      <section aria-label="সেলাই মজুরির তালিকা">
        {error ? (
          <div
            role="alert"
            className="py-12 px-5 text-center border border-danger/40 rounded-[14px] bg-danger-soft space-y-4"
          >
            <p className="text-sm font-medium text-danger">{error}</p>
            <button
              type="button"
              onClick={() => void loadProducts()}
              className="inline-flex items-center gap-2 bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
              <span>আবার চেষ্টা করুন</span>
            </button>
          </div>
        ) : loading ? (
          <div className="h-56 bg-forest-soft/50 rounded-[14px] border border-line animate-pulse" aria-busy="true" />
        ) : products.length === 0 ? (
          <div className="py-12 px-4 text-center border border-line rounded-[14px] bg-ivory-surface text-sm text-ink-muted">
            বর্তমানে কোনো প্রকাশিত সেবার তালিকা নেই।
          </div>
        ) : (
          <div className="overflow-x-auto border border-line rounded-[14px] bg-ivory-surface">
            <table className="w-full text-left border-collapse text-sm min-w-[640px]">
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
                  <tr key={p.id} className="hover:bg-ivory/60 transition-colors">
                    <td className="p-4">
                      <div className="font-medium text-ink">{p.nameBn}</div>
                      <div className="text-xs text-ink-muted tabular-nums">
                        {p.code} · {p.categoryLabelBn}
                      </div>
                    </td>
                    <td className="p-4 font-semibold text-ink">
                      <MoneyText minor={p.stitchingMinor} />
                    </td>
                    <td className="p-4 text-ink-muted tabular-nums">
                      {isEmbroideryApplicable(p)
                        ? formatBdtFromMinor(EMBROIDERY_EXTRA_MINOR)
                        : 'প্রযোজ্য নয়'}
                    </td>
                    <td className="p-4 text-ink-muted tabular-nums whitespace-nowrap">
                      {toBnDigits(p.estimatedDaysMin)}–{toBnDigits(p.estimatedDaysMax)} দিন
                    </td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          resetDraft({ productId: p.id, category: p.category });
                          navigate(`/custom-order?productId=${encodeURIComponent(p.id)}`);
                        }}
                        className="inline-flex items-center justify-center border border-forest text-forest hover:bg-forest hover:text-white px-3.5 min-h-[40px] rounded-[10px] text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
                      >
                        নকশা বাছুন
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* উপাদান ০২ • আনুমানিক হিসাব */}
      {!loading && !error && products.length > 0 && (
        <section
          aria-label="আনুমানিক সেলাই হিসাব"
          className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6 items-start"
        >
          <div className="border border-line rounded-[14px] bg-ivory-surface p-6 md:p-8 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">আনুমানিক সেলাই হিসাব</h2>
              <p className="text-xs text-ink-muted mt-1">
                পোশাক ও পরিমাণ নির্বাচন করে কাপড় ছাড়া আনুমানিক খরচ দেখে নিন।
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="bt-pricing-product" className="block text-sm font-medium text-ink">
                  পোশাক
                </label>
                <select
                  id="bt-pricing-product"
                  value={selected?.id ?? ''}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full border border-line-strong rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nameBn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="bt-pricing-qty" className="block text-sm font-medium text-ink">
                  পরিমাণ (বাংলা বা ইংরেজি সংখ্যা)
                </label>
                <input
                  id="bt-pricing-qty"
                  type="text"
                  inputMode="numeric"
                  aria-invalid={Boolean(qtyParsed.error) || undefined}
                  value={qtyInput}
                  onChange={(e) => setQtyInput(e.target.value)}
                  className={`w-full border rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm tabular-nums ${
                    qtyParsed.error ? 'border-danger' : 'border-line-strong'
                  }`}
                />
                {qtyParsed.error && (
                  <p role="alert" className="text-xs font-medium text-danger">
                    {qtyParsed.error}
                  </p>
                )}
              </div>
            </div>

            {embroideryAllowed && (
              <label className="inline-flex items-center gap-2.5 text-sm text-ink cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  checked={includeEmbroidery}
                  onChange={(e) => setIncludeEmbroidery(e.target.checked)}
                  className="w-4 h-4 accent-forest"
                />
                <span>
                  কলার ও প্লাকেটে হালকা এমব্রয়ডারি (+{formatBdtFromMinor(EMBROIDERY_EXTRA_MINOR)} / পিস)
                </span>
              </label>
            )}

            <div className="border-t border-line pt-4 space-y-2 text-sm tabular-nums" aria-live="polite">
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted">
                  সেলাই মজুরি ({qtyParsed.qty ? `${toBnDigits(qtyParsed.qty)}টি` : '—'})
                </span>
                <span className="text-ink">
                  {qtyParsed.qty ? <MoneyText minor={estimate.stitchingTotalMinor} /> : '—'}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted">বাড়তি কাজ</span>
                <span className="text-ink">
                  {qtyParsed.qty ? <MoneyText minor={estimate.extraTotalMinor} /> : '—'}
                </span>
              </div>
              <div className="flex justify-between gap-4 font-bold text-base text-ink pt-2 border-t border-line">
                <span>মোট (কাপড় ছাড়া)</span>
                <span>{qtyParsed.qty ? <MoneyText minor={estimate.grandTotalMinor} /> : '—'}</span>
              </div>
            </div>

            {selected && (
              <button
                type="button"
                onClick={() => {
                  resetDraft({ productId: selected.id, category: selected.category });
                  navigate(`/custom-order?productId=${encodeURIComponent(selected.id)}`);
                }}
                className="w-full inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-hover text-white font-semibold min-h-[48px] rounded-[10px] text-sm cursor-pointer transition-colors"
              >
                <Scissors className="w-4 h-4" aria-hidden="true" />
                <span>নিজের মাপে বানান</span>
              </button>
            )}

            <p className="text-xs text-ink-muted">
              চূড়ান্ত দাম ও সময় দোকান পর্যালোচনার পর নিশ্চিত করবে।
            </p>
          </div>

          {/* নীতি নোট */}
          <div className="border border-line rounded-[14px] bg-ivory-surface p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-ink">হিসাব ও সেবার নীতি</h2>
            <div className="space-y-4">
              {PRICING_POLICY_NOTES.map((note) => (
                <div key={note.id} className="border-l-2 border-forest pl-4 space-y-1">
                  <h3 className="text-sm font-semibold text-ink">{note.titleBn}</h3>
                  <p className="text-xs text-ink-muted leading-relaxed">{note.bodyBn}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <DemoNotice />
    </div>
  );
}
