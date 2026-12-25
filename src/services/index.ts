import { FrappeTailorAdapter } from '../adapters/frappe/FrappeTailorAdapter';
import { MockTailorAdapter } from '../adapters/mock/MockTailorAdapter';
import { TailorServicePort } from './contracts';

/**
 * পরিবেশভিত্তিক নিরাপদ সেবা নির্বাচন।
 * অজানা data source হলে নিরাপদে বন্ধ হবে (fail-closed)।
 * Next.js App Router রূপান্তরে VITE_DATA_SOURCE → NEXT_PUBLIC_DATA_SOURCE।
 */
export function resolveDataSource(raw?: string): 'mock' | 'frappe' {
  const normalized = (raw ?? 'mock').trim().toLowerCase();
  if (normalized === 'mock' || normalized === 'frappe') {
    return normalized;
  }
  throw new Error(`অজানা ডেটা উৎস (${normalized})। কেবল "mock" অথবা "frappe" অনুমোদিত।`);
}

const envDataSource =
  typeof process !== 'undefined'
    ? process.env.NEXT_PUBLIC_DATA_SOURCE || process.env.NEXT_PUBLIC_DATA_ADAPTER
    : undefined;
const envFrappeBaseUrl =
  typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_FRAPPE_BASE_URL : undefined;

const source = resolveDataSource(envDataSource);

export const tailorService: TailorServicePort =
  source === 'frappe'
    ? new FrappeTailorAdapter(envFrappeBaseUrl?.trim() || '/api')
    : new MockTailorAdapter();
