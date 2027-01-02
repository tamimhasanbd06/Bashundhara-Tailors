import { BRAND_DIRECTORY, toTelHref } from '../../data/brandDirectory';
import { SiteInfo } from '../../domain/types';
import { AppLocale, getDictText, t } from '../../services/i18n';
import { BrandLogo } from './BrandLogo';
import { getVisibleFooterContacts } from './shellHelpers';

/**
 * উপাদান ০৪ • ফুটার
 * কালো পটভূমিতে চার কলাম, ফোনে ভাঁজ। আইভরি প্যানেলে লোগো ১১২ পিক্সেল।
 * অনুপস্থিত ফোন, ইমেইল, ঠিকানা ও সোশ্যাল লিংক লুকানো থাকবে।
 */
export function SiteFooter({
  site,
  locale = 'bn',
  onNavigate,
}: {
  site: SiteInfo | null;
  locale?: AppLocale;
  onNavigate: (to: string) => void;
}) {
  const brandName =
    locale === 'en' ? BRAND_DIRECTORY.englishName : site?.brandName ?? 'বসুন্ধরা টেইলার্স';
  const contacts = getVisibleFooterContacts(site);
  const hasContactDetails = Boolean(
    contacts.address || contacts.phone || contacts.email || contacts.hours,
  );

  return (
    <footer className="bg-midnight-forest text-ivory border-t border-gold/45 no-print overflow-x-clip">
      {/* মোবাইল অ্যাপ-স্টাইল সংক্ষিপ্ত ফুটার (< 768px) */}
      <div className="md:hidden px-4 pt-6 pb-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              aria-label={`${brandName} — ${t(locale, 'হোমপেইজ', 'Homepage')}`}
              className="inline-flex items-center py-1 cursor-pointer focus-visible:outline-gold-light rounded-[8px]"
            >
              <BrandLogo width={108} tone="light" brandName={brandName} />
            </button>
            <p className="text-[12.5px] text-ivory/80 leading-relaxed">
              {locale === 'en'
                ? 'Tailored to your fit and style.'
                : site?.tagline ?? 'আপনার মাপে, আপনার পছন্দে'}
            </p>
          </div>
        </div>

        <div className="border-t border-white/12 divide-y divide-white/12">
          <details className="bt-footer-disclosure">
            <summary className="min-h-[46px] py-2.5 flex items-center justify-between text-[13.5px] font-semibold text-gold-light cursor-pointer">
              <span>{t(locale, 'কেনাকাটা ও সেবা', 'Shop & Services')}</span>
              <span className="bt-footer-chevron text-ivory/70 transition-transform duration-200 text-xs" aria-hidden="true">▾</span>
            </summary>
            <div className="pb-3 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px] text-ivory/85">
              <button type="button" onClick={() => onNavigate('/readymade')} className="text-left min-h-[40px] cursor-pointer">{t(locale, 'রেডিমেড', 'Readymade')}</button>
              <button type="button" onClick={() => onNavigate('/custom-tailoring')} className="text-left min-h-[40px] cursor-pointer">{t(locale, 'কাস্টম টেইলারিং', 'Custom Tailoring')}</button>
              <button type="button" onClick={() => onNavigate('/fabrics')} className="text-left min-h-[40px] cursor-pointer">{t(locale, 'কাপড়ের সংগ্রহ', 'Fabrics')}</button>
              <button type="button" onClick={() => onNavigate('/products')} className="text-left min-h-[40px] cursor-pointer">{t(locale, 'সকল পোশাক', 'All Garments')}</button>
              <button type="button" onClick={() => onNavigate('/pricing')} className="text-left min-h-[40px] cursor-pointer">{t(locale, 'মজুরির তালিকা', 'Pricing')}</button>
              <button type="button" onClick={() => onNavigate('/about')} className="text-left min-h-[40px] cursor-pointer">{getDictText('nav', 'about', locale)}</button>
            </div>
          </details>

          <details className="bt-footer-disclosure">
            <summary className="min-h-[46px] py-2.5 flex items-center justify-between text-[13.5px] font-semibold text-gold-light cursor-pointer">
              <span>{getDictText('headings', 'support', locale)}</span>
              <span className="bt-footer-chevron text-ivory/70 transition-transform duration-200 text-xs" aria-hidden="true">▾</span>
            </summary>
            <div className="pb-3 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px] text-ivory/85">
              <button type="button" onClick={() => onNavigate('/measurement-guide')} className="text-left min-h-[40px] cursor-pointer">{getDictText('nav', 'measurementGuide', locale)}</button>
              <button type="button" onClick={() => onNavigate('/track-order')} className="text-left min-h-[40px] cursor-pointer">{getDictText('nav', 'trackOrder', locale)}</button>
              <button type="button" onClick={() => onNavigate('/faq')} className="text-left min-h-[40px] cursor-pointer">{getDictText('nav', 'faq', locale)}</button>
              <button type="button" onClick={() => onNavigate('/contact')} className="text-left min-h-[40px] cursor-pointer">{getDictText('nav', 'contact', locale)}</button>
              <button type="button" onClick={() => onNavigate('/install')} className="text-left min-h-[40px] text-gold-light cursor-pointer">{t(locale, 'অ্যাপ ইনস্টল', 'Install App')}</button>
            </div>
          </details>

          <details className="bt-footer-disclosure">
            <summary className="min-h-[46px] py-2.5 flex items-center justify-between text-[13.5px] font-semibold text-gold-light cursor-pointer">
              <span>{getDictText('headings', 'policies', locale)}</span>
              <span className="bt-footer-chevron text-ivory/70 transition-transform duration-200 text-xs" aria-hidden="true">▾</span>
            </summary>
            <div className="pb-3 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px] text-ivory/85">
              <button type="button" onClick={() => onNavigate('/privacy-policy')} className="text-left min-h-[40px] cursor-pointer">{getDictText('nav', 'privacy', locale)}</button>
              <button type="button" onClick={() => onNavigate('/terms')} className="text-left min-h-[40px] cursor-pointer">{getDictText('nav', 'terms', locale)}</button>
              <button type="button" onClick={() => onNavigate('/return-policy')} className="text-left min-h-[40px] cursor-pointer">{getDictText('nav', 'returns', locale)}</button>
            </div>
          </details>

          <details className="bt-footer-disclosure">
            <summary className="min-h-[46px] py-2.5 flex items-center justify-between text-[13.5px] font-semibold text-gold-light cursor-pointer">
              <span>{t(locale, 'শাখা ও হটলাইন', 'Branches & Hotlines')}</span>
              <span className="bt-footer-chevron text-ivory/70 transition-transform duration-200 text-xs" aria-hidden="true">▾</span>
            </summary>
            <div className="pb-3 space-y-2.5 text-[12px]">
              {BRAND_DIRECTORY.branches.map((branch) => (
                <div key={branch.id} className="border border-white/15 rounded-[10px] p-3 bg-white/[0.03] space-y-1">
                  <p className="font-semibold text-ivory">{branch.labelBn}</p>
                  <p className="text-ivory/80 leading-relaxed">{branch.addressBn}</p>
                  <p className="text-gold-light tabular-nums flex flex-wrap gap-x-2">
                    {branch.hotlinesBn.map((phone) => (
                      <a key={phone} href={toTelHref(phone)} className="hover:underline min-h-[34px] inline-flex items-center">
                        {phone}
                      </a>
                    ))}
                  </p>
                </div>
              ))}
              <a
                href={BRAND_DIRECTORY.facebookPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-gold-light hover:underline tabular-nums pt-1"
              >
                Facebook ID {BRAND_DIRECTORY.facebookPageId}
              </a>
            </div>
          </details>
        </div>

        <p className="text-[11px] text-ivory/65 leading-relaxed pt-1">
          {brandName} · {t(locale, BRAND_DIRECTORY.verifiedAreaBn, 'Madani Nagar, Ward 3, Siddhirganj, Narayanganj')}
        </p>
      </div>

      {/* ডেস্কটপ ও ট্যাবলেট (>= 768px) — অপরিবর্তিত মূল ৪-কলাম ফুটার */}
      <div className="hidden md:grid max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-14 md:py-16 grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 lg:gap-10">
        {/* কলাম ১: আইভরি প্যানেলে ১১২ পিক্সেল লোগো ও সংক্ষিপ্ত পরিচয় */}
        <div className="space-y-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            aria-label={`${brandName} — ${t(locale, 'হোমপেইজ', 'Homepage')}`}
            className="inline-flex items-center py-1 cursor-pointer focus-visible:outline-gold-light rounded-[8px]"
          >
            <BrandLogo width={124} tone="light" brandName={brandName} />
          </button>
          <p className="text-sm text-ivory/85 leading-relaxed">
            {locale === 'en'
              ? 'Tailored to your fit and style — from fabric selection through final delivery.'
              : `${site?.tagline ?? 'আপনার মাপে, আপনার পছন্দে'}। কাপড় ও নকশা বাছাই থেকে শুরু করে ডেলিভারি পর্যন্ত সব হিসাব এক জায়গায়।`}
          </p>
          {hasContactDetails && (
            <div className="pt-1 space-y-1 text-xs text-ivory/75">
              {contacts.address && <p>{contacts.address}</p>}
              {contacts.hours && <p>{contacts.hours}</p>}
              {contacts.phone && <p className="tabular-nums">{contacts.phone}</p>}
              {contacts.email && <p>{contacts.email}</p>}
            </div>
          )}
        </div>

        {/* কলাম ২: দোকান */}
        <div>
          <h3 className="text-sm font-semibold text-gold-light mb-3">{brandName}</h3>
          <ul className="space-y-1 text-sm text-ivory/85">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/about')}
                className="hover:underline inline-flex items-center min-h-[44px] md:min-h-[34px] text-left cursor-pointer"
              >
                {getDictText('nav', 'about', locale)}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/products')}
                className="hover:underline inline-flex items-center min-h-[44px] md:min-h-[34px] text-left cursor-pointer"
              >
                {t(locale, 'সকল পোশাক', 'All Garments')}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/fabrics')}
                className="hover:underline inline-flex items-center min-h-[44px] md:min-h-[34px] text-left cursor-pointer"
              >
                {t(locale, 'কাপড়ের সংগ্রহ', 'Fabric Collection')}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/readymade')}
                className="hover:underline inline-flex items-center min-h-[44px] md:min-h-[34px] text-left cursor-pointer"
              >
                {t(locale, 'রেডিমেড পোশাক', 'Readymade Dress')}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/custom-tailoring')}
                className="hover:underline inline-flex items-center min-h-[44px] md:min-h-[34px] text-left cursor-pointer"
              >
                {t(locale, 'কাস্টম টেইলারিং (৭ ধাপ)', 'Custom Tailoring')}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/custom-order')}
                className="hover:underline inline-flex items-center min-h-[44px] md:min-h-[34px] text-left cursor-pointer"
              >
                {getDictText('nav', 'customOrder', locale)}
              </button>
            </li>
          </ul>
        </div>

        {/* কলাম ৩: সহায়তা */}
        <div>
          <h3 className="text-sm font-semibold text-gold-light mb-3">
            {getDictText('headings', 'support', locale)}
          </h3>
          <ul className="space-y-1 text-sm text-ivory/85">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/measurement-guide')}
                className="hover:underline inline-flex items-center min-h-[44px] md:min-h-[34px] text-left cursor-pointer"
              >
                {getDictText('nav', 'measurementGuide', locale)}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/track-order')}
                className="hover:underline inline-flex items-center min-h-[44px] md:min-h-[34px] text-left cursor-pointer"
              >
                {getDictText('nav', 'trackOrder', locale)}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/faq')}
                className="hover:underline inline-flex items-center min-h-[44px] md:min-h-[34px] text-left cursor-pointer"
              >
                {getDictText('nav', 'faq', locale)}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="hover:underline inline-flex items-center min-h-[44px] md:min-h-[34px] text-left cursor-pointer"
              >
                {getDictText('nav', 'contact', locale)}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/install')}
                className="hover:underline inline-flex items-center min-h-[44px] md:min-h-[34px] text-left cursor-pointer text-gold-light"
              >
                {t(locale, 'অ্যাপ ইনস্টল করুন', 'Install App')}
              </button>
            </li>
          </ul>
        </div>

        {/* কলাম ৪: নীতিমালা */}
        <div>
          <h3 className="text-sm font-semibold text-gold-light mb-3">
            {getDictText('headings', 'policies', locale)}
          </h3>
          <ul className="space-y-1 text-sm text-ivory/85">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/privacy-policy')}
                className="hover:underline inline-flex items-center min-h-[44px] md:min-h-[34px] text-left cursor-pointer"
              >
                {getDictText('nav', 'privacy', locale)}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/terms')}
                className="hover:underline inline-flex items-center min-h-[44px] min-w-[44px] md:min-h-[34px] md:min-w-[36px] text-left cursor-pointer"
              >
                {getDictText('nav', 'terms', locale)}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('/return-policy')}
                className="hover:underline inline-flex items-center min-h-[44px] md:min-h-[34px] text-left cursor-pointer"
              >
                {getDictText('nav', 'returns', locale)}
              </button>
            </li>
          </ul>
        </div>
      </div>

      {/* অনুমোদিত শাখা ও হটলাইন পরিচিতি (J06 মাল্টি-ব্রাঞ্চ গুদাম/ক্যাশ চালু নয়) */}
      <div className="hidden md:block border-t border-white/10">
        <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-5">
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-gold-light">
              {BRAND_DIRECTORY.primaryNameBn} ({BRAND_DIRECTORY.englishName})
            </p>
            <p className="text-xs text-ivory/85">
              {t(locale, `এলাকা: ${BRAND_DIRECTORY.verifiedAreaBn}`, `Area: Madani Nagar, Ward 3, Siddhirganj, Narayanganj`)}
            </p>
            <p className="text-xs text-ivory/80">
              {t(locale, `${BRAND_DIRECTORY.formerOwnerNoteBn}।`, 'Current ownership pending verification (2021 public record reference).')}
            </p>
            <p className="text-xs text-ivory/80">
              {t(locale, BRAND_DIRECTORY.tailoringScopeBn, 'Fabrics & custom tailoring (8 garment types: panjabi, jubba, pajama, coat, waist coat, blazer, formal dress, and blazer pant)')} · {t(locale, BRAND_DIRECTORY.facebookPageNoteBn, 'Official Facebook Page (verification pending)')}:{' '}
              <a
                href={BRAND_DIRECTORY.facebookPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gold-light hover:underline tabular-nums break-all inline-flex items-center min-h-[28px]"
              >
                ID {BRAND_DIRECTORY.facebookPageId}
              </a>
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            {BRAND_DIRECTORY.branches.map((branch) => (
              <div
                key={branch.id}
                className="border border-white/15 rounded-[10px] p-4 space-y-1.5 bg-white/[0.03]"
              >
                <p className="font-semibold text-ivory">{branch.labelBn}</p>
                <p className="text-ivory/80 leading-relaxed">{branch.addressBn}</p>
                <p className="text-ivory/90 tabular-nums pt-0.5 flex flex-wrap items-center gap-x-1.5">
                  <span>{t(locale, 'হটলাইন:', 'Hotline:')}</span>
                  {branch.hotlinesBn.map((phone, idx) => (
                    <span key={phone} className="inline-flex items-center">
                      {idx > 0 ? <span className="mr-1">/</span> : null}
                      <a
                        href={toTelHref(phone)}
                        className="hover:underline text-gold-light whitespace-nowrap inline-flex items-center min-h-[36px] md:min-h-[28px]"
                      >
                        {phone}
                      </a>
                    </span>
                  ))}
                </p>
              </div>
            ))}
          </div>

          <p className="text-xs text-ivory/75">
            {t(
              locale,
              BRAND_DIRECTORY.alterationPolicyNoteBn,
              'Up to 1 year free alteration/replacement policy note (pending owner verification; sample prices and seed unchanged).',
            )}
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 py-3.5 md:py-4 px-4 text-center text-[11px] md:text-xs text-ivory/75">
        {brandName} • {getDictText('notifications', 'footerNotice', locale)}
      </div>
    </footer>
  );
}
