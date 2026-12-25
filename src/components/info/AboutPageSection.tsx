import { MapPin, Ruler, ShieldCheck } from 'lucide-react';
import { BRAND_DIRECTORY } from '../../data/brandDirectory';
import { Button, DemoNotice } from '../DesignPrimitives';
import { getApprovedMeasurementNoteBn } from './infoHelpers';

/**
 * ২-ফ্রন্টএন্ড/০৮-তথ্য-পাতা — আমাদের সম্পর্কে (/about)
 * কোনো কল্পিত ইতিহাস, রিভিউ বা তারকা যোগ করা হয়নি।
 */
export function AboutPageSection({ onNavigate }: { onNavigate: (to: string) => void }) {
  return (
    <div className="max-w-[960px] mx-auto px-4 md:px-6 py-10 space-y-8">
      <header className="space-y-3">
        <p className="text-xs font-semibold text-forest">আমাদের সম্পর্কে</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-ink">
          {BRAND_DIRECTORY.primaryNameBn}
        </h1>
        <p className="text-sm text-ink-muted">
          {BRAND_DIRECTORY.alternateNameBn} · {BRAND_DIRECTORY.englishName}
        </p>
        <p className="text-base md:text-lg text-ink leading-relaxed">
          {BRAND_DIRECTORY.tailoringScopeBn}। পছন্দের পোশাক, কাপড় ও মাপ একসঙ্গে বেছে নিন—অনলাইন ও কাউন্টার অর্ডারের হিসাব একটি পরিষ্কার খাতায় সংরক্ষিত থাকে।
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="border border-line rounded-[12px] bg-ivory-surface p-5 space-y-2">
          <Ruler className="w-5 h-5 text-forest" aria-hidden="true" />
          <h2 className="font-semibold text-base text-ink">অনুমোদিত মাপের পদ্ধতি</h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            {getApprovedMeasurementNoteBn()}
          </p>
        </div>

        <div className="border border-line rounded-[12px] bg-ivory-surface p-5 space-y-2">
          <ShieldCheck className="w-5 h-5 text-forest" aria-hidden="true" />
          <h2 className="font-semibold text-base text-ink">স্বচ্ছ কাপড় ও হিসাব</h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            নিজের কাপড় ও দোকানের কাপড় আলাদা খাতায় রাখা হয়। পরিবর্তিত দাম হলে আপনার সম্মতির পরেই কাটিং শুরু হয়।
          </p>
        </div>

        <div className="border border-line rounded-[12px] bg-ivory-surface p-5 space-y-2">
          <MapPin className="w-5 h-5 text-forest" aria-hidden="true" />
          <h2 className="font-semibold text-base text-ink">৩টি অনুমোদিত শাখা</h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            ডেমরা স্টাফ কোয়ার্টার, আবাবিল মার্কেট এবং সিটি টাওয়ার (চিটাগাং রোড) শাখার ঠিকানা ও হটলাইন যোগাযোগ পাতায় দেওয়া আছে।
          </p>
        </div>
      </div>

      <section className="border border-line rounded-[12px] bg-ivory-surface p-6 space-y-3">
        <h2 className="font-semibold text-lg text-ink">প্রকাশের অপেক্ষায় থাকা তথ্য</h2>
        <p className="text-sm text-ink-muted leading-relaxed">
          দোকানের বিস্তারিত ইতিহাস, অভিজ্ঞতা ও অনুমোদিত ছবিসমূহ মালিকের চূড়ান্ত অনুমোদনের পর এখানে প্রকাশ করা হবে। {BRAND_DIRECTORY.facebookPageNoteBn}।
        </p>
        <p className="text-xs text-ink-muted border-t border-line pt-3">
          {BRAND_DIRECTORY.alterationPolicyNoteBn}
        </p>
      </section>

      <DemoNotice />

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => onNavigate('/custom-order')}>
          নিজের মাপে বানান
        </Button>
        <Button type="button" variant="secondary" onClick={() => onNavigate('/pricing')}>
          সেলাইয়ের মজুরি দেখুন
        </Button>
        <Button type="button" variant="secondary" onClick={() => onNavigate('/products')}>
          সকল পোশাক দেখুন
        </Button>
        <Button type="button" variant="ghost" onClick={() => onNavigate('/contact')}>
          যোগাযোগ করুন
        </Button>
      </div>
    </div>
  );
}
