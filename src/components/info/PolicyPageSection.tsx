import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { BRAND_DIRECTORY } from '../../data/brandDirectory';
import { PolicyDoc } from '../../domain/types';
import { tailorService } from '../../services';
import { Button, DemoNotice } from '../DesignPrimitives';
import { POLICY_NAV_LINKS } from './infoHelpers';

/**
 * ২-ফ্রন্টএন্ড/০৮-তথ্য-পাতা — নীতিমালা (/privacy-policy, /terms, /return-policy)
 * সব নীতিমালা বর্তমানে খসড়া; মালিকের অনুমোদনের আগে চূড়ান্ত প্রতিশ্রুতি নয়।
 */
export function PolicyPageSection({
  slug,
  onNavigate,
}: {
  slug: PolicyDoc['slug'];
  onNavigate: (to: string) => void;
}) {
  const [doc, setDoc] = useState<PolicyDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadPolicy = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const next = await tailorService.getPolicy(slug);
      setDoc(next);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'নীতিমালা লোড করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadPolicy();
  }, [loadPolicy]);

  return (
    <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-6">
      {/* নীতিমালা পরিবর্তন বার */}
      <nav
        aria-label="নীতিমালা তালিকা"
        className="flex flex-wrap gap-2 border-b border-line pb-4"
      >
        {POLICY_NAV_LINKS.map((link) => {
          const active = link.slug === slug;
          return (
            <button
              key={link.slug}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onNavigate(link.path)}
              className={`px-4 min-h-[44px] rounded-[10px] border text-sm font-medium cursor-pointer transition-colors ${
                active
                  ? 'bg-forest text-white border-forest'
                  : 'bg-ivory-surface text-ink border-line hover:bg-forest-soft'
              }`}
            >
              {link.labelBn}
            </button>
          );
        })}
      </nav>

      {/* লোডিং */}
      {loading && (
        <div className="space-y-4" aria-busy="true" aria-label="নীতিমালা লোড হচ্ছে">
          <div className="h-10 w-2/3 rounded-[10px] bg-ivory-surface border border-line animate-pulse" />
          <div className="h-28 rounded-[12px] bg-ivory-surface border border-line animate-pulse" />
          <div className="h-28 rounded-[12px] bg-ivory-surface border border-line animate-pulse" />
        </div>
      )}

      {/* ত্রুটি */}
      {!loading && errorMsg && (
        <div
          role="alert"
          className="border border-danger/40 bg-ivory-surface rounded-[12px] p-6 space-y-3 text-center"
        >
          <p className="text-sm text-danger font-medium">{errorMsg}</p>
          <Button type="button" variant="secondary" onClick={() => void loadPolicy()}>
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            আবার চেষ্টা করুন
          </Button>
        </div>
      )}

      {/* পাওয়া যায়নি */}
      {!loading && !errorMsg && !doc && (
        <div className="border border-line rounded-[12px] bg-ivory-surface p-8 text-center space-y-3">
          <h1 className="font-display text-2xl font-bold text-ink">নীতিমালা পাওয়া যায়নি</h1>
          <p className="text-sm text-ink-muted">অনুরোধকৃত নীতিমালাটি বর্তমানে উপলব্ধ নেই।</p>
          <Button type="button" variant="secondary" onClick={() => onNavigate('/contact')}>
            যোগাযোগ পাতায় যান
          </Button>
        </div>
      )}

      {/* নীতিমালা মূল অংশ */}
      {!loading && !errorMsg && doc && (
        <article className="space-y-6">
          <div className="border border-line bg-warn-soft text-warn px-4 py-3 rounded-[10px] text-xs font-medium">
            {doc.effectiveDate}
          </div>

          <header className="space-y-2">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-ink">
              {doc.titleBn}
            </h1>
            <p className="text-xs text-ink-muted">
              অবস্থা: {doc.status === 'draft' ? 'খসড়া (অনুমোদনসাপেক্ষ)' : 'প্রকাশিত'}
            </p>
          </header>

          <div className="space-y-4">
            {doc.sections.map((section) => (
              <section
                key={section.headingBn}
                className="border border-line rounded-[12px] bg-ivory-surface p-6 space-y-2"
              >
                <h2 className="font-semibold text-lg text-ink">{section.headingBn}</h2>
                <p className="text-sm text-ink-muted leading-relaxed">{section.bodyBn}</p>
              </section>
            ))}

            {slug === 'return-policy' && (
              <section className="border border-line rounded-[12px] bg-ivory-surface p-6 space-y-2">
                <h2 className="font-semibold text-lg text-ink">অল্টারেশন সম্পর্কিত নোট</h2>
                <p className="text-sm text-ink-muted leading-relaxed">
                  {BRAND_DIRECTORY.alterationPolicyNoteBn}
                </p>
              </section>
            )}
          </div>
        </article>
      )}

      <DemoNotice />

      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="secondary" onClick={() => onNavigate('/contact')}>
          যোগাযোগ করুন
        </Button>
        <Button type="button" variant="secondary" onClick={() => onNavigate('/faq')}>
          প্রশ্নোত্তর দেখুন
        </Button>
      </div>
    </div>
  );
}
