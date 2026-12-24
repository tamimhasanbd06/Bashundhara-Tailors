import { FrappeTailorAdapter } from '../adapters/frappe/FrappeTailorAdapter';
import { MockTailorAdapter } from '../adapters/mock/MockTailorAdapter';
import { TailorServicePort } from './contracts';

const source = (import.meta.env.VITE_DATA_SOURCE ?? 'mock').toLowerCase();

export const tailorService: TailorServicePort =
  source === 'frappe'
    ? new FrappeTailorAdapter(import.meta.env.VITE_FRAPPE_BASE_URL ?? '/api')
    : new MockTailorAdapter();
