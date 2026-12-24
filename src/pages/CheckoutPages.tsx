import { useEffect, useRef, useState } from 'react';
import { Trash2, Copy, Check } from 'lucide-react';
import {
  formatBdtFromMinor,
  formatDateBn,
  orderStateLabelBn,
  pieceStatusLabelBn,
  toBnDigits,
  todayIsoDhaka,
} from '../domain/format';
import { DeliveryMethod, OrderRecord, QuoteBreakdown } from '../domain/types';
import { tailorService } from '../services';
import { useApp } from '../state/AppContext';

export function CartPage() {
  const { cart, refreshCart, navigate, showToast } = useApp();
  const [quote, setQuote] = useState<QuoteBreakdown | null>(null);

  useEffect(() => {
    tailorService.previewQuote(cart, 'pickup').then(setQuote);
  }, [cart]);

  const handleRemove = async (id: string) => {
    await tailorService.removeFromCart(id);
    await refreshCart();
    showToast('পোশাক ব্যাগ থেকে সরানো হয়েছে');
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-[900px] mx-auto px-4 md:px-6 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-ink mb-3">আপনার ব্যাগ খালি</h1>
        <p className="text-ink-muted mb-6">পছন্দের পোশাক বাছাই করে ব্যাগে যোগ করুন।</p>
        <button
          onClick={() => navigate('/products')}
          className="bg-forest text-white px-6 min-h-[48px] rounded-md font-medium cursor-pointer"
        >
          পোশাক বাছুন
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink mb-6">অর্ডার ব্যাগ</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-4">
          {cart.map((line) => {
            const lineTotal =
              (line.stitchingMinor + (line.fabricSource === 'shop' ? line.fabricMinor : 0) + line.extraFeeMinor) *
              line.qty;
            return (
              <div
                key={line.id}
                className="border border-line rounded-lg bg-ivory-surface p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1 text-sm">
                  <div className="font-semibold text-lg text-ink">{line.productNameBn}</div>
                  <div className="text-ink-muted">
                    কার জন্য: <strong className="text-ink">{line.wearerNameBn}</strong> · সংখ্যা:{' '}
                    {toBnDigits(line.qty)}
                  </div>
                  <div className="text-ink-muted">
                    কাপড়:{' '}
                    {line.fabricSource === 'customer'
                      ? 'নিজের কাপড় (মূল্য শূন্য)'
                      : line.fabricNameBn ?? 'দোকানের কাপড়'}
                  </div>
                  <div className="text-ink-muted">
                    মাপ:{' '}
                    {line.measurementMode === 'shop'
                      ? 'দোকানে মাপ দেওয়া হবে'
                      : line.measurementMode === 'previous'
                      ? 'আগের যাচাইকৃত মাপ'
                      : 'নতুন মাপ যুক্ত'}
                  </div>
                  <div className="text-xs text-ink-muted pt-1">
                    নকশা:{' '}
                    {Object.values(line.design).filter(Boolean).join(' · ') || 'সাধারণ'}
                  </div>
                </div>
                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                  <div className="font-bold text-base text-ink tabular-nums">
                    {formatBdtFromMinor(lineTotal)}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(line.id)}
                    className="inline-flex items-center gap-1 text-sm text-danger hover:underline min-h-[44px] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>সরান</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="border border-line rounded-lg bg-ivory-surface p-6">
          <h2 className="font-display text-xl font-bold text-ink mb-4">সারাংশ</h2>
          {quote && (
            <dl className="space-y-2 text-sm tabular-nums border-b border-line pb-4 mb-4">
              <div className="flex justify-between">
                <dt className="text-ink-muted">সেলাই মজুরি</dt>
                <dd>{formatBdtFromMinor(quote.stitchingMinor)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">কাপড়</dt>
                <dd>{formatBdtFromMinor(quote.fabricMinor)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">অতিরিক্ত কাজ</dt>
                <dd>{formatBdtFromMinor(quote.extrasMinor)}</dd>
              </div>
            </dl>
          )}
          <div className="flex justify-between font-bold text-lg text-ink tabular-nums mb-5">
            <span>মোট (ডেলিভারি ছাড়া)</span>
            <span>{formatBdtFromMinor(quote?.totalMinor ?? 0)}</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full bg-forest hover:bg-forest-hover text-white font-semibold min-h-[48px] rounded-md cursor-pointer"
          >
            চেকআউট
          </button>
        </aside>
      </div>
    </div>
  );
}

export function CheckoutPage() {
  const { cart, session, refreshCart, navigate, showToast } = useApp();
  const [name, setName] = useState(session.role === 'customer' ? session.displayName.replace(' (নমুনা)', '') : '');
  const [mobile, setMobile] = useState(session.customerId === 'C1' ? '01700000001' : session.customerId === 'C2' ? '01700000002' : '');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('pickup');
  const [address, setAddress] = useState('');
  const [requestedDate, setRequestedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [quote, setQuote] = useState<QuoteBreakdown | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const keyRef = useRef(`req-${Date.now()}-${Math.floor(Math.random() * 10000)}`);

  useEffect(() => {
    tailorService.previewQuote(cart, deliveryMethod).then(setQuote);
  }, [cart, deliveryMethod]);

  if (cart.length === 0) {
    return (
      <div className="max-w-[800px] mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-ink mb-2">চেকআউটের জন্য ব্যাগ খালি</h1>
        <button
          onClick={() => navigate('/products')}
          className="mt-4 bg-forest text-white px-5 min-h-[44px] rounded-md cursor-pointer"
        >
          পোশাক বাছুন
        </button>
      </div>
    );
  }

  const handleSubmit = async () => {
    if (submitting) return;
    setError(null);
    if (!confirmed) {
      setError('তথ্য মিলিয়ে দেখে সম্মতির ঘরে টিক দিন।');
      return;
    }
    if (requestedDate < todayIsoDhaka()) {
      setError('অতীতের তারিখ দেওয়া যাবে না।');
      return;
    }
    setSubmitting(true);
    try {
      const order = await tailorService.submitOrderRequest({
        deliveryMethod,
        deliveryAddress: deliveryMethod === 'delivery' ? address : undefined,
        requestedDate,
        customerName: name,
        customerMobile: mobile,
        quoteVersion: quote?.quoteVersion ?? 'Q-1',
        notes,
        idempotencyKey: keyRef.current,
      });
      await refreshCart();
      showToast(`অর্ডার অনুরোধ ${order.id} পাঠানো হয়েছে`);
      navigate(`/confirmation?id=${encodeURIComponent(order.id)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'অনুরোধ পাঠানো যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1000px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink mb-6">চেকআউট ও অর্ডার অনুরোধ</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          <section className="border border-line rounded-lg bg-ivory-surface p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-ink">১. যোগাযোগ ও ডেলিভারি</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-sm">
                <span className="block text-ink-muted mb-1">নাম *</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-line-strong rounded-md px-3 min-h-[44px] bg-white"
                />
              </label>
              <label className="block text-sm">
                <span className="block text-ink-muted mb-1">মোবাইল *</span>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="০১৭xxxxxxxx"
                  className="w-full border border-line-strong rounded-md px-3 min-h-[44px] bg-white tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeliveryMethod('pickup')}
                className={`p-3.5 border rounded-md text-left cursor-pointer ${
                  deliveryMethod === 'pickup' ? 'border-forest bg-forest-soft font-semibold text-forest' : 'border-line bg-white'
                }`}
              >
                <div>দোকান থেকে নেব</div>
                <div className="text-xs font-normal text-ink-muted">ডেলিভারি ফি শূন্য</div>
              </button>
              <button
                type="button"
                onClick={() => setDeliveryMethod('delivery')}
                className={`p-3.5 border rounded-md text-left cursor-pointer ${
                  deliveryMethod === 'delivery' ? 'border-forest bg-forest-soft font-semibold text-forest' : 'border-line bg-white'
                }`}
              >
                <div>বাসায় পাঠান</div>
                <div className="text-xs font-normal text-ink-muted tabular-nums">নমুনা ফি {formatBdtFromMinor(12000)}</div>
              </button>
            </div>

            {deliveryMethod === 'delivery' && (
              <label className="block text-sm">
                <span className="block text-ink-muted mb-1">ডেলিভারি ঠিকানা *</span>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="বাড়ি, সড়ক, এলাকা ও জেলা"
                  className="w-full border border-line-strong rounded-md p-3 bg-white"
                />
              </label>
            )}
          </section>

          <section className="border border-line rounded-lg bg-ivory-surface p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-ink">২. চাহিদার তারিখ</h2>
            <label className="block text-sm max-w-xs">
              <span className="block text-ink-muted mb-1">কবে প্রয়োজন? *</span>
              <input
                type="date"
                min={todayIsoDhaka()}
                value={requestedDate}
                onChange={(e) => setRequestedDate(e.target.value)}
                className="w-full border border-line-strong rounded-md px-3 min-h-[44px] bg-white tabular-nums"
              />
            </label>
            <p className="text-xs text-ink-muted">
              এটি আপনার চাহিদার তারিখ। চূড়ান্ত তারিখ দোকান পর্যালোচনার পর নিশ্চিত করবে।
            </p>
            <label className="block text-sm">
              <span className="block text-ink-muted mb-1">অতিরিক্ত নোট (ঐচ্ছিক)</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full border border-line-strong rounded-md px-3 min-h-[44px] bg-white"
              />
            </label>
          </section>

          <label className="flex items-start gap-3 p-4 border border-line rounded-lg bg-ivory-surface cursor-pointer text-sm">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-1 w-4 h-4 accent-forest"
            />
            <span>
              তথ্য মিলিয়ে দেখেছি। আমি জানি যে এটি একটি ডেমো অর্ডার অনুরোধ এবং দোকান দাম ও তারিখ যাচাই করে নিশ্চিত করবে।
            </span>
          </label>

          {error && (
            <div role="alert" className="p-3 rounded-md bg-danger-soft text-danger text-sm">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="w-full sm:w-auto bg-forest hover:bg-forest-hover disabled:opacity-60 text-white font-semibold px-8 min-h-[48px] rounded-md cursor-pointer"
          >
            {submitting ? 'পাঠানো হচ্ছে...' : 'অর্ডার অনুরোধ পাঠান'}
          </button>
        </div>

        <aside className="border border-line rounded-lg bg-ivory-surface p-6 text-sm tabular-nums">
          <h2 className="font-display text-xl font-bold text-ink mb-4">খরচের বিবরণ</h2>
          {quote && (
            <dl className="space-y-2 border-b border-line pb-4 mb-4">
              <div className="flex justify-between">
                <dt className="text-ink-muted">সেলাই মজুরি</dt>
                <dd>{formatBdtFromMinor(quote.stitchingMinor)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">কাপড়</dt>
                <dd>{formatBdtFromMinor(quote.fabricMinor)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">বাড়তি কাজ</dt>
                <dd>{formatBdtFromMinor(quote.extrasMinor)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">ডেলিভারি</dt>
                <dd>{formatBdtFromMinor(quote.deliveryMinor)}</dd>
              </div>
            </dl>
          )}
          <div className="flex justify-between font-bold text-lg text-ink mb-2">
            <span>মোট</span>
            <span>{formatBdtFromMinor(quote?.totalMinor ?? 0)}</span>
          </div>
          <div className="flex justify-between text-xs text-ink-muted">
            <span>প্রস্তাবিত অগ্রিম (অনুমোদনসাপেক্ষ)</span>
            <span>{formatBdtFromMinor(quote?.suggestedAdvanceMinor ?? 0)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function ConfirmationPage() {
  const { route, navigate } = useApp();
  const [copied, setCopied] = useState(false);
  const id = route.params.id ?? '';

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-[700px] mx-auto px-4 md:px-6 py-16 text-center">
      <div className="border border-line rounded-lg bg-ivory-surface p-8 md:p-10">
        <h1 className="font-display text-3xl font-bold text-ink mb-3">আপনার অনুরোধ পেয়েছি</h1>
        <p className="text-ink-muted mb-6">
          দাম ও তারিখ নিশ্চিত হলে আপনাকে জানানো হবে। এখনো এটি ‘পরিশোধিত’ হিসেবে গণ্য নয়।
        </p>
        {id && (
          <div className="inline-flex items-center gap-3 border border-line-strong bg-white px-5 py-3 rounded-md mb-8">
            <span className="text-sm text-ink-muted">অর্ডার নম্বর:</span>
            <strong className="text-lg text-ink font-mono">{id}</strong>
            <button
              type="button"
              onClick={copyId}
              className="text-forest hover:text-forest-hover cursor-pointer"
              aria-label="অর্ডার নম্বর কপি করুন"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => navigate(`/track-order?id=${encodeURIComponent(id)}`)}
            className="bg-forest text-white px-6 min-h-[48px] rounded-md font-medium cursor-pointer"
          >
            অর্ডার দেখুন
          </button>
          <button
            onClick={() => navigate('/products')}
            className="border border-forest text-forest px-6 min-h-[48px] rounded-md font-medium cursor-pointer"
          >
            আরেকটি পোশাক বাছুন
          </button>
        </div>
      </div>
    </div>
  );
}

export function TrackOrderPage() {
  const { route, navigate } = useApp();
  const [orderId, setOrderId] = useState(route.params.id ?? '');
  const [mobile, setMobile] = useState('');
  const [result, setResult] = useState<OrderRecord | null>(null);
  const [searched, setSearched] = useState(false);

  const handleTrack = async () => {
    setSearched(true);
    const found = await tailorService.trackOrder(orderId, mobile);
    setResult(found);
  };

  return (
    <div className="max-w-[800px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink mb-2">অর্ডার অনুসন্ধান</h1>
      <p className="text-sm text-ink-muted mb-6">
        নমুনা পরীক্ষার জন্য: অর্ডার নম্বর <strong>BT-1001</strong> এবং মোবাইল শেষের ৪ অঙ্ক <strong>0001</strong> (C1 হিসেবে প্রবেশ করলে সরাসরি মিলবে)।
      </p>

      <div className="border border-line rounded-lg bg-ivory-surface p-6 mb-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          type="text"
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          placeholder="অর্ডার নম্বর (যেমন BT-1001)"
          aria-label="অর্ডার নম্বর"
          className="border border-line-strong rounded-md px-3 min-h-[44px] bg-white"
        />
        <input
          type="text"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          placeholder="মোবাইল নম্বরের শেষ ৪ অঙ্ক"
          aria-label="মোবাইল যাচাই"
          className="border border-line-strong rounded-md px-3 min-h-[44px] bg-white tabular-nums"
        />
        <button
          type="button"
          onClick={handleTrack}
          className="bg-forest text-white min-h-[44px] rounded-md font-medium cursor-pointer"
        >
          যাচাই করে দেখুন
        </button>
      </div>

      {searched && !result && (
        <div className="p-6 border border-line rounded-lg bg-ivory-surface text-center text-ink-muted text-sm">
          তথ্য মেলেনি। অন্য গ্রাহকের অর্ডারের তথ্য এখানে দেখানো হয় না।
        </div>
      )}

      {result && (
        <div className="border border-line rounded-lg bg-ivory-surface p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <div className="text-xs text-ink-muted">অর্ডার নম্বর</div>
              <div className="font-bold text-xl text-ink">{result.id}</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-ink-muted">বর্তমান ধাপ</div>
              <div className="font-semibold text-forest">{orderStateLabelBn(result.state)}</div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-ink-muted">সম্ভাব্য তারিখ:</span>{' '}
              <strong>{formatDateBn(result.promisedDate)}</strong>
            </div>
            <div>
              <span className="text-ink-muted">পোশাক সংখ্যা:</span>{' '}
              <strong className="tabular-nums">{toBnDigits(result.pieces.length)}টি</strong>
            </div>
          </div>
          <div className="divide-y divide-line border border-line rounded-md bg-white">
            {result.pieces.map((pc) => (
              <div key={pc.id} className="p-3.5 flex items-center justify-between text-sm gap-3">
                <div>
                  <div className="font-medium text-ink">{pc.productNameBn}</div>
                  <div className="text-xs text-ink-muted">
                    {pc.pieceNo} · {pc.wearerNameBn}
                  </div>
                </div>
                <span className="text-forest font-medium whitespace-nowrap">
                  {pieceStatusLabelBn(pc.status)}
                </span>
              </div>
            ))}
          </div>
          <button
            onClick={() => navigate('/login?next=/account')}
            className="text-sm text-forest font-medium hover:underline cursor-pointer"
          >
            পূর্ণ বিবরণ ও রসিদ দেখতে গ্রাহক প্যানেলে প্রবেশ করুন →
          </button>
        </div>
      )}
    </div>
  );
}
