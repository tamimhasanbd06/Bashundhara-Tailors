/**
 * বসুন্ধরা টেইলার্স — তথ্য পাতার বিশুদ্ধ সহায়ক ফাংশনসমূহ
 * একক উৎস: নমুনা-তথ্য.json, মাপের-ছক.json ও brandDirectory.ts
 * স্থায়ী নিয়ম: L05 (বাসায় গিয়ে মাপ) বাদ; সরাসরি নেটওয়ার্ক কল বা ব্রাউজার স্টোরেজ নিষিদ্ধ।
 */

import { BranchContactInfo, toTelHref } from '../../data/brandDirectory';
import { FaqItem, PolicyDoc, SiteInfo } from '../../domain/types';

export type FaqTopicFilter = 'all' | FaqItem['topic'];

export interface FaqTopicOption {
  key: FaqTopicFilter;
  labelBn: string;
}

export const FAQ_TOPICS: readonly FaqTopicOption[] = [
  { key: 'all', labelBn: 'সব' },
  { key: 'measurement', labelBn: 'মাপ' },
  { key: 'pricing', labelBn: 'মূল্য' },
  { key: 'order', labelBn: 'অর্ডার' },
  { key: 'delivery', labelBn: 'ডেলিভারি' },
] as const;

export interface PolicyNavLink {
  slug: PolicyDoc['slug'];
  path: string;
  labelBn: string;
}

export const POLICY_NAV_LINKS: readonly PolicyNavLink[] = [
  { slug: 'privacy-policy', path: '/privacy-policy', labelBn: 'গোপনীয়তা নীতি' },
  { slug: 'terms', path: '/terms', labelBn: 'শর্তাবলি' },
  { slug: 'return-policy', path: '/return-policy', labelBn: 'ফেরত ও সংশোধন নীতি' },
] as const;

export function getApprovedMeasurementNoteBn(): string {
  return 'মাপ দেওয়ার অনুমোদিত পদ্ধতি ২টি: অনলাইনে নিজে মাপ দেওয়া অথবা সরাসরি দোকানে এসে মাপ দেওয়া।';
}

export function filterFaqs(
  faqs: readonly FaqItem[],
  topic: FaqTopicFilter,
  query: string,
): FaqItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  return faqs.filter((item) => {
    const matchesTopic = topic === 'all' || item.topic === topic;
    if (!matchesTopic) return false;
    if (!normalizedQuery) return true;
    const haystack = `${item.questionBn} ${item.answerBn} ${item.topicLabelBn}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export interface UniqueHotline {
  phoneBn: string;
  href: string;
}

export function getUniqueHotlines(branches: readonly BranchContactInfo[]): UniqueHotline[] {
  const seen = new Set<string>();
  const list: UniqueHotline[] = [];
  for (const branch of branches) {
    for (const phoneBn of branch.hotlinesBn) {
      const href = toTelHref(phoneBn);
      if (href === '#' || seen.has(href)) continue;
      seen.add(href);
      list.push({ phoneBn, href });
    }
  }
  return list;
}

export interface SiteContactRow {
  key: 'address' | 'hours' | 'weeklyOff' | 'phone' | 'email';
  labelBn: string;
  valueBn: string;
  verified: boolean;
  href?: string;
}

export function getVisibleSiteContactRows(site: SiteInfo | null): SiteContactRow[] {
  const rows: SiteContactRow[] = [
    {
      key: 'address',
      labelBn: 'কেন্দ্রীয় ঠিকানা (সাইট কনফিগ)',
      valueBn: site?.address?.trim() || 'নিচে তালিকাভুক্ত শাখার তথ্য দেওয়া আছে (যাচাইসাপেক্ষ)',
      verified: Boolean(site?.address?.trim()),
    },
    {
      key: 'hours',
      labelBn: 'খোলা থাকার সময়',
      valueBn: site?.hours?.trim() || 'তথ্য নিশ্চিত করা হচ্ছে',
      verified: Boolean(site?.hours?.trim()),
    },
    {
      key: 'weeklyOff',
      labelBn: 'সাপ্তাহিক বন্ধ',
      valueBn: site?.weeklyOff?.trim() || 'তথ্য নিশ্চিত করা হচ্ছে',
      verified: Boolean(site?.weeklyOff?.trim()),
    },
    {
      key: 'phone',
      labelBn: 'সাইট ফোন নম্বর',
      valueBn: site?.phone?.trim() || 'শাখাভিত্তিক হটলাইন নিচে দেওয়া আছে',
      verified: Boolean(site?.phone?.trim()),
      href: site?.phone?.trim() ? toTelHref(site.phone) : undefined,
    },
  ];

  if (site?.email?.trim()) {
    rows.push({
      key: 'email',
      labelBn: 'ইমেইল',
      valueBn: site.email.trim(),
      verified: true,
      href: `mailto:${site.email.trim()}`,
    });
  }

  return rows;
}
