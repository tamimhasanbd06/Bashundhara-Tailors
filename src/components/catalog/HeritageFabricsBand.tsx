'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Globe, Scissors } from 'lucide-react';
import type { CtFabric, CtFabricCountry, CtFabricVariant } from '../../domain/commerce';
import { toBnDigits } from '../../domain/format';
import { formatMoneyLocale, t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';

interface HeritageFabricItem extends CtFabric {
  variants: CtFabricVariant[];
}

export function HeritageFabricsBand() {
  const { locale, navigate } = useApp();
  const [countries, setCountries] = useState<CtFabricCountry[]>([]);
  const [fabrics, setFabrics] = useState<HeritageFabricItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/commerce/custom-tailoring', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { countries?: CtFabricCountry[]; fabrics?: HeritageFabricItem[] } | null) => {
        if (!active || !data) return;
        setCountries(data.countries ?? []);
        setFabrics(data.fabrics ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!loaded || fabrics.length === 0) return null;

  const fmtNum = (val: number) => (locale === 'en' ? String(val) : toBnDigits(val));
  const countryMap = new Map(countries.map((c) => [c.id, c]));

  return (
    <section
      aria-label={t(locale, 'কাস্টম টেইলারিং হেরিটেজ কাপড়', 'Custom Tailoring Heritage Fabrics')}
      className="space-y-5 pt-4 border-t border-line"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-gold-dark">
            {t(locale, 'কাস্টম টেইলারিং সংগ্রহ • ১০টি হেরিটেজ কাপড়', 'Custom Tailoring Collection · 10 Heritage Fabrics')}
          </p>
          <h2 className="font-display text-2xl font-bold text-ink">
            {t(locale, 'উৎস দেশভিত্তিক কাপড়ের বিবরণ দেখুন', 'Explore Fabrics by Country of Origin')}
          </h2>
        </div>
        <Link
          href="/custom-tailoring"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline whitespace-nowrap shrink-0"
        >
          <Scissors className="w-4 h-4" aria-hidden="true" />
          <span>{t(locale, '৭-ধাপে কাস্টম টেইলারিং', '7-Step Custom Tailoring')}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
        {fabrics.map((fab) => {
          const country = countryMap.get(fab.country_id);
          const slug = fab.id.toLowerCase();
          const firstVar = fab.variants[0];
          const customizeHref = `/custom-tailoring?country=${encodeURIComponent(fab.country_id)}&fabric=${encodeURIComponent(fab.id)}${firstVar ? `&color=${encodeURIComponent(firstVar.id)}` : ''}&step=3`;

          return (
            <article
              key={fab.id}
              className="group bt-card-hover border border-line rounded-[14px] overflow-hidden bg-ivory-surface flex flex-col"
            >
              <Link href={`/fabrics/${slug}`} className="block relative aspect-[4/3] overflow-hidden bg-sand/35">
                <img
                  src={fab.image_url}
                  alt={locale === 'en' ? fab.name_en : fab.name_bn}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="bt-img-zoom w-full h-full object-cover"
                />
              </Link>

              <div className="p-3.5 sm:p-4 flex flex-col flex-1 gap-2">
                <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                  <span className="font-mono">{fab.code}</span>
                  {country && (
                    <span className="inline-flex items-center gap-1 truncate">
                      <Globe className="w-3 h-3 text-gold-dark shrink-0" aria-hidden="true" />
                      <span className="truncate">{locale === 'en' ? country.name_en : country.name_bn}</span>
                    </span>
                  )}
                </div>

                <Link href={`/fabrics/${slug}`} className="hover:text-forest transition-colors">
                  <h3 className="font-semibold text-sm sm:text-base text-ink leading-snug">
                    {locale === 'en' ? fab.name_en : fab.name_bn}
                  </h3>
                </Link>

                <p className="text-xs text-ink-muted tabular-nums">
                  {fmtNum(fab.gsm)} GSM · {fmtNum(fab.width_in)} {t(locale, 'ইঞ্চি', 'in')} ·{' '}
                  {fmtNum(fab.stock_yards)} {t(locale, 'গজ', 'yd')}
                </p>

                {fab.variants.length > 0 && (
                  <div className="flex items-center gap-1.5" aria-label={t(locale, 'উপলব্ধ শেড', 'Available shades')}>
                    {fab.variants.map((v) => (
                      <span
                        key={v.id}
                        title={locale === 'en' ? v.color_name_en : v.color_name_bn}
                        className="w-4 h-4 rounded-full border border-line-strong inline-block shrink-0"
                        style={{ backgroundColor: v.hex }}
                      />
                    ))}
                  </div>
                )}

                <div className="mt-auto pt-2 flex flex-col gap-2">
                  <p className="text-sm sm:text-base font-bold text-forest tabular-nums">
                    {formatMoneyLocale(fab.price_per_unit_bdt, locale)}
                    <span className="text-xs font-normal text-ink-muted">
                      {' '}/ {t(locale, 'গজ', 'yd')}
                    </span>
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href={`/fabrics/${slug}`}
                      className="min-h-[40px] px-2 rounded-[9px] border border-line hover:border-forest bg-ivory text-ink text-xs font-semibold inline-flex items-center justify-center whitespace-nowrap transition-colors"
                    >
                      {t(locale, 'বিস্তারিত', 'Details')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => navigate(customizeHref)}
                      className="min-h-[40px] px-2 rounded-[9px] bg-forest hover:bg-forest-hover text-ivory text-xs font-semibold inline-flex items-center justify-center whitespace-nowrap cursor-pointer transition-colors"
                    >
                      {t(locale, 'বানান', 'Customize')}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
