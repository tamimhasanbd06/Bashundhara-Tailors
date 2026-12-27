import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useApp } from '../../state/AppContext';
import { DemoNotice } from '../DesignPrimitives';

/**
 * বসুন্ধরা টেইলার্স — ০৫-চেকআউট / অর্ডার নিশ্চিতকরণ (/confirmation)
 * ক্রম: ০১ ফলাফল → ০২ পরবর্তী কাজ।
 * এখনো ‘পরিশোধিত’ নয় — কেবল ‘অনুরোধ প্রাপ্ত’।
 */
export function ConfirmationPageSection() {
  const { route, session, navigate } = useApp();
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const id = route.params.id ?? '';

  const copyId = async () => {
    if (!id) return;
    setCopyFailed(false);
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
    <div className="max-w-[700px] mx-auto px-4 sm:px-6 lg:px-10 py-16 space-y-6 bt-fade-in">
      <div className="border border-line rounded-[14px] bg-ivory-surface p-8 md:p-10 text-center space-y-5 shadow-[var(--shadow-card)]">
        <div className="space-y-2">
          <p className="text-xs font-medium text-forest">অনুরোধ প্রাপ্ত</p>
          <h1 className="font-display text-3xl font-bold text-ink">
            {id ? 'আপনার অনুরোধ পেয়েছি' : 'কোনো অর্ডার নম্বর পাওয়া যায়নি'}
          </h1>
          <p className="text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
            {id
              ? 'দাম ও তারিখ নিশ্চিত হলে আপনাকে জানানো হবে। এখনো এটি ‘পরিশোধিত’ হিসেবে গণ্য নয়।'
              : 'আপনার আগের অর্ডার খুঁজতে অর্ডার অনুসন্ধান পাতায় যান অথবা নতুন পোশাক বাছুন।'}
          </p>
        </div>

        {id && (
          <div className="space-y-2">
            <div className="inline-flex items-center gap-3 border border-line-strong bg-white px-5 py-3 rounded-[10px]">
              <span className="text-sm text-ink-muted">অর্ডার নম্বর:</span>
              <strong className="text-lg text-ink font-mono">{id}</strong>
              <button
                type="button"
                onClick={() => void copyId()}
                className="text-forest hover:text-forest-hover hover:bg-forest-soft/60 rounded-[8px] cursor-pointer min-h-[44px] min-w-[44px] inline-flex items-center justify-center transition-colors"
                aria-label="অর্ডার নম্বর কপি করুন"
              >
                {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>
            <p aria-live="polite" className="text-xs text-ink-muted min-h-[1rem]">
              {copied
                ? 'অর্ডার নম্বর কপি হয়েছে।'
                : copyFailed
                  ? 'স্বয়ংক্রিয় কপি করা যায়নি; নম্বরটি হাতে লিখে বা সিলেক্ট করে কপি করুন।'
                  : ''}
            </p>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() =>
              navigate(id ? `/track-order?id=${encodeURIComponent(id)}` : '/track-order')
            }
            className="bg-forest hover:bg-forest-hover text-white px-6 min-h-[48px] rounded-[10px] text-sm font-medium cursor-pointer transition-colors"
          >
            অর্ডার দেখুন
          </button>
          {session.role === 'customer' && (
            <button
              type="button"
              onClick={() => navigate('/account')}
              className="border border-line-strong bg-white hover:bg-forest-soft text-ink px-6 min-h-[48px] rounded-[10px] text-sm font-medium cursor-pointer transition-colors"
            >
              আমার অর্ডারসমূহ
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="border border-forest text-forest bg-ivory-surface hover:bg-forest-soft px-6 min-h-[48px] rounded-[10px] text-sm font-medium cursor-pointer transition-colors"
          >
            আরেকটি পোশাক বাছুন
          </button>
        </div>
      </div>

      <DemoNotice />
    </div>
  );
}
