import {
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

export interface TailorServicePort {
  readonly source: 'mock' | 'frappe';

  getSiteInfo(): Promise<SiteInfo>;
  getSession(): Promise<SessionUser>;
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
