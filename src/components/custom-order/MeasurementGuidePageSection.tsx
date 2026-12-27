import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { toBnDigits } from '../../domain/format';
import { GarmentCategory, MeasurementTemplate, MeasurementUnit } from '../../domain/types';
import { tailorService } from '../../services';
import { useApp } from '../../state/AppContext';
import { DemoNotice } from '../DesignPrimitives';
import { formatDimensionRangeBn } from './customOrderHelpers';

/**
 * বসুন্ধরা টেইলার্স — ০৪-কাস্টম-অর্ডার / মাপের নির্দেশিকা (/measurement-guide)
 * একক উৎস: মাপের-ছক.json। L05 (বাসায় গিয়ে মাপ) স্থায়ীভাবে বাদ।
 */
export function MeasurementGuidePageSection() {
  const { navigate, setDraft } = useApp();
  const [template, setTemplate] = useState<MeasurementTemplate | null>(null);
  const [garment, setGarment] = useState<GarmentCategory>('panjabi');
  const [unit, setUnit] = useState<MeasurementUnit>('in');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const requestSeq = useRef(0);

  const loadTemplate = useCallback(async (targetGarment: GarmentCategory) => {
    const seq = (requestSeq.current += 1);
    setLoading(true);
    setError(null);
    try {
      const tpl = await tailorService.getMeasurementTemplate(targetGarment);
      if (requestSeq.current !== seq) return;
      setTemplate(tpl);
    } catch {
      if (requestSeq.current !== seq) return;
      setTemplate(null);
      setError('মাপের নির্দেশিকা লোড করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      if (requestSeq.current === seq) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadTemplate(garment);
  }, [garment, loadTemplate]);

  return (
    <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-ink">মাপের গাইড ও নিয়ম</h1>
        <p className="text-sm text-ink-muted max-w-2xl">
          ফিতা সোজা রাখুন এবং মাপের একক (ইঞ্চি বা সেমি) মিলিয়ে নিন। মাপ দেওয়ার দুটি অনুমোদিত পদ্ধতি: অনলাইনে নিজে মাপ দেওয়া (নতুন বা আগের মাপ) অথবা সরাসরি দোকানে এসে মাপ দেওয়া।
        </p>
      </div>

      {/* পোশাকের ধরন ও একক টগল */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="পোশাকের ধরন">
          {(
            [
              { id: 'panjabi', label: 'পাঞ্জাবি' },
              { id: 'jubba', label: 'জুব্বা' },
              { id: 'pajama', label: 'পায়জামা' },
            ] as const
          ).map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={garment === g.id}
              onClick={() => setGarment(g.id)}
              className={`px-4 min-h-[44px] rounded-[10px] border text-sm font-medium cursor-pointer transition-colors ${
                garment === g.id
                  ? 'bg-forest text-white border-forest'
                  : 'bg-ivory-surface text-ink border-line-strong hover:border-forest'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="inline-flex border border-line-strong rounded-[10px] overflow-hidden" role="group" aria-label="মাপের একক">
          <button
            type="button"
            aria-pressed={unit === 'in'}
            onClick={() => setUnit('in')}
            className={`px-4 min-h-[44px] text-sm cursor-pointer ${
              unit === 'in' ? 'bg-forest text-white' : 'bg-white text-ink'
            }`}
          >
            ইঞ্চি
          </button>
          <button
            type="button"
            aria-pressed={unit === 'cm'}
            onClick={() => setUnit('cm')}
            className={`px-4 min-h-[44px] text-sm cursor-pointer ${
              unit === 'cm' ? 'bg-forest text-white' : 'bg-white text-ink'
            }`}
          >
            সেমি
          </button>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="py-10 px-5 text-center border border-danger/40 rounded-[14px] bg-danger-soft space-y-3"
        >
          <p className="text-sm font-medium text-danger">{error}</p>
          <button
            type="button"
            onClick={() => void loadTemplate(garment)}
            className="inline-flex items-center gap-2 bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium cursor-pointer"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
            <span>আবার চেষ্টা করুন</span>
          </button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-forest-soft/50 rounded-[14px] border border-line animate-pulse" />
          ))}
        </div>
      ) : template ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-ink-muted tabular-nums">
            <span>
              {template.labelBn} · মোট {toBnDigits(template.dimensions.length)}টি মাপ
            </span>
            <span>ছক সংস্করণ {toBnDigits(template.version)}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {template.dimensions.map((d) => (
              <article
                key={d.code}
                className="border border-line rounded-[14px] bg-ivory-surface p-5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-semibold text-lg text-ink">{d.labelBn}</h2>
                  <span className="text-xs text-ink-muted">
                    {d.required ? 'আবশ্যক' : 'ঐচ্ছিক'}
                  </span>
                </div>
                <p className="text-sm text-ink-muted leading-relaxed">{d.guideBn}</p>
                <p className="text-xs text-ink-muted tabular-nums">
                  সাধারণ সীমা: {formatDimensionRangeBn(d, unit)}
                </p>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3 pt-2">
        <button
          type="button"
          onClick={() => {
            setDraft((prev) => ({ ...prev, category: garment, measurementMode: 'new' }));
            navigate('/measure');
          }}
          className="bg-forest hover:bg-forest-hover text-white px-6 min-h-[48px] rounded-[10px] text-sm font-medium cursor-pointer"
        >
          অনলাইনে নিজে মাপ দিন
        </button>
        <button
          type="button"
          onClick={() => {
            setDraft((prev) => ({ ...prev, category: garment, measurementMode: 'shop' }));
            navigate('/measure?mode=shop');
          }}
          className="border border-forest text-forest bg-ivory-surface hover:bg-forest-soft px-6 min-h-[48px] rounded-[10px] text-sm font-medium cursor-pointer"
        >
          দোকানে এসে মাপ দেব
        </button>
      </div>

      <DemoNotice />
    </div>
  );
}
