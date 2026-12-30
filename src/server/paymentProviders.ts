/**
 * Modular provider-based payment architecture (Phase 09B).
 *
 * Defaults strictly to simulation mode (PAYMENT_MODE=simulation, ENABLE_LIVE_PAYMENTS=false).
 * Zero external payment gateway requests are made in simulation mode.
 * Future live provider adapters fail closed if credentials or implementations are absent —
 * NEVER silently falling back from failed real payments to simulated success.
 */
import { createHash, randomUUID } from 'node:crypto';
import type {
  CommercePaymentRecord,
  PaymentLifecycleStatus,
  PaymentProviderId,
} from '../domain/commerce';
import { readJsonTable, withDbLock, writeJsonTable } from './jsonDb';

export const PAYMENT_PROVIDERS: ReadonlyArray<{
  id: PaymentProviderId;
  group: 'gateway' | 'bank' | 'mfs' | 'cash';
  nameBn: string;
  nameEn: string;
}> = [
  { id: 'sslcommerz', group: 'gateway', nameBn: 'SSLCOMMERZ', nameEn: 'SSLCOMMERZ' },
  { id: 'bank_transfer', group: 'bank', nameBn: 'সরাসরি ব্যাংক ট্রান্সফার', nameEn: 'Direct Bank Transfer' },
  { id: 'bkash', group: 'mfs', nameBn: 'বিকাশ (bKash)', nameEn: 'bKash' },
  { id: 'nagad', group: 'mfs', nameBn: 'নগদ (Nagad)', nameEn: 'Nagad' },
  { id: 'rocket', group: 'mfs', nameBn: 'রকেট (Rocket)', nameEn: 'Rocket' },
  { id: 'upay', group: 'mfs', nameBn: 'উপায় (Upay)', nameEn: 'Upay' },
  { id: 'cash', group: 'cash', nameBn: 'নগদ অর্থ (সরাসরি)', nameEn: 'Cash Payment (Direct)' },
];

export function isValidPaymentProvider(value: unknown): value is PaymentProviderId {
  return (
    value === 'sslcommerz' ||
    value === 'bank_transfer' ||
    value === 'bkash' ||
    value === 'nagad' ||
    value === 'rocket' ||
    value === 'upay' ||
    value === 'cash'
  );
}

export function getResolvedPaymentMode(): 'simulation' | 'live' {
  const mode = process.env.PAYMENT_MODE?.trim().toLowerCase();
  const liveEnabled = process.env.ENABLE_LIVE_PAYMENTS?.trim().toLowerCase() === 'true';
  if (mode === 'live' && liveEnabled) return 'live';
  return 'simulation';
}

export function isLivePaymentsEnabled(): boolean {
  return process.env.ENABLE_LIVE_PAYMENTS?.trim().toLowerCase() === 'true';
}

export function buildPaymentPayloadFingerprint(input: {
  readymade_items?: Array<{ variant_id: string; qty: number }>;
  custom_config?: unknown;
  delivery_method: string;
  discount_code?: string;
}): string {
  const normalized = JSON.stringify({
    rm: (input.readymade_items ?? [])
      .map((i) => ({ variant_id: i.variant_id, qty: Math.floor(Number(i.qty) || 0) }))
      .sort((a, b) => a.variant_id.localeCompare(b.variant_id)),
    ct: input.custom_config ?? null,
    dm: input.delivery_method,
    dc: (input.discount_code ?? '').trim().toUpperCase(),
  });
  return createHash('sha256').update(normalized).digest('hex').slice(0, 24);
}

export const readCommercePayments = () =>
  readJsonTable<CommercePaymentRecord[]>('commerce_payments.json', () => []);
export const writeCommercePayments = (d: CommercePaymentRecord[]) =>
  writeJsonTable('commerce_payments.json', d);

export interface PaymentProviderAdapter {
  readonly id: PaymentProviderId;
  createPaymentIntent(input: {
    provider: PaymentProviderId;
    amount_bdt: number;
    customer_ref: string | null;
    idempotency_key: string;
    payload_fingerprint: string;
    bank_code?: string;
    submitted_tx_ref?: string;
  }): Promise<CommercePaymentRecord>;
  initiatePayment(paymentId: string): Promise<CommercePaymentRecord>;
  verifyPayment(
    paymentId: string,
    outcome?: 'success' | 'failed' | 'cancelled',
    submittedTxRef?: string,
  ): Promise<CommercePaymentRecord>;
  getPaymentStatus(paymentId: string): Promise<CommercePaymentRecord | null>;
  handleCallback(payload: Record<string, unknown>): Promise<{ ok: boolean; status: string; error?: string }>;
  handleWebhook(payload: Record<string, unknown>): Promise<{ ok: boolean; status: string; error?: string }>;
  cancelPayment(paymentId: string): Promise<CommercePaymentRecord>;
  refundPayment(paymentId: string): Promise<CommercePaymentRecord>;
}

const PROVIDER_PREFIX: Record<PaymentProviderId, string> = {
  sslcommerz: 'SSLC',
  bank_transfer: 'BANK',
  bkash: 'BKSH',
  nagad: 'NGD',
  rocket: 'RCKT',
  upay: 'UPAY',
  cash: 'CASH',
};

function createSimulationAdapter(providerId: PaymentProviderId): PaymentProviderAdapter {
  return {
    id: providerId,

    async createPaymentIntent(input) {
      return withDbLock('commerce_payments', async () => {
        const list = await readCommercePayments();
        const existing = list.find(
          (p) =>
            p.idempotency_key === input.idempotency_key &&
            p.payload_fingerprint === input.payload_fingerprint &&
            p.provider === input.provider &&
            p.amount_bdt === input.amount_bdt &&
            p.status !== 'EXPIRED',
        );
        if (existing) return existing;

        const now = new Date().toISOString();
        const prefix = PROVIDER_PREFIX[input.provider];
        const record: CommercePaymentRecord = {
          payment_id: `PAYINT-${randomUUID().slice(0, 8).toUpperCase()}`,
          order_ref: null,
          customer_ref: input.customer_ref,
          provider: input.provider,
          payment_method: input.provider,
          bank_code: input.bank_code ? input.bank_code.slice(0, 40) : undefined,
          submitted_tx_ref: input.submitted_tx_ref ? input.submitted_tx_ref.slice(0, 64) : undefined,
          amount_bdt: input.amount_bdt,
          currency: 'BDT',
          payment_mode: 'simulation',
          status: 'PAYMENT_PENDING',
          transaction_ref: `SIM-${prefix}-${randomUUID().slice(0, 8).toUpperCase()}`,
          idempotency_key: input.idempotency_key,
          verification_status: 'unverified',
          payload_fingerprint: input.payload_fingerprint,
          created_at: now,
          updated_at: now,
          _version: 1,
        };
        list.unshift(record);
        await writeCommercePayments(list);
        return record;
      });
    },

    async initiatePayment(paymentId) {
      return transitionPaymentStatus(paymentId, 'PROCESSING');
    },

    async verifyPayment(paymentId, outcome = 'success', submittedTxRef) {
      if (outcome === 'failed') {
        return transitionPaymentStatus(
          paymentId,
          'FAILED',
          'Simulated payment failure requested',
          submittedTxRef,
        );
      }
      if (outcome === 'cancelled') {
        return transitionPaymentStatus(
          paymentId,
          'CANCELLED',
          'Cancelled by customer in simulation',
          submittedTxRef,
        );
      }
      return transitionPaymentStatus(paymentId, 'SIMULATED_SUCCESS', undefined, submittedTxRef);
    },

    async getPaymentStatus(paymentId) {
      const list = await readCommercePayments();
      return list.find((p) => p.payment_id === paymentId) ?? null;
    },

    async handleCallback() {
      return {
        ok: false,
        status: 'disabled_in_simulation',
        error: 'External callbacks are disabled in simulation mode.',
      };
    },

    async handleWebhook() {
      return {
        ok: false,
        status: 'disabled_in_simulation',
        error: 'External IPN/webhooks are disabled in simulation mode.',
      };
    },

    async cancelPayment(paymentId) {
      return transitionPaymentStatus(paymentId, 'CANCELLED', 'Payment cancelled by customer');
    },

    async refundPayment(paymentId) {
      return transitionPaymentStatus(paymentId, 'REFUNDED', 'Simulated refund issued');
    },
  };
}

function createDisabledLiveAdapter(providerId: PaymentProviderId): PaymentProviderAdapter {
  const fail = async (): Promise<never> => {
    throw new Error(
      `Live payment provider "${providerId}" is not configured or enabled. Never falling back to simulation.`,
    );
  };
  return {
    id: providerId,
    createPaymentIntent: fail,
    initiatePayment: fail,
    verifyPayment: fail,
    getPaymentStatus: fail,
    handleCallback: async () => ({
      ok: false,
      status: 'live_provider_not_configured',
      error: `Live ${providerId} callback validation is not configured.`,
    }),
    handleWebhook: async () => ({
      ok: false,
      status: 'live_provider_not_configured',
      error: `Live ${providerId} webhook verification is not configured.`,
    }),
    cancelPayment: fail,
    refundPayment: fail,
  };
}

async function transitionPaymentStatus(
  paymentId: string,
  nextStatus: PaymentLifecycleStatus,
  failureReason?: string,
  submittedTxRef?: string,
): Promise<CommercePaymentRecord> {
  return withDbLock('commerce_payments', async () => {
    const list = await readCommercePayments();
    const idx = list.findIndex((p) => p.payment_id === paymentId);
    if (idx < 0) {
      throw new Error('Payment intent not found');
    }
    const current = list[idx];
    // Never downgrade already-completed or verified payment back to pending/failed via duplicate call
    if (
      (current.status === 'SIMULATED_SUCCESS' || current.status === 'VERIFIED_PAID') &&
      nextStatus !== 'REFUNDED' &&
      nextStatus !== current.status
    ) {
      return current;
    }

    const updated: CommercePaymentRecord = {
      ...current,
      status: nextStatus,
      submitted_tx_ref: submittedTxRef ? submittedTxRef.slice(0, 64) : current.submitted_tx_ref,
      verification_status:
        nextStatus === 'SIMULATED_SUCCESS'
          ? 'simulated'
          : nextStatus === 'VERIFIED_PAID'
            ? 'verified'
            : nextStatus === 'PAYMENT_PENDING_VERIFICATION'
              ? 'pending_verification'
              : current.verification_status,
      failure_reason: failureReason,
      updated_at: new Date().toISOString(),
      _version: (current._version ?? 1) + 1,
    };
    list[idx] = updated;
    await writeCommercePayments(list);
    return updated;
  });
}

export async function linkPaymentToOrder(paymentId: string, orderId: string): Promise<void> {
  await withDbLock('commerce_payments', async () => {
    const list = await readCommercePayments();
    const idx = list.findIndex((p) => p.payment_id === paymentId);
    if (idx < 0) return;
    list[idx] = {
      ...list[idx],
      order_ref: orderId,
      updated_at: new Date().toISOString(),
      _version: (list[idx]._version ?? 1) + 1,
    };
    await writeCommercePayments(list);
  });
}

export function getPaymentAdapter(providerId: PaymentProviderId): PaymentProviderAdapter {
  if (getResolvedPaymentMode() === 'live') {
    return createDisabledLiveAdapter(providerId);
  }
  return createSimulationAdapter(providerId);
}
