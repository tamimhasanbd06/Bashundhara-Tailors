import { FormEvent, useState } from 'react';
import {
  formatDateBn,
  orderStateLabelBn,
  pieceStatusLabelBn,
  toBnDigits,
} from '../../domain/format';
import { OrderRecord } from '../../domain/types';
import { tailorService } from '../../services';
import { useApp } from '../../state/AppContext';
import { DemoNotice, MoneyText } from '../DesignPrimitives';
import { measurementModeLabelBn, validateTrackOrderInput } from './checkoutHelpers';
import { CommerceOrderTimelineCard } from '../commerce/CommerceOrderTimelineCard';
import type {
  CommerceOrder,
  CommerceOrderItem,
  CommerceOrderStatusEntry,
} from '../../domain/commerce';

/**
 * বসুন্ধরা টেইলার্স — ০৫-চেকআউট / অর্ডার অনুসন্ধান (/track-order)
 * ক্রম: ০১ যাচাই → ০২ অগ্রগতি।
 * গ্রাহক ডেটা বিচ্ছিন্নতা বজায় থাকে; অন্য গ্রাহকের অর্ডার দেখানো হয় না।
 */
export function TrackOrderPageSection() {
  const { route, session, navigate, locale } = useApp();
  const [orderId, setOrderId] = useState(route.params.id ?? '');
  const [mobile, setMobile] = useState('');
  const [result, setResult] = useState<OrderRecord | null>(null);
  const [commerceResult, setCommerceResult] = useState<{
    order: CommerceOrder;
    items: CommerceOrderItem[];
    history: CommerceOrderStatusEntry[];
  } | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignedInCustomer = session.role === 'customer' && Boolean(session.customerId);

  const handleTrack = async (e?: FormEvent) => {
    e?.preventDefault();
    if (loading) return;
    setError(null);
    const check = validateTrackOrderInput(orderId, mobile, isSignedInCustomer);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setLoading(true);
    setSearched(true);
    setCommerceResult(null);
    try {
      const cleanId = orderId.trim();
      const cleanPhone = mobile.trim();
      if (/^BT-10\d{3,}$/i.test(cleanId) && cleanPhone) {
        const res = await fetch(
          `/api/commerce/orders?order_no=${encodeURIComponent(cleanId)}&phone=${encodeURIComponent(cleanPhone)}`,
          { cache: 'no-store' },
        );
        if (res.ok) {
          const data = (await res.json()) as {
            order: CommerceOrder;
            items: CommerceOrderItem[];
            history: CommerceOrderStatusEntry[];
          };
          setCommerceResult(data);
          setResult(null);
          return;
        }
      }
      const found = await tailorService.trackOrder(cleanId, cleanPhone);
      setResult(found);
    } catch {
      setResult(null);
      setError('অর্ডারের তথ্য যাচাই করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-ink">অর্ডার অনুসন্ধান</h1>
        <p className="text-sm text-ink-muted leading-relaxed">
          নমুনা পরীক্ষার জন্য: অর্ডার নম্বর <strong>BT-1001</strong> এবং মোবাইল শেষের ৪ অঙ্ক{' '}
          <strong>0001</strong> (C1 হিসেবে প্রবেশ করলে সরাসরি মিলবে)। নতুন অনুরোধের ক্ষেত্রে কোটেশন
          নম্বর (যেমন <strong>Q-1</strong>) দিয়েও যাচাই করা যায়।
        </p>
      </div>

      {/* ০১ • যাচাই */}
      <form
        onSubmit={(e) => void handleTrack(e)}
        className="border border-line rounded-[14px] bg-ivory-surface p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
      >
        <div className="space-y-1">
          <label htmlFor="bt-track-id" className="block text-xs font-medium text-ink-muted">
            অর্ডার নম্বর
          </label>
          <input
            id="bt-track-id"
            type="text"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="যেমন: BT-1001"
            className="w-full border border-line-strong rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="bt-track-mobile" className="block text-xs font-medium text-ink-muted">
            {isSignedInCustomer ? 'মোবাইল শেষ ৪ অঙ্ক (ঐচ্ছিক)' : 'মোবাইল শেষ ৪ অঙ্ক বা Q-কোড'}
          </label>
          <input
            id="bt-track-mobile"
            type="text"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="যেমন: 0001 বা Q-1"
            className="w-full border border-line-strong rounded-[10px] px-3 min-h-[44px] bg-white text-ink text-sm tabular-nums"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="bg-forest hover:bg-forest-hover disabled:opacity-60 text-white min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer transition-colors"
        >
          {loading ? 'খোঁজা হচ্ছে...' : 'যাচাই করে দেখুন'}
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-[10px] border border-danger/40 bg-danger-soft text-danger text-sm"
        >
          {error}
        </div>
      )}

      {searched && !loading && !error && !result && !commerceResult && (
        <div className="p-6 border border-line rounded-[14px] bg-ivory-surface text-center text-ink-muted text-sm">
          তথ্য মেলেনি। নিরাপত্তার জন্য অন্য গ্রাহকের অর্ডারের তথ্য এখানে দেখানো হয় না।
        </div>
      )}

      {commerceResult && (
        <CommerceOrderTimelineCard
          order={commerceResult.order}
          items={commerceResult.items}
          history={commerceResult.history}
          locale={locale}
        />
      )}

      {/* ০২ • অগ্রগতি */}
      {result && (
        <section
          aria-label="অর্ডারের অগ্রগতি"
          className="border border-line rounded-[14px] bg-ivory-surface p-4 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <div className="text-xs text-ink-muted">অর্ডার নম্বর</div>
              <div className="font-bold text-xl text-ink font-mono">{result.id}</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-ink-muted">বর্তমান ধাপ</div>
              <div className="font-semibold text-forest">{orderStateLabelBn(result.state)}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 text-sm">
            <div>
              <span className="text-ink-muted block text-xs">চাহিদার তারিখ</span>
              <strong className="text-ink">{formatDateBn(result.requestedDate)}</strong>
            </div>
            <div>
              <span className="text-ink-muted block text-xs">সম্ভাব্য তারিখ</span>
              <strong className="text-ink">{formatDateBn(result.promisedDate)}</strong>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <span className="text-ink-muted block text-xs">পোশাক সংখ্যা</span>
              <strong className="text-ink tabular-nums">
                {toBnDigits(result.pieces.length)}টি
              </strong>
            </div>
          </div>

          <dl className="grid grid-cols-3 gap-2 sm:gap-3 text-xs sm:text-sm bg-white border border-line rounded-[10px] p-3 sm:p-4">
            <div>
              <dt className="text-xs text-ink-muted">মোট হিসাব</dt>
              <dd className="font-bold text-ink">
                <MoneyText minor={result.totalMinor} />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">পরিশোধিত</dt>
              <dd className="font-semibold text-forest">
                <MoneyText minor={result.paidMinor} />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">বাকি</dt>
              <dd className="font-semibold text-ink">
                <MoneyText minor={result.dueMinor} />
              </dd>
            </div>
          </dl>

          <div className="divide-y divide-line border border-line rounded-[10px] bg-white">
            {result.pieces.map((pc) => (
              <div
                key={pc.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between text-sm gap-2"
              >
                <div className="space-y-0.5">
                  <div className="font-medium text-ink">{pc.productNameBn}</div>
                  <div className="text-xs text-ink-muted">
                    {pc.pieceNo} · {pc.wearerNameBn}
                  </div>
                  <div className="text-xs text-ink-muted">
                    {measurementModeLabelBn(pc.measurementMode)}
                  </div>
                </div>
                <span className="text-forest font-medium whitespace-nowrap">
                  {pieceStatusLabelBn(pc.status)}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => navigate(isSignedInCustomer ? '/account' : '/login?next=/account')}
            className="text-sm text-forest font-medium hover:underline cursor-pointer"
          >
            {isSignedInCustomer
              ? 'আমার অর্ডার ও রসিদ পাতায় যান →'
              : 'পূর্ণ বিবরণ ও রসিদ দেখতে গ্রাহক প্যানেলে প্রবেশ করুন →'}
          </button>
        </section>
      )}

      <DemoNotice />
    </div>
  );
}
