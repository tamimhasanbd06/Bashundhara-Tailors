import {
  Address,
  CartLine,
  CustodyItem,
  DeliveryMethod,
  DemoStoreState,
  DeskSummary,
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
  SessionUser,
  SiteInfo,
  SupplierRecord,
  UserRole,
  Wearer,
} from '../domain/types';

export interface OrderRequestPayload {
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: string;
  requestedDate: string;
  customerName: string;
  customerMobile: string;
  quoteVersion: string;
  notes?: string;
  idempotencyKey: string;
}

export interface DemoAuthAccountPreview {
  id: string;
  role: UserRole;
  customerId?: string;
  displayNameBn: string;
  subtitleBn: string;
  mobile: string;
  email: string;
  demoPinHint: string;
  permissions: readonly string[];
  redirectPath: string;
}

export interface SaveAddressInput {
  id?: string;
  recipient: string;
  phone: string;
  district: string;
  area: string;
  details: string;
  isPrimary?: boolean;
}

export interface TailorServicePort {
  readonly source: 'mock' | 'frappe';

  getSiteInfo(): Promise<SiteInfo>;
  getSession(): Promise<SessionUser>;
  listDemoAuthAccounts(): Promise<DemoAuthAccountPreview[]>;
  loginWithCredentials(identifier: string, pin: string): Promise<SessionUser>;
  switchDemoRole(role: UserRole, customerId?: string): Promise<SessionUser>;
  logout(): Promise<SessionUser>;
  resetDemoData(): Promise<void>;

  listProducts(filters?: {
    category?: GarmentCategory | '';
    color?: string;
    query?: string;
    maxWageMinor?: number | null;
    sort?: 'price_asc' | 'price_desc' | 'featured';
  }): Promise<Product[]>;
  getProductBySlug(slug: string): Promise<Product | null>;

  listFabrics(color?: string): Promise<Fabric[]>;
  getDesignOptions(category?: GarmentCategory): Promise<DemoStoreState['designOptions']>;
  getMeasurementTemplate(garment: GarmentCategory): Promise<MeasurementTemplate>;

  listWearers(): Promise<Wearer[]>;
  saveWearer(input: { displayName: string; relationship: 'self' | 'family' | 'other' }): Promise<Wearer>;
  listAddresses(): Promise<Address[]>;
  saveAddress(input: SaveAddressInput): Promise<Address>;
  deleteAddress(addressId: string): Promise<void>;
  listMeasurements(wearerId?: string): Promise<MeasurementRecord[]>;

  getCart(): Promise<CartLine[]>;
  addToCart(line: Omit<CartLine, 'id'>): Promise<CartLine[]>;
  removeFromCart(lineId: string): Promise<CartLine[]>;
  clearCart(): Promise<void>;

  previewQuote(lines: CartLine[], deliveryMethod: DeliveryMethod): Promise<QuoteBreakdown>;
  submitOrderRequest(payload: OrderRequestPayload): Promise<OrderRecord>;

  trackOrder(orderId: string, mobileOrCode: string): Promise<OrderRecord | null>;
  listMyOrders(): Promise<OrderRecord[]>;
  getOrderDetail(orderId: string): Promise<OrderRecord | null>;

  // Desk & Staff
  getDeskSummary(): Promise<DeskSummary>;
  listAllOrders(): Promise<OrderRecord[]>;
  advancePieceStatus(orderId: string, pieceId: string, nextStatus: PieceStatus): Promise<OrderRecord>;
  recordPayment(input: {
    orderId: string;
    amountMinor: number;
    method: PaymentMethod;
    reference: string;
  }): Promise<OrderRecord>;

  listRolls(): Promise<RollRecord[]>;
  listCustody(): Promise<CustodyItem[]>;
  listSuppliers(): Promise<SupplierRecord[]>;

  listFaqs(): Promise<FaqItem[]>;
  getPolicy(slug: PolicyDoc['slug']): Promise<PolicyDoc | null>;
}
