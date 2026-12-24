import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FaqItem, PolicyDoc } from '../domain/types';
import { tailorService } from '../services';
import { useApp } from '../state/AppContext';

export function AboutPage() {
  const { navigate } = useApp();
  return (
    <div className="max-w-[900px] mx-auto px-4 md:px-6 py-10 space-y-6">
      <h1 className="font-display text-3xl font-bold text-ink">বসুন্ধরা টেইলার্স</h1>
      <p className="text-lg text-ink-muted">
        পছন্দের পোশাক, কাপড় ও মাপ একসঙ্গে বেছে নিন। একই প্রতিষ্ঠানের অনলাইন ও কাউন্টার অর্ডার একটি পরিষ্কার খাতায় সংরক্ষিত থাকে।
      </p>
      <div className="border border-line rounded-lg bg-ivory-surface p-6 text-sm text-ink-muted">
        দোকানের বিস্তারিত ইতিহাস, অভিজ্ঞতা ও অনুমোদিত ছবিসমূহ মালিকের চূড়ান্ত অনুমোদনের পর এখানে প্রকাশ করা হবে।
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => navigate('/pricing')}
          className="bg-forest text-white px-5 min-h-[44px] rounded-md text-sm font-medium cursor-pointer"
        >
          সেলাইয়ের মজুরি দেখুন
        </button>
        <button
          onClick={() => navigate('/contact')}
          className="border border-forest text-forest px-5 min-h-[44px] rounded-md text-sm font-medium cursor-pointer"
        >
          যোগাযোগ করুন
        </button>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { site } = useApp();
  return (
    <div className="max-w-[900px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink mb-6">যোগাযোগ</h1>
      <div className="border border-line rounded-lg bg-ivory-surface divide-y divide-line text-sm">
        <div className="p-5 flex justify-between gap-4">
          <span className="text-ink-muted">ঠিকানা</span>
          <span className="font-medium text-ink">{site?.address ?? 'তথ্য নিশ্চিত করা হচ্ছে'}</span>
        </div>
        <div className="p-5 flex justify-between gap-4">
          <span className="text-ink-muted">খোলা থাকার সময়</span>
          <span className="font-medium text-ink">{site?.hours ?? 'তথ্য নিশ্চিত করা হচ্ছে'}</span>
        </div>
        <div className="p-5 flex justify-between gap-4">
          <span className="text-ink-muted">সাপ্তাহিক বন্ধ</span>
          <span className="font-medium text-ink">{site?.weeklyOff ?? 'তথ্য নিশ্চিত করা হচ্ছে'}</span>
        </div>
        <div className="p-5 flex justify-between gap-4">
          <span className="text-ink-muted">ফোন নম্বর</span>
          <span className="font-medium text-ink">
            {site?.phone ?? 'যাচাইয়ের পর প্রকাশ করা হবে'}
          </span>
        </div>
      </div>
      {site?.phone && (
        <a
          href={`tel:${site.phone}`}
          className="inline-block mt-6 bg-forest text-white px-6 min-h-[44px] leading-[44px] rounded-md text-sm font-medium"
        >
          ফোন করুন
        </a>
      )}
    </div>
  );
}

export function FaqPage() {
  const { navigate } = useApp();
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [topic, setTopic] = useState<string>('all');
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    tailorService.listFaqs().then(setFaqs);
  }, []);

  const filtered = topic === 'all' ? faqs : faqs.filter((f) => f.topic === topic);

  return (
    <div className="max-w-[900px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-ink mb-4">প্রশ্নোত্তর</h1>
      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { k: 'all', l: 'সব' },
          { k: 'measurement', l: 'মাপ' },
          { k: 'pricing', l: 'মূল্য' },
          { k: 'order', l: 'অর্ডার' },
          { k: 'delivery', l: 'ডেলিভারি' },
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => setTopic(t.k)}
            className={`px-4 min-h-[40px] rounded-md border text-sm cursor-pointer ${
              topic === t.k ? 'bg-forest text-white border-forest' : 'bg-ivory-surface text-ink border-line-strong'
            }`}
          >
            {t.l}
          </button>
        ))}
      </div>
      <div className="divide-y divide-line border border-line rounded-lg bg-ivory-surface mb-6">
        {filtered.map((item) => {
          const open = openId === item.id;
          return (
            <div key={item.id}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : item.id)}
                className="w-full px-5 py-4 flex items-center justify-between text-left min-h-[52px] cursor-pointer"
              >
                <span className="font-semibold text-base text-ink">{item.questionBn}</span>
                <ChevronDown className={`w-5 h-5 text-ink-muted shrink-0 ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && <div className="px-5 pb-4 text-sm text-ink-muted">{item.answerBn}</div>}
            </div>
          );
        })}
      </div>
      <button
        onClick={() => navigate('/contact')}
        className="text-sm text-forest font-medium hover:underline cursor-pointer"
      >
        অন্য কোনো প্রশ্ন থাকলে যোগাযোগ করুন →
      </button>
    </div>
  );
}

export function PolicyPage({ slug }: { slug: PolicyDoc['slug'] }) {
  const [doc, setDoc] = useState<PolicyDoc | null>(null);

  useEffect(() => {
    tailorService.getPolicy(slug).then(setDoc);
  }, [slug]);

  if (!doc) return <div className="max-w-[900px] mx-auto px-4 py-16 text-ink-muted">লোড হচ্ছে...</div>;

  return (
    <div className="max-w-[900px] mx-auto px-4 md:px-6 py-10 space-y-6">
      <div className="border border-line bg-warn-soft text-warn p-3 rounded-md text-xs">
        {doc.effectiveDate}
      </div>
      <h1 className="font-display text-3xl font-bold text-ink">{doc.titleBn}</h1>
      <div className="space-y-5">
        {doc.sections.map((s) => (
          <section key={s.headingBn} className="border border-line rounded-lg bg-ivory-surface p-6">
            <h2 className="font-semibold text-lg text-ink mb-2">{s.headingBn}</h2>
            <p className="text-sm text-ink-muted leading-relaxed">{s.bodyBn}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
