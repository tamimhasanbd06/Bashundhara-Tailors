import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, RefreshCw, Search } from 'lucide-react';
import { FaqItem } from '../../domain/types';
import { tailorService } from '../../services';
import { Button, DemoNotice } from '../DesignPrimitives';
import {
  FAQ_TOPICS,
  FaqTopicFilter,
  filterFaqs,
  getApprovedMeasurementNoteBn,
} from './infoHelpers';

/**
 * ২-ফ্রন্টএন্ড/০৮-তথ্য-পাতা — প্রশ্নোত্তর (/faq)
 * ডেটা উৎস: tailorService.listFaqs() (নমুনা ডেটা ও Mock/Frappe অ্যাডাপ্টার পোর্ট)।
 */
export function FaqPageSection({ onNavigate }: { onNavigate: (to: string) => void }) {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [topic, setTopic] = useState<FaqTopicFilter>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const loadFaqs = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const items = await tailorService.listFaqs();
      setFaqs(items);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'প্রশ্নোত্তর লোড করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFaqs();
  }, [loadFaqs]);

  const filtered = filterFaqs(faqs, topic, query);
  const hasFilters = topic !== 'all' || query.trim().length > 0;

  return (
    <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold text-forest">সহায়তা কেন্দ্র</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-ink">প্রশ্নোত্তর</h1>
        <p className="text-sm text-ink-muted leading-relaxed">
          {getApprovedMeasurementNoteBn()}
        </p>
      </header>

      {/* অনুসন্ধান ও বিষয়ভিত্তিক ছাঁকনি */}
      <div className="space-y-3">
        <div className="relative">
          <label htmlFor="faq-search" className="sr-only">
            প্রশ্ন খুঁজুন
          </label>
          <Search
            className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="faq-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="প্রশ্ন বা বিষয় লিখুন (যেমন: কাপড়, মাপ, ডেলিভারি)"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-[10px] border border-line bg-ivory-surface text-sm text-ink placeholder:text-ink-subtle"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="প্রশ্নোত্তরের বিষয়">
          {FAQ_TOPICS.map((item) => {
            const active = topic === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => setTopic(item.key)}
                className={`px-4 min-h-[44px] rounded-[10px] border text-sm font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-forest text-white border-forest'
                    : 'bg-ivory-surface text-ink border-line hover:bg-forest-soft'
                }`}
              >
                {item.labelBn}
              </button>
            );
          })}
        </div>
      </div>

      {/* লোডিং অবস্থা */}
      {loading && (
        <div className="space-y-3" aria-busy="true" aria-label="প্রশ্নোত্তর লোড হচ্ছে">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-16 rounded-[12px] border border-line bg-ivory-surface animate-pulse"
            />
          ))}
        </div>
      )}

      {/* ত্রুটি ও পুনঃচেষ্টা */}
      {!loading && errorMsg && (
        <div
          role="alert"
          className="border border-danger/40 bg-ivory-surface rounded-[12px] p-6 space-y-3 text-center"
        >
          <p className="text-sm text-danger font-medium">{errorMsg}</p>
          <Button type="button" variant="secondary" onClick={() => void loadFaqs()}>
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            আবার চেষ্টা করুন
          </Button>
        </div>
      )}

      {/* তালিকা */}
      {!loading && !errorMsg && filtered.length > 0 && (
        <div className="divide-y divide-line border border-line rounded-[12px] bg-ivory-surface overflow-hidden">
          {filtered.map((item) => {
            const open = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const triggerId = `faq-trigger-${item.id}`;
            return (
              <div key={item.id}>
                <button
                  id={triggerId}
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setOpenId(open ? null : item.id)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left min-h-[56px] hover:bg-forest-soft/40 transition-colors cursor-pointer"
                >
                  <div className="space-y-1">
                    <span className="inline-block text-[11px] font-medium text-forest">
                      {item.topicLabelBn}
                    </span>
                    <span className="block font-semibold text-base text-ink leading-snug">
                      {item.questionBn}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-ink-muted shrink-0 transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {open && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="px-5 pb-5 pt-1 text-sm text-ink-muted leading-relaxed"
                  >
                    {item.answerBn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* শূন্য ফলাফল */}
      {!loading && !errorMsg && filtered.length === 0 && (
        <div className="border border-line rounded-[12px] bg-ivory-surface p-8 text-center space-y-3">
          <p className="text-sm text-ink-muted">
            এই ছাঁকনিতে কোনো প্রশ্ন পাওয়া যায়নি।
          </p>
          {hasFilters && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setTopic('all');
                setQuery('');
              }}
            >
              সব প্রশ্ন দেখুন
            </Button>
          )}
        </div>
      )}

      <DemoNotice />

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => onNavigate('/contact')}
          className="text-sm text-forest font-medium hover:underline min-h-[44px] cursor-pointer"
        >
          অন্য কোনো প্রশ্ন থাকলে যোগাযোগ করুন →
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/measurement-guide')}
          className="text-sm text-ink-muted hover:text-ink hover:underline min-h-[44px] cursor-pointer"
        >
          মাপের নিয়ম দেখুন
        </button>
      </div>
    </div>
  );
}
