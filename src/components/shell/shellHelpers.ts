/**
 * বসুন্ধরা টেইলার্স — ০১-সাইটের-আবরণ বিশুদ্ধ সহায়ক ফাংশনসমূহ
 * ফ্রেমওয়ার্ক-নিরপেক্ষ (Next.js App Router ও Vite উভয় পরিবেশে সরাসরি ব্যবহারযোগ্য)।
 */

import { toBnDigits } from '../../domain/format';
import { SiteInfo } from '../../domain/types';

export interface VerifiedAnnouncement {
  textBn: string;
  expiresAtUtc: string;
}

export interface AnnouncementViewState {
  demoTextBn: string;
  verifiedNoticeBn: string | null;
  hasError: boolean;
}

export interface ShellNavItem {
  label: string;
  path: string;
}

/**
 * ০২-নেভিগেশন নির্দেশনা অনুযায়ী প্রধান ৬টি লিংক।
 * L05 (বাসায় গিয়ে মাপ) স্থায়ীভাবে বাদ।
 */
export const PRIMARY_NAV_ITEMS: readonly ShellNavItem[] = [
  { label: 'হোম', path: '/' },
  { label: 'পোশাক', path: '/products' },
  { label: 'কাপড়', path: '/fabrics' },
  { label: 'নিজের মাপে বানান', path: '/custom-order' },
  { label: 'মজুরি', path: '/pricing' },
  { label: 'যোগাযোগ', path: '/contact' },
];

export const DEFAULT_DEMO_NOTICE_BN = 'ডেমো সংস্করণ • সব মূল্য উদাহরণ';

/**
 * ০১-ঘোষণা: ডেমো সতর্কতা কখনোই লুকানো যাবে না।
 * যাচাইকৃত ঘোষণার মেয়াদ (expiresAtUtc) পেরোলে কেবল সেটিই সরানো হবে।
 */
export function resolveAnnouncementView(
  site: SiteInfo | null,
  verifiedAnnouncement: VerifiedAnnouncement | null | undefined,
  nowUtcMs: number,
  siteError: string | null,
): AnnouncementViewState {
  const demoTextBn =
    site && site.demoNotice.trim().length > 0
      ? site.demoNotice.trim()
      : DEFAULT_DEMO_NOTICE_BN;

  let verifiedNoticeBn: string | null = null;
  if (verifiedAnnouncement && verifiedAnnouncement.textBn.trim().length > 0) {
    const expiryMs = Date.parse(verifiedAnnouncement.expiresAtUtc);
    if (Number.isFinite(expiryMs) && expiryMs > nowUtcMs) {
      verifiedNoticeBn = verifiedAnnouncement.textBn.trim();
    }
  }

  return {
    demoTextBn,
    verifiedNoticeBn,
    hasError: Boolean(siteError),
  };
}

/**
 * ০২-নেভিগেশন: বর্তমান রুট নির্বাচিত কি না নির্ণয়।
 */
export function isRouteActive(currentPath: string, targetPath: string): boolean {
  if (targetPath === '/') return currentPath === '/';
  return currentPath === targetPath || currentPath.startsWith(`${targetPath}/`);
}

/**
 * ব্যাগের সংখ্যা বাংলায় দেখানো; লোডিং বা ত্রুটির সময় কাল্পনিক সংখ্যা ('০') দেখানো হবে না।
 */
export function formatCartBadgeText(
  count: number,
  loading: boolean,
  error: string | null,
): string {
  if (error) return 'ব্যাগ (!)';
  if (loading) return 'ব্যাগ (…)';
  const safeCount = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  return `ব্যাগ (${toBnDigits(safeCount)})`;
}

/**
 * ০৪-ফুটার: অনুপস্থিত ফোন, ইমেইল বা ঠিকানা দেখানো হবে না।
 */
export function getVisibleFooterContacts(site: SiteInfo | null): {
  address: string | null;
  phone: string | null;
  email: string | null;
  hours: string | null;
} {
  const clean = (val: string | null | undefined) => {
    const trimmed = val?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : null;
  };
  return {
    address: clean(site?.address),
    phone: clean(site?.phone),
    email: clean(site?.email),
    hours: clean(site?.hours),
  };
}
