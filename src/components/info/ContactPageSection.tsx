import { MapPin, Phone, Clock, Info } from 'lucide-react';
import { BRAND_DIRECTORY, toTelHref } from '../../data/brandDirectory';
import { SiteInfo } from '../../domain/types';
import { Button, DemoNotice } from '../DesignPrimitives';
import {
  getApprovedMeasurementNoteBn,
  getUniqueHotlines,
  getVisibleSiteContactRows,
} from './infoHelpers';

/**
 * ২-ফ্রন্টএন্ড/০৮-তথ্য-পাতা — যোগাযোগ (/contact)
 * অনুমোদিত শাখা ও হটলাইন তালিকা BRAND_DIRECTORY থেকে; J06 মাল্টি-ব্রাঞ্চ গুদাম/ক্যাশ চালু নয়।
 */
export function ContactPageSection({
  site,
  onNavigate,
}: {
  site: SiteInfo | null;
  onNavigate: (to: string) => void;
}) {
  const siteRows = getVisibleSiteContactRows(site);
  const hotlines = getUniqueHotlines(BRAND_DIRECTORY.branches);

  return (
    <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold text-forest">যোগাযোগ ও এলাকা পরিচিতি</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-ink">যোগাযোগ</h1>
        <p className="text-sm md:text-base text-ink-muted leading-relaxed">
          {BRAND_DIRECTORY.primaryNameBn} ({BRAND_DIRECTORY.englishName}) — {BRAND_DIRECTORY.tailoringScopeBn}।
        </p>
        <div className="border border-line rounded-[12px] bg-ivory-surface p-4 text-sm space-y-1.5 mt-3">
          <p className="text-ink">
            <span className="font-semibold">এলাকা:</span> {BRAND_DIRECTORY.verifiedAreaBn}
          </p>
          <p className="text-xs text-ink-muted">{BRAND_DIRECTORY.formerOwnerNoteBn}।</p>
          <p className="text-xs text-ink-muted">
            {BRAND_DIRECTORY.facebookPageNoteBn}:{' '}
            <a
              href={BRAND_DIRECTORY.facebookPageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-forest hover:underline font-medium tabular-nums break-all"
            >
              facebook.com/profile.php?id={BRAND_DIRECTORY.facebookPageId}
            </a>
          </p>
          <p className="text-xs text-ink-muted">{BRAND_DIRECTORY.verificationWarningBn}</p>
        </div>
      </header>

      {/* তালিকাভুক্ত শাখাসমূহ ও হটলাইন (যাচাইসাপেক্ষ) */}
      <section aria-labelledby="branches-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="branches-heading" className="font-display text-xl font-bold text-ink">
            তালিকাভুক্ত শাখা ও হটলাইন (যাচাইসাপেক্ষ)
          </h2>
          <span className="text-xs text-ink-muted">অজানা WhatsApp/ইমেইল: যোগাযোগ/যাচাইসাপেক্ষ</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {BRAND_DIRECTORY.branches.map((branch) => (
            <article
              key={branch.id}
              className="border border-line rounded-[12px] bg-ivory-surface p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-forest shrink-0 mt-1" aria-hidden="true" />
                  <h3 className="font-semibold text-base text-ink leading-snug">{branch.labelBn}</h3>
                </div>
                <p className="text-sm text-ink-muted leading-relaxed">{branch.addressBn}</p>
              </div>

              <div className="space-y-2 pt-2 border-t border-line">
                <p className="text-xs font-medium text-ink-muted flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                  হটলাইন
                </p>
                <div className="flex flex-wrap gap-2">
                  {branch.hotlinesBn.map((phone) => (
                    <a
                      key={phone}
                      href={toTelHref(phone)}
                      className="inline-flex items-center justify-center min-h-[44px] px-3.5 rounded-[10px] border border-forest text-forest text-sm font-medium tabular-nums hover:bg-forest-soft transition-colors whitespace-nowrap"
                    >
                      {phone}
                    </a>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="flex items-start gap-2 rounded-[10px] border border-line bg-ivory-surface p-4 text-xs text-ink-muted leading-relaxed">
          <Info className="w-4 h-4 text-forest shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            এখানে প্রদর্শিত শাখা ও হটলাইন কেবল যোগাযোগ ও পরিচিতির জন্য। {getApprovedMeasurementNoteBn()}
          </p>
        </div>
      </section>

      {/* সাইট কনফিগ থেকে প্রাপ্ত সময় ও সাধারণ তথ্য */}
      <section aria-labelledby="hours-heading" className="space-y-3">
        <h2 id="hours-heading" className="font-display text-xl font-bold text-ink flex items-center gap-2">
          <Clock className="w-5 h-5 text-forest" aria-hidden="true" />
          সময়সূচি ও সাধারণ তথ্য
        </h2>
        <div className="border border-line rounded-[12px] bg-ivory-surface divide-y divide-line text-sm">
          {siteRows.map((row) => (
            <div
              key={row.key}
              className="p-4 md:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4"
            >
              <span className="text-ink-muted">{row.labelBn}</span>
              {row.href && row.verified ? (
                <a
                  href={row.href}
                  className="font-medium text-forest hover:underline tabular-nums break-all"
                >
                  {row.valueBn}
                </a>
              ) : (
                <span className={row.verified ? 'font-medium text-ink' : 'text-ink-muted'}>
                  {row.valueBn}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* দ্রুত হটলাইন কল বাটনসমূহ */}
      {hotlines.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-ink">দ্রুত কল করুন</h2>
          <div className="flex flex-wrap gap-3">
            {hotlines.map((line) => (
              <a
                key={line.href}
                href={line.href}
                className="inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-hover text-white px-5 min-h-[44px] rounded-[10px] text-sm font-medium tabular-nums transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                {line.phoneBn}
              </a>
            ))}
          </div>
        </section>
      )}

      <DemoNotice />

      <div className="flex flex-wrap gap-3 pt-1">
        <Button type="button" variant="secondary" onClick={() => onNavigate('/faq')}>
          প্রশ্নোত্তর দেখুন
        </Button>
        <Button type="button" variant="secondary" onClick={() => onNavigate('/measurement-guide')}>
          মাপের নিয়ম
        </Button>
        <Button type="button" variant="secondary" onClick={() => onNavigate('/track-order')}>
          অর্ডার অনুসন্ধান
        </Button>
      </div>
    </div>
  );
}
