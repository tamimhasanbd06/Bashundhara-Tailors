import {
  Address,
  CartLine,
  CustodyItem,
  DeliveryMethod,
  DemoStoreState,
  DeskSummary,
  ErrorCode,
  Fabric,
  FaqItem,
  GarmentCategory,
  MeasurementRecord,
  MeasurementTemplate,
  OrderRecord,
  PaymentMethod,
  PieceStatus,
  PolicyDoc,
  Product,
  QuoteBreakdown,
  RollRecord,
  ServiceError,
  SessionUser,
  SiteInfo,
  SupplierRecord,
  UserRole,
  Wearer,
} from '../../domain/types';
import {
  AdjustRollStockInput,
  CreateRollInput,
  DemoAuthAccountPreview,
  OrderRequestPayload,
  RecordCustodyInput,
  ReturnCustodyInput,
  SaveAddressInput,
  TailorServicePort,
  VerifyPieceMeasurementInput,
} from '../../services/contracts';

/**
 * Frappe / ERPNext v16 অ্যাডাপ্টার চুক্তি
 * ব্যাকএন্ড পর্বে `/api/method/bashundhara_tailors.api.v1.*` এর সঙ্গে সংযুক্ত হবে।
 * UI স্তরে কোনো DocType নাম বা কাঁচা Frappe message envelope প্রকাশ করা হয় না।
 */

export interface FrappeOrderSummaryPayload {
  id: string;
  revision: number;
  state: OrderRecord['state'];
  total_minor: number;
}

export interface FrappeEnvelope<T> {
  message: {
    data: T;
  };
}

export function mapFrappeHttpError(status: number, errorCode?: string, field?: string): ServiceError {
  if (status === 401 || errorCode === 'UNAUTHENTICATED') {
    return new ServiceError('UNAUTHENTICATED', 'প্রবেশ করুন।');
  }
  if (status === 403 || errorCode === 'FORBIDDEN') {
    return new ServiceError('FORBIDDEN', 'অনুমতি নেই।');
  }
  if (status === 409 && errorCode === 'STALE_VERSION') {
    return new ServiceError('STALE_VERSION', 'নতুন তথ্য দেখে আবার নিশ্চিত করুন।');
  }
  if (errorCode === 'OUT_OF_STOCK') {
    return new ServiceError('OUT_OF_STOCK', 'পর্যাপ্ত কাপড় নেই।');
  }
  if (status === 422 || status === 400 || errorCode === 'VALIDATION') {
    return new ServiceError('VALIDATION', 'সংশ্লিষ্ট ঘরের তথ্য সঠিকভাবে দিন।', field);
  }
  if (status === 404) {
    return new ServiceError('NOT_FOUND', 'তথ্য পাওয়া যায়নি।');
  }
  return new ServiceError('NETWORK', 'সার্ভারের সঙ্গে সংযোগ পাওয়া যায়নি। পরে আবার চেষ্টা করুন।');
}

export function unwrapFrappeEnvelope<T>(envelope: FrappeEnvelope<T>): T {
  if (!envelope || typeof envelope !== 'object' || !('message' in envelope) || !envelope.message?.data) {
    throw new ServiceError('NETWORK', 'সার্ভার থেকে অপ্রত্যাশিত উত্তর পাওয়া গেছে।');
  }
  return envelope.message.data;
}

export function mapFrappeOrderSummaryToDomain(
  envelope: FrappeEnvelope<FrappeOrderSummaryPayload>,
): Pick<OrderRecord, 'id' | 'revision' | 'state' | 'totalMinor'> {
  const data = unwrapFrappeEnvelope(envelope);
  return {
    id: data.id,
    revision: data.revision,
    state: data.state,
    totalMinor: data.total_minor,
  };
}

export class FrappeTailorAdapter implements TailorServicePort {
  readonly source = 'frappe' as const;
  private readonly baseUrl: string;

  constructor(baseUrl = '/api') {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  private notConnected(): never {
    throw new ServiceError(
      'NETWORK',
      `Frappe/ERPNext v16 সার্ভার (${this.baseUrl}) এখনো সংযুক্ত নয়। ডেমো মোডে ব্যবহার করুন।`,
    );
  }

  async getSiteInfo(): Promise<SiteInfo> {
    return this.notConnected();
  }
  async getSession(): Promise<SessionUser> {
    return this.notConnected();
  }
  async listDemoAuthAccounts(): Promise<DemoAuthAccountPreview[]> {
    return [];
  }
  async loginWithCredentials(_identifier: string, _pin: string): Promise<SessionUser> {
    return this.notConnected();
  }
  async switchDemoRole(_role: UserRole, _customerId?: string): Promise<SessionUser> {
    throw new ServiceError('FORBIDDEN', 'লাইভ পরিবেশে ডেমো পরিচয় বদল অনুমোদিত নয়।');
  }
  async logout(): Promise<SessionUser> {
    return this.notConnected();
  }
  async resetDemoData(): Promise<void> {
    throw new ServiceError('FORBIDDEN', 'লাইভ পরিবেশে রিসেট অনুমোদিত নয়।');
  }
  async listProducts(): Promise<Product[]> {
    return this.notConnected();
  }
  async getProductBySlug(_slug: string): Promise<Product | null> {
    return this.notConnected();
  }
  async listFabrics(_color?: string): Promise<Fabric[]> {
    return this.notConnected();
  }
  async getDesignOptions(_category?: GarmentCategory): Promise<DemoStoreState['designOptions']> {
    return this.notConnected();
  }
  async getMeasurementTemplate(_garment: GarmentCategory): Promise<MeasurementTemplate> {
    return this.notConnected();
  }
  async listWearers(): Promise<Wearer[]> {
    return this.notConnected();
  }
  async saveWearer(_input: { displayName: string; relationship: 'self' | 'family' | 'other' }): Promise<Wearer> {
    return this.notConnected();
  }
  async listAddresses(): Promise<Address[]> {
    return this.notConnected();
  }
  async saveAddress(_input: SaveAddressInput): Promise<Address> {
    return this.notConnected();
  }
  async deleteAddress(_addressId: string): Promise<void> {
    return this.notConnected();
  }
  async listMeasurements(_wearerId?: string): Promise<MeasurementRecord[]> {
    return this.notConnected();
  }
  async getCart(): Promise<CartLine[]> {
    return this.notConnected();
  }
  async addToCart(_line: Omit<CartLine, 'id'>): Promise<CartLine[]> {
    return this.notConnected();
  }
  async removeFromCart(_lineId: string): Promise<CartLine[]> {
    return this.notConnected();
  }
  async clearCart(): Promise<void> {
    return this.notConnected();
  }
  async previewQuote(_lines: CartLine[], _deliveryMethod: DeliveryMethod): Promise<QuoteBreakdown> {
    return this.notConnected();
  }
  async submitOrderRequest(_payload: OrderRequestPayload): Promise<OrderRecord> {
    return this.notConnected();
  }
  async trackOrder(_orderId: string, _mobileOrCode: string): Promise<OrderRecord | null> {
    return this.notConnected();
  }
  async listMyOrders(): Promise<OrderRecord[]> {
    return this.notConnected();
  }
  async getOrderDetail(_orderId: string): Promise<OrderRecord | null> {
    return this.notConnected();
  }
  async getDeskSummary(): Promise<DeskSummary> {
    return this.notConnected();
  }
  async listAllOrders(): Promise<OrderRecord[]> {
    return this.notConnected();
  }
  async advancePieceStatus(_orderId: string, _pieceId: string, _nextStatus: PieceStatus): Promise<OrderRecord> {
    return this.notConnected();
  }
  async verifyPieceMeasurement(_input: VerifyPieceMeasurementInput): Promise<OrderRecord> {
    return this.notConnected();
  }
  async recordPayment(_input: {
    orderId: string;
    amountMinor: number;
    method: PaymentMethod;
    reference: string;
  }): Promise<OrderRecord> {
    return this.notConnected();
  }
  async listRolls(): Promise<RollRecord[]> {
    return this.notConnected();
  }
  async createRoll(_input: CreateRollInput): Promise<RollRecord> {
    return this.notConnected();
  }
  async adjustRollStock(_input: AdjustRollStockInput): Promise<RollRecord> {
    return this.notConnected();
  }
  async listCustody(): Promise<CustodyItem[]> {
    return this.notConnected();
  }
  async recordCustodyItem(_input: RecordCustodyInput): Promise<CustodyItem> {
    return this.notConnected();
  }
  async returnCustodyRemainder(_input: ReturnCustodyInput): Promise<CustodyItem> {
    return this.notConnected();
  }
  async listSuppliers(): Promise<SupplierRecord[]> {
    return this.notConnected();
  }
  async listFaqs(): Promise<FaqItem[]> {
    return this.notConnected();
  }
  async getPolicy(_slug: PolicyDoc['slug']): Promise<PolicyDoc | null> {
    return this.notConnected();
  }
}

export type FrappeMappedErrorCode = ErrorCode;
