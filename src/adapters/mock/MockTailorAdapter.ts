import {
  makeDigest,
  maskMobile,
  normalizeDigits,
  paymentMethodLabelBn,
  roleLabelBn,
} from '../../domain/format';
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
  OrderPiece,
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
import authUsersAsset from '../../data/auth-users.json';
import { DEMO_SCHEMA_VERSION, INITIAL_DEMO_SEED } from '../../data/seed';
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
import {
  STORAGE_KEYS,
  getStorageWarningBn,
  readStorageJson,
  writeStorageJson,
} from '../../services/localStorageStore';

interface DemoAuthJsonUser {
  id: string;
  role: UserRole;
  customerId?: string;
  displayNameBn: string;
  subtitleBn: string;
  mobile: string;
  email: string;
  demoPin: string;
  permissions: string[];
  redirectPath: string;
}

const DEMO_AUTH_USERS = authUsersAsset.users as readonly DemoAuthJsonUser[];

function normalizeIdentifier(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.includes('@')) return trimmed.toLowerCase();
  let digits = normalizeDigits(trimmed).replace(/[\s\-()]/g, '');
  if (digits.startsWith('+880')) digits = `0${digits.slice(4)}`;
  else if (digits.startsWith('880') && digits.length === 13) digits = `0${digits.slice(3)}`;
  return digits;
}

function cloneSeed(): DemoStoreState {
  return JSON.parse(JSON.stringify(INITIAL_DEMO_SEED)) as DemoStoreState;
}

export interface MockAdapterOptions {
  latencyMs?: number;
  failNextWith?: 'NETWORK' | 'UNAUTHENTICATED' | 'FORBIDDEN';
}

export class MockTailorAdapter implements TailorServicePort {
  readonly source = 'mock' as const;
  private memoryFallback: DemoStoreState | null = null;
  private storageUnavailable = false;
  private readonly latencyMs: number;
  private pendingFailure: MockAdapterOptions['failNextWith'];

  constructor(options: MockAdapterOptions = {}) {
    this.latencyMs = options.latencyMs ?? 0;
    this.pendingFailure = options.failNextWith;
  }

  simulateNextFailure(code: MockAdapterOptions['failNextWith']): void {
    this.pendingFailure = code;
  }

  getStorageWarning(): string | null {
    return getStorageWarningBn();
  }

  private async maybeDelayOrFail(): Promise<void> {
    if (this.latencyMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.latencyMs));
    }
    if (this.pendingFailure) {
      const code = this.pendingFailure;
      this.pendingFailure = undefined;
      if (code === 'UNAUTHENTICATED') {
        throw new ServiceError('UNAUTHENTICATED', 'প্রবেশ করুন।');
      }
      if (code === 'FORBIDDEN') {
        throw new ServiceError('FORBIDDEN', 'অনুমতি নেই।');
      }
      throw new ServiceError('NETWORK', 'নমুনা নেটওয়ার্ক ত্রুটি অনুকরণ করা হয়েছে।');
    }
  }

  private loadState(): DemoStoreState {
    if (typeof window === 'undefined') {
      return this.memoryFallback ?? (this.memoryFallback = cloneSeed());
    }
    const stored = readStorageJson<DemoStoreState | null>(STORAGE_KEYS.demoState, null);
    if (!stored || stored.schemaVersion !== DEMO_SCHEMA_VERSION) {
      const seeded = cloneSeed();
      this.saveState(seeded);
      return seeded;
    }
    this.memoryFallback = stored;
    return stored;
  }

  private saveState(state: DemoStoreState): void {
    this.memoryFallback = state;
    if (typeof window === 'undefined') return;
    writeStorageJson(STORAGE_KEYS.demoState, state);
  }

  private sessionKey(state: DemoStoreState): string {
    if (state.session.role === 'customer' && state.session.customerId) {
      return `customer:${state.session.customerId}`;
    }
    return `role:${state.session.role}`;
  }

  async getSiteInfo(): Promise<SiteInfo> {
    await this.maybeDelayOrFail();
    return this.loadState().site;
  }

  async getSession(): Promise<SessionUser> {
    return this.loadState().session;
  }

  async listDemoAuthAccounts(): Promise<DemoAuthAccountPreview[]> {
    return DEMO_AUTH_USERS.map((u) => ({
      id: u.id,
      role: u.role,
      customerId: u.customerId,
      displayNameBn: u.displayNameBn,
      subtitleBn: u.subtitleBn,
      mobile: u.mobile,
      email: u.email,
      demoPinHint: u.demoPin,
      permissions: [...u.permissions],
      redirectPath: u.redirectPath,
    }));
  }

  async loginWithCredentials(identifier: string, pin: string): Promise<SessionUser> {
    await this.maybeDelayOrFail();
    const normId = normalizeIdentifier(identifier);
    const normPin = normalizeDigits(pin).trim();

    if (!normId || !normPin) {
      throw new ServiceError('VALIDATION', 'মোবাইল/ইমেইল এবং ডেমো পিন উভয়ই দিন।');
    }

    const match = DEMO_AUTH_USERS.find(
      (u) =>
        (normalizeIdentifier(u.mobile) === normId || u.email.toLowerCase() === normId) &&
        u.demoPin === normPin,
    );

    if (!match) {
      throw new ServiceError('UNAUTHENTICATED', 'মোবাইল/ইমেইল অথবা ডেমো পিন সঠিক নয়।');
    }

    const state = this.loadState();
    let user: SessionUser;
    if (match.role === 'customer') {
      const customer =
        state.customers.find((c) => c.id === match.customerId) ?? state.customers[0];
      user = {
        id: match.id,
        role: 'customer',
        customerId: customer.id,
        displayName: customer.nameBn,
        mobileMasked: maskMobile(match.mobile),
        roleLabelBn: roleLabelBn('customer'),
      };
    } else {
      user = {
        id: match.id,
        role: match.role,
        displayName: `${match.displayNameBn} (নমুনা)`,
        mobileMasked: maskMobile(match.mobile),
        roleLabelBn: roleLabelBn(match.role),
      };
    }

    state.session = user;
    this.saveState(state);
    return user;
  }

  async switchDemoRole(role: UserRole, customerId?: string): Promise<SessionUser> {
    const state = this.loadState();
    let user: SessionUser;
    if (role === 'customer') {
      const cid = customerId ?? 'C1';
      const customer = state.customers.find((c) => c.id === cid) ?? state.customers[0];
      user = {
        id: `user-${customer.id}`,
        role: 'customer',
        customerId: customer.id,
        displayName: customer.nameBn,
        mobileMasked: customer.mobileMasked,
        roleLabelBn: roleLabelBn('customer'),
      };
    } else if (role === 'guest') {
      user = { id: 'guest', role: 'guest', displayName: 'অতিথি', roleLabelBn: 'অতিথি' };
    } else {
      user = {
        id: `staff-${role}`,
        role,
        displayName: `${roleLabelBn(role)} (নমুনা)`,
        roleLabelBn: roleLabelBn(role),
      };
    }
    state.session = user;
    this.saveState(state);
    return user;
  }

  async logout(): Promise<SessionUser> {
    return this.switchDemoRole('guest');
  }

  async resetDemoData(): Promise<void> {
    const seeded = cloneSeed();
    this.saveState(seeded);
  }

  async listProducts(filters?: {
    category?: GarmentCategory | '';
    color?: string;
    query?: string;
    maxWageMinor?: number | null;
    sort?: 'price_asc' | 'price_desc' | 'featured';
  }): Promise<Product[]> {
    await this.maybeDelayOrFail();
    const state = this.loadState();
    let list = state.products.filter((p) => p.published);
    if (filters?.category) {
      list = list.filter((p) => p.category === filters.category);
    }
    if (filters?.color) {
      list = list.filter((p) => p.colorBn === filters.color);
    }
    if (filters?.query?.trim()) {
      const q = filters.query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.nameBn.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.categoryLabelBn.toLowerCase().includes(q) ||
          p.colorBn.toLowerCase().includes(q),
      );
    }
    if (typeof filters?.maxWageMinor === 'number' && filters.maxWageMinor > 0) {
      list = list.filter((p) => p.stitchingMinor <= filters.maxWageMinor!);
    }
    if (filters?.sort === 'price_asc') {
      list = [...list].sort((a, b) => a.stitchingMinor - b.stitchingMinor);
    } else if (filters?.sort === 'price_desc') {
      list = [...list].sort((a, b) => b.stitchingMinor - a.stitchingMinor);
    }
    return list;
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    await this.maybeDelayOrFail();
    const state = this.loadState();
    return state.products.find((p) => p.slug === slug && p.published) ?? null;
  }

  async listFabrics(color?: string): Promise<Fabric[]> {
    await this.maybeDelayOrFail();
    const state = this.loadState();
    let list = state.fabrics.filter((f) => f.published);
    if (color) list = list.filter((f) => f.colorBn === color);
    return list;
  }

  async getDesignOptions(category?: GarmentCategory): Promise<DemoStoreState['designOptions']> {
    const state = this.loadState();
    if (!category) return state.designOptions;
    return state.designOptions.filter((o) => o.categories.includes(category));
  }

  async getMeasurementTemplate(garment: GarmentCategory): Promise<MeasurementTemplate> {
    const state = this.loadState();
    const tpl = state.measurementTemplates.find((t) => t.garment === garment);
    if (!tpl) throw new ServiceError('NOT_FOUND', 'মাপের ছক পাওয়া যায়নি।');
    return tpl;
  }

  async listWearers(): Promise<Wearer[]> {
    const state = this.loadState();
    const cid = state.session.customerId;
    if (state.session.role === 'customer' && cid) {
      return state.wearers.filter((w) => w.customerId === cid && w.active);
    }
    if (state.session.role === 'guest') {
      return [
        {
          id: 'GUEST-SELF',
          customerId: 'GUEST',
          displayName: 'নিজের জন্য',
          relationship: 'self',
          relationshipLabelBn: 'নিজের জন্য',
          active: true,
        },
        {
          id: 'GUEST-OTHER',
          customerId: 'GUEST',
          displayName: 'অন্য সদস্য',
          relationship: 'family',
          relationshipLabelBn: 'পরিবারের সদস্য',
          active: true,
        },
      ];
    }
    return state.wearers.filter((w) => w.active);
  }

  async saveWearer(input: {
    displayName: string;
    relationship: 'self' | 'family' | 'other';
  }): Promise<Wearer> {
    const state = this.loadState();
    if (state.session.role !== 'customer' || !state.session.customerId) {
      throw new ServiceError('UNAUTHENTICATED', 'সদস্য যোগ করতে গ্রাহক হিসেবে প্রবেশ করুন।');
    }
    const name = input.displayName.trim();
    if (!name) throw new ServiceError('VALIDATION', 'সদস্যের নাম লিখুন।', 'displayName');
    const relMap = { self: 'নিজের জন্য', family: 'পরিবারের সদস্য', other: 'অন্যান্য' };
    const wearer: Wearer = {
      id: `W-${Date.now()}`,
      customerId: state.session.customerId,
      displayName: name,
      relationship: input.relationship,
      relationshipLabelBn: relMap[input.relationship],
      active: true,
    };
    state.wearers.push(wearer);
    this.saveState(state);
    return wearer;
  }

  async listAddresses(): Promise<Address[]> {
    const state = this.loadState();
    if (state.session.role !== 'customer' || !state.session.customerId) {
      throw new ServiceError('UNAUTHENTICATED', 'ঠিকানা দেখতে গ্রাহক হিসেবে প্রবেশ করুন।');
    }
    const list = state.addresses.filter((a) => a.customerId === state.session.customerId);
    return [...list].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  }

  async saveAddress(input: SaveAddressInput): Promise<Address> {
    const state = this.loadState();
    if (state.session.role !== 'customer' || !state.session.customerId) {
      throw new ServiceError('UNAUTHENTICATED', 'ঠিকানা সংরক্ষণ করতে গ্রাহক হিসেবে প্রবেশ করুন।');
    }
    const cid = state.session.customerId;
    const cleanText = (raw: string) =>
      String(raw ?? '')
        .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
        .replace(/<[^>]*>/g, '')
        .replace(/[\u0000-\u001F\u007F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const recipient = cleanText(input.recipient);
    const district = cleanText(input.district);
    const area = cleanText(input.area);
    const details = cleanText(input.details);
    let phone = normalizeDigits(String(input.phone ?? '')).replace(/[\s\-()]/g, '');
    if (phone.startsWith('+880')) phone = `0${phone.slice(4)}`;
    else if (phone.startsWith('880') && phone.length === 13) phone = `0${phone.slice(3)}`;

    if (recipient.length < 2 || recipient.length > 80) {
      throw new ServiceError('VALIDATION', 'প্রাপকের নাম সঠিকভাবে লিখুন।', 'recipient');
    }
    if (!/^01[3-9]\d{8}$/.test(phone)) {
      throw new ServiceError('VALIDATION', 'বৈধ ১১ অঙ্কের বাংলাদেশি মোবাইল নম্বর দিন।', 'phone');
    }
    if (!district) {
      throw new ServiceError('VALIDATION', 'জেলা নির্বাচন করুন।', 'district');
    }
    if (area.length < 2 || area.length > 80) {
      throw new ServiceError('VALIDATION', 'এলাকা বা থানার নাম লিখুন।', 'area');
    }
    if (details.length < 5 || details.length > 260) {
      throw new ServiceError('VALIDATION', 'বিস্তারিত ঠিকানা কমপক্ষে ৫ অক্ষরের হতে হবে।', 'details');
    }

    const customerAddresses = state.addresses.filter((a) => a.customerId === cid);
    const makePrimary = Boolean(input.isPrimary) || customerAddresses.length === 0;

    if (input.id) {
      const idx = state.addresses.findIndex((a) => a.id === input.id);
      if (idx === -1) {
        throw new ServiceError('NOT_FOUND', 'ঠিকানা পাওয়া যায়নি।');
      }
      const existing = state.addresses[idx];
      if (existing.customerId !== cid) {
        throw new ServiceError('FORBIDDEN', 'অন্য গ্রাহকের ঠিকানা সম্পাদনার অনুমতি নেই।');
      }
      const updated: Address = {
        ...existing,
        recipient,
        phone,
        district,
        area,
        details,
        isPrimary: makePrimary ? true : existing.isPrimary,
      };
      if (updated.isPrimary) {
        state.addresses = state.addresses.map((a) =>
          a.customerId === cid ? { ...a, isPrimary: false } : a,
        );
      }
      state.addresses[idx] = updated;
      // Ensure at least one primary address remains
      const hasPrimary = state.addresses.some((a) => a.customerId === cid && a.isPrimary);
      if (!hasPrimary) {
        state.addresses[idx] = { ...state.addresses[idx], isPrimary: true };
      }
      this.saveState(state);
      return state.addresses[idx];
    }

    if (makePrimary) {
      state.addresses = state.addresses.map((a) =>
        a.customerId === cid ? { ...a, isPrimary: false } : a,
      );
    }
    const created: Address = {
      id: `ADDR-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      customerId: cid,
      recipient,
      phone,
      district,
      area,
      details,
      isPrimary: makePrimary,
    };
    state.addresses.push(created);
    this.saveState(state);
    return created;
  }

  async deleteAddress(addressId: string): Promise<void> {
    const state = this.loadState();
    if (state.session.role !== 'customer' || !state.session.customerId) {
      throw new ServiceError('UNAUTHENTICATED', 'ঠিকানা মুছতে গ্রাহক হিসেবে প্রবেশ করুন।');
    }
    const cid = state.session.customerId;
    const idx = state.addresses.findIndex((a) => a.id === addressId);
    if (idx === -1) {
      throw new ServiceError('NOT_FOUND', 'ঠিকানা পাওয়া যায়নি।');
    }
    const target = state.addresses[idx];
    if (target.customerId !== cid) {
      throw new ServiceError('FORBIDDEN', 'অন্য গ্রাহকের ঠিকানা মুছে ফেলার অনুমতি নেই।');
    }
    const wasPrimary = target.isPrimary;
    state.addresses.splice(idx, 1);
    if (wasPrimary) {
      const nextIdx = state.addresses.findIndex((a) => a.customerId === cid);
      if (nextIdx !== -1) {
        state.addresses[nextIdx] = { ...state.addresses[nextIdx], isPrimary: true };
      }
    }
    this.saveState(state);
  }

  async listMeasurements(wearerId?: string): Promise<MeasurementRecord[]> {
    const state = this.loadState();
    if (state.session.role === 'guest') return [];
    let list = state.measurements;
    if (state.session.role === 'customer') {
      list = list.filter((m) => m.customerId === state.session.customerId);
    }
    if (wearerId) list = list.filter((m) => m.wearerId === wearerId);
    return [...list].sort((a, b) => b.revision - a.revision);
  }

  async getCart(): Promise<CartLine[]> {
    const state = this.loadState();
    return state.cartBySession[this.sessionKey(state)] ?? [];
  }

  async addToCart(line: Omit<CartLine, 'id'>): Promise<CartLine[]> {
    const state = this.loadState();
    const key = this.sessionKey(state);
    const list = state.cartBySession[key] ?? [];
    const newItem: CartLine = {
      ...line,
      id: `LINE-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };
    // Keep distinct lines per wearer / measurement / source — never merge two people
    list.push(newItem);
    state.cartBySession[key] = list;
    this.saveState(state);
    return list;
  }

  async removeFromCart(lineId: string): Promise<CartLine[]> {
    const state = this.loadState();
    const key = this.sessionKey(state);
    const next = (state.cartBySession[key] ?? []).filter((l) => l.id !== lineId);
    state.cartBySession[key] = next;
    this.saveState(state);
    return next;
  }

  async clearCart(): Promise<void> {
    const state = this.loadState();
    state.cartBySession[this.sessionKey(state)] = [];
    this.saveState(state);
  }

  async previewQuote(lines: CartLine[], deliveryMethod: DeliveryMethod): Promise<QuoteBreakdown> {
    const state = this.loadState();
    let stitchingMinor = 0;
    let fabricMinor = 0;
    let extrasMinor = 0;
    for (const l of lines) {
      const qty = Math.max(1, l.qty);
      stitchingMinor += l.stitchingMinor * qty;
      fabricMinor += l.fabricSource === 'shop' ? l.fabricMinor * qty : 0;
      extrasMinor += l.extraFeeMinor * qty;
    }
    const deliveryMinor = lines.length > 0 && deliveryMethod === 'delivery' ? 12000 : 0;
    const totalMinor = stitchingMinor + fabricMinor + extrasMinor + deliveryMinor;
    const suggestedAdvanceMinor = Math.round(totalMinor * 0.4);
    const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    return {
      quoteVersion: `Q-${state.quoteCounter}`,
      stitchingMinor,
      fabricMinor,
      extrasMinor,
      deliveryMinor,
      discountMinor: 0,
      taxMinor: 0,
      totalMinor,
      suggestedAdvanceMinor,
      expiresAtUtc: expires,
    };
  }

  async submitOrderRequest(payload: OrderRequestPayload): Promise<OrderRecord> {
    const state = this.loadState();
    const digest = makeDigest({
      name: payload.customerName.trim(),
      mobile: normalizeDigits(payload.customerMobile),
      date: payload.requestedDate,
      method: payload.deliveryMethod,
      address: payload.deliveryAddress?.trim() ?? '',
      notes: payload.notes?.trim() ?? '',
      quote: payload.quoteVersion,
    });
    const existing = state.idempotencyKeys[payload.idempotencyKey];
    if (existing) {
      if (existing.payloadDigest !== digest) {
        throw new ServiceError('CONFLICT', 'একই অনুরোধ চাবিতে ভিন্ন তথ্য পাঠানো হয়েছে।');
      }
      const found = state.orders.find((o) => o.id === existing.orderId);
      if (found) return found;
    }

    const cartKey = this.sessionKey(state);
    const lines = state.cartBySession[cartKey] ?? [];
    if (lines.length === 0) {
      throw new ServiceError('VALIDATION', 'আপনার ব্যাগ খালি। আগে পোশাক যোগ করুন।');
    }
    if (!payload.customerName.trim()) {
      throw new ServiceError('VALIDATION', 'নাম লিখুন।', 'customerName');
    }
    const mobileNorm = normalizeDigits(payload.customerMobile).replace(/\D/g, '');
    if (mobileNorm.length < 10) {
      throw new ServiceError('VALIDATION', 'সঠিক মোবাইল নম্বর দিন।', 'customerMobile');
    }
    if (payload.deliveryMethod === 'delivery' && !payload.deliveryAddress?.trim()) {
      throw new ServiceError('VALIDATION', 'বাসায় ডেলিভারির জন্য ঠিকানা দিন।', 'deliveryAddress');
    }

    const quote = await this.previewQuote(lines, payload.deliveryMethod);
    const orderId = `BT-${state.orderCounter}`;
    state.orderCounter += 1;
    state.quoteCounter += 1;

    const customerId =
      state.session.role === 'customer' && state.session.customerId
        ? state.session.customerId
        : 'C-GUEST-' + orderId;

    const pieces: OrderPiece[] = [];
    let pIdx = 0;
    for (const line of lines) {
      for (let q = 0; q < Math.max(1, line.qty); q += 1) {
        pIdx += 1;
        const suffix = String.fromCharCode(64 + pIdx);
        pieces.push({
          id: `PC-${orderId}-${pIdx}`,
          pieceNo: `${orderId}-${suffix}`,
          orderId,
          wearerId: line.wearerId,
          wearerNameBn: line.wearerNameBn,
          productId: line.productId,
          productNameBn: line.productNameBn,
          category: line.category,
          fabricSource: line.fabricSource,
          fabricId: line.fabricId,
          fabricNameBn: line.fabricNameBn,
          designSnapshot: line.design,
          specialNote: line.specialNote,
          measurementMode: line.measurementMode,
          measurementSnapshot: line.measurementValues
            ? Object.values(line.measurementValues)
            : null,
          measurementVerified: false,
          status:
            line.measurementMode === 'shop' ? 'PendingMeasurement' : 'ReadyToCut',
          stitchingMinor: line.stitchingMinor,
          fabricMinor: line.fabricSource === 'shop' ? line.fabricMinor : 0,
          extrasMinor: line.extraFeeMinor,
          qcPassed: false,
        });
      }
    }

    const order: OrderRecord = {
      id: orderId,
      revision: 1,
      customerId,
      customerNameBn: payload.customerName.trim(),
      customerMobileMasked: maskMobile(mobileNorm),
      channel: state.session.role === 'sales' ? 'counter' : 'online',
      state: 'Requested',
      deliveryMethod: payload.deliveryMethod,
      deliveryAddress: payload.deliveryAddress?.trim(),
      requestedDate: payload.requestedDate,
      promisedDate: null,
      quoteVersion: quote.quoteVersion,
      stitchingMinor: quote.stitchingMinor,
      fabricMinor: quote.fabricMinor,
      extrasMinor: quote.extrasMinor,
      deliveryMinor: quote.deliveryMinor,
      discountMinor: 0,
      totalMinor: quote.totalMinor,
      paidMinor: 0,
      dueMinor: quote.totalMinor,
      pieces,
      payments: [],
      createdAtUtc: new Date().toISOString(),
      notes: payload.notes,
    };

    state.orders.unshift(order);
    state.idempotencyKeys[payload.idempotencyKey] = {
      payloadDigest: digest,
      orderId,
    };
    state.cartBySession[cartKey] = [];
    this.saveState(state);
    return order;
  }

  async trackOrder(orderId: string, mobileOrCode: string): Promise<OrderRecord | null> {
    const state = this.loadState();
    const idClean = orderId.trim().toUpperCase();
    const order = state.orders.find((o) => o.id.toUpperCase() === idClean);
    if (!order) return null;

    // Customer identity isolation: if signed in as customer, only own orders match
    if (state.session.role === 'customer' && state.session.customerId) {
      if (order.customerId !== state.session.customerId) return null;
      return order;
    }

    const cleanMatch = normalizeDigits(mobileOrCode).replace(/\D/g, '');
    const customer = state.customers.find((c) => c.id === order.customerId);
    const customerDigits = customer ? normalizeDigits(customer.mobile).replace(/\D/g, '') : '';
    if (customerDigits && cleanMatch && customerDigits.endsWith(cleanMatch.slice(-4)) && cleanMatch.length >= 4) {
      return order;
    }
    if (order.id.toUpperCase() === idClean && mobileOrCode.trim().toUpperCase() === order.quoteVersion.toUpperCase()) {
      return order;
    }
    return null;
  }

  async listMyOrders(): Promise<OrderRecord[]> {
    const state = this.loadState();
    if (state.session.role !== 'customer' || !state.session.customerId) {
      return [];
    }
    return state.orders.filter((o) => o.customerId === state.session.customerId);
  }

  async getOrderDetail(orderId: string): Promise<OrderRecord | null> {
    const state = this.loadState();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return null;
    if (state.session.role === 'customer') {
      if (order.customerId !== state.session.customerId) {
        throw new ServiceError('FORBIDDEN', 'এই অর্ডার দেখার অনুমতি নেই।');
      }
    }
    if (state.session.role === 'guest') {
      throw new ServiceError('UNAUTHENTICATED', 'অর্ডার দেখতে প্রবেশ করুন।');
    }
    return order;
  }

  async getDeskSummary(): Promise<DeskSummary> {
    const state = this.loadState();
    if (state.session.role === 'guest' || state.session.role === 'customer') {
      throw new ServiceError('FORBIDDEN', 'শুধু অনুমোদিত কর্মীদের জন্য।');
    }
    const active = state.orders.filter((o) => o.state !== 'Cancelled');
    const newOrders = active.filter((o) => o.state === 'Requested').length;
    const allPieces = active.flatMap((o) => o.pieces);
    const pendingMeasurement = allPieces.filter((p) => p.status === 'PendingMeasurement').length;
    const todaysTrials = allPieces.filter((p) => p.status === 'Trial' || Boolean(p.trialDate)).length;
    const todaysDeliveries = allPieces.filter((p) => p.status === 'Ready').length;
    const delayedPieces = allPieces.filter((p) => p.status === 'Alteration').length;

    const totalSalesMinor = active.reduce((acc, o) => acc + o.totalMinor, 0);
    const totalDueMinor = active.reduce((acc, o) => acc + o.dueMinor, 0);
    const validPayments = active
      .flatMap((o) => o.payments)
      .filter((p) => p.state === 'Succeeded');
    const cashCollectedMinor = validPayments
      .filter((p) => p.method === 'cash')
      .reduce((acc, p) => acc + p.amountMinor, 0);
    const onlineCollectedMinor = validPayments
      .filter((p) => p.method !== 'cash')
      .reduce((acc, p) => acc + p.amountMinor, 0);

    return {
      newOrders,
      pendingMeasurement,
      todaysTrials,
      todaysDeliveries,
      delayedPieces,
      totalSalesMinor,
      totalCollectedMinor: cashCollectedMinor + onlineCollectedMinor,
      totalDueMinor,
      cashCollectedMinor,
      onlineCollectedMinor,
    };
  }

  async listAllOrders(): Promise<OrderRecord[]> {
    const state = this.loadState();
    if (state.session.role === 'guest' || state.session.role === 'customer') {
      throw new ServiceError('FORBIDDEN', 'এই তালিকা দেখার অনুমতি নেই।');
    }
    return state.orders;
  }

  async advancePieceStatus(orderId: string, pieceId: string, nextStatus: PieceStatus): Promise<OrderRecord> {
    const state = this.loadState();
    if (state.session.role === 'guest' || state.session.role === 'customer') {
      throw new ServiceError('FORBIDDEN', 'অবস্থা পরিবর্তনের অনুমতি নেই।');
    }
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) throw new ServiceError('NOT_FOUND', 'অর্ডার পাওয়া যায়নি।');
    const piece = order.pieces.find((p) => p.id === pieceId);
    if (!piece) throw new ServiceError('NOT_FOUND', 'পোশাক পাওয়া যায়নি।');

    if (nextStatus === 'Cutting' && !piece.measurementVerified && piece.measurementMode === 'shop') {
      throw new ServiceError('VALIDATION', 'মাপ যাচাই না হওয়া পর্যন্ত কাটিং শুরু করা যাবে না।');
    }

    piece.status = nextStatus;
    if (nextStatus === 'MeasurementVerified') piece.measurementVerified = true;
    if (nextStatus === 'Ready') piece.qcPassed = true;
    if (nextStatus === 'Delivered') {
      piece.deliveredAtUtc = new Date().toISOString();
      piece.receivedBy = order.customerNameBn;
    }

    const nonCancelled = order.pieces.filter((p) => p.status !== 'Cancelled');
    const deliveredCount = nonCancelled.filter((p) => p.status === 'Delivered').length;
    if (deliveredCount === nonCancelled.length && nonCancelled.length > 0) {
      order.state = 'Completed';
    } else if (deliveredCount > 0) {
      order.state = 'PartiallyDelivered';
    } else {
      order.state = 'InProduction';
    }
    order.revision += 1;
    this.saveState(state);
    return order;
  }

  async verifyPieceMeasurement(input: VerifyPieceMeasurementInput): Promise<OrderRecord> {
    const state = this.loadState();
    const allowed: UserRole[] = ['owner', 'manager', 'master'];
    if (!allowed.includes(state.session.role)) {
      throw new ServiceError('FORBIDDEN', 'মাপ যাচাইয়ের অনুমতি কেবল মালিক, ম্যানেজার বা মাস্টারের রয়েছে।');
    }
    const order = state.orders.find((o) => o.id === input.orderId);
    if (!order) throw new ServiceError('NOT_FOUND', 'অর্ডার পাওয়া যায়নি।');
    const piece = order.pieces.find((p) => p.id === input.pieceId);
    if (!piece) throw new ServiceError('NOT_FOUND', 'পোশাক পাওয়া যায়নি।');

    const nowUtc = new Date().toISOString();
    piece.measurementVerified = true;
    if (piece.status === 'PendingMeasurement') {
      piece.status = 'MeasurementVerified';
    }
    if (input.note && input.note.trim()) {
      const cleanNote = String(input.note)
        .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
        .replace(/<[^>]*>/g, '')
        .replace(/[\u0000-\u001F\u007F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 180);
      if (cleanNote) {
        piece.specialNote = piece.specialNote
          ? `${piece.specialNote} | যাচাই নোট: ${cleanNote}`
          : `যাচাই নোট: ${cleanNote}`;
      }
    }

    // Mark matching latest pending measurement record verified too
    const matching = state.measurements
      .filter((m) => m.wearerId === piece.wearerId && m.garment === piece.category)
      .sort((a, b) => b.revision - a.revision);
    if (matching.length > 0 && matching[0].status !== 'Verified') {
      matching[0].status = 'Verified';
      matching[0].verifiedBy = state.session.displayName;
      matching[0].verifiedAtUtc = nowUtc;
    }

    order.revision += 1;
    this.saveState(state);
    return order;
  }

  async recordPayment(input: {
    orderId: string;
    amountMinor: number;
    method: PaymentMethod;
    reference: string;
  }): Promise<OrderRecord> {
    const state = this.loadState();
    if (
      state.session.role !== 'owner' &&
      state.session.role !== 'manager' &&
      state.session.role !== 'cashier' &&
      state.session.role !== 'accountant'
    ) {
      throw new ServiceError('FORBIDDEN', 'টাকা গ্রহণের অনুমতি নেই।');
    }
    const order = state.orders.find((o) => o.id === input.orderId);
    if (!order) throw new ServiceError('NOT_FOUND', 'অর্ডার পাওয়া যায়নি।');
    if (input.amountMinor <= 0) {
      throw new ServiceError('VALIDATION', 'জমার পরিমাণ শূন্যের বেশি হতে হবে।');
    }
    if (input.amountMinor > order.dueMinor) {
      throw new ServiceError('VALIDATION', 'বকেয়ার চেয়ে বেশি টাকা জমা দেওয়া যাবে না।');
    }

    const nextBalance = order.dueMinor - input.amountMinor;
    const receiptNo = `MR-2026-${String(order.payments.length + 10).padStart(3, '0')}`;
    order.payments.push({
      id: `PAY-${Date.now()}`,
      receiptNo,
      orderId: order.id,
      customerId: order.customerId,
      amountMinor: input.amountMinor,
      method: input.method,
      methodLabelBn: paymentMethodLabelBn(input.method),
      reference: input.reference.trim() || 'DEMO-REF',
      state: 'Succeeded',
      collectedBy: state.session.displayName,
      createdAtUtc: new Date().toISOString(),
      balanceAfterMinor: nextBalance,
    });
    order.paidMinor += input.amountMinor;
    order.dueMinor = nextBalance;
    order.revision += 1;
    this.saveState(state);
    return order;
  }

  async listRolls(): Promise<RollRecord[]> {
    const state = this.loadState();
    if (state.session.role === 'guest' || state.session.role === 'customer') {
      throw new ServiceError('FORBIDDEN', 'মজুত দেখার অনুমতি নেই।');
    }
    const canSeeRates =
      state.session.role === 'owner' ||
      state.session.role === 'manager' ||
      state.session.role === 'accountant' ||
      state.session.role === 'warehouse';
    if (canSeeRates) return state.rolls;
    return state.rolls.map((r) => ({ ...r, purchaseRateMinor: 0 }));
  }

  async createRoll(input: CreateRollInput): Promise<RollRecord> {
    const state = this.loadState();
    const allowed: UserRole[] = ['owner', 'manager', 'warehouse'];
    if (!allowed.includes(state.session.role)) {
      throw new ServiceError('FORBIDDEN', 'নতুন রোল এন্ট্রির অনুমতি নেই।');
    }
    const fabric = state.fabrics.find((f) => f.id === input.fabricId);
    if (!fabric) throw new ServiceError('VALIDATION', 'কাপড় নির্বাচন করুন।', 'fabricId');
    const supplier = state.suppliers.find((s) => s.id === input.supplierId);
    if (!supplier) throw new ServiceError('VALIDATION', 'সরবরাহকারী নির্বাচন করুন।', 'supplierId');

    const clean = (raw: string) =>
      String(raw ?? '')
        .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
        .replace(/<[^>]*>/g, '')
        .replace(/[\u0000-\u001F\u007F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const colorBn = clean(input.colorBn) || fabric.colorBn;
    const widthVal = Number.parseFloat(normalizeDigits(String(input.widthIn ?? '')));
    const totalVal = Number.parseFloat(normalizeDigits(String(input.totalYards ?? '')));
    const thresholdVal = input.lowStockThreshold
      ? Number.parseFloat(normalizeDigits(String(input.lowStockThreshold)))
      : 5;

    if (!Number.isFinite(widthVal) || widthVal <= 0 || widthVal > 120) {
      throw new ServiceError('VALIDATION', 'সঠিক বহর (ইঞ্চি) লিখুন।', 'widthIn');
    }
    if (!Number.isFinite(totalVal) || totalVal <= 0 || totalVal > 5000) {
      throw new ServiceError('VALIDATION', 'সঠিক মোট গজ লিখুন।', 'totalYards');
    }
    if (!Number.isFinite(input.purchaseRateMinor) || input.purchaseRateMinor < 0) {
      throw new ServiceError('VALIDATION', 'ক্রয়দর ঋণাত্মক হতে পারবে না।', 'purchaseRateMinor');
    }
    if (!Number.isFinite(thresholdVal) || thresholdVal < 0) {
      throw new ServiceError('VALIDATION', 'সতর্কতা সীমা সঠিক নয়।', 'lowStockThreshold');
    }

    const rawCode = clean(input.code ?? '').toUpperCase().slice(0, 24);
    const code = rawCode || `RL-${String(state.rolls.length + 101)}`;
    if (state.rolls.some((r) => r.code.toUpperCase() === code.toUpperCase())) {
      throw new ServiceError('CONFLICT', 'এই রোল কোড ইতিমধ্যে বিদ্যমান।', 'code');
    }

    const created: RollRecord = {
      id: `R-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      code,
      fabricId: fabric.id,
      fabricNameBn: fabric.nameBn,
      supplierId: supplier.id,
      supplierNameBn: supplier.nameBn,
      colorBn,
      widthIn: String(Math.round(widthVal * 10) / 10),
      totalYards: String(Math.round(totalVal * 100) / 100),
      reservedYards: '0',
      usedYards: '0',
      wasteYards: '0',
      uom: input.uom === 'm' ? 'm' : 'yd',
      purchaseRateMinor: Math.round(input.purchaseRateMinor),
      lowStockThreshold: String(Math.round(thresholdVal * 10) / 10),
    };

    state.rolls.unshift(created);
    this.saveState(state);
    return created;
  }

  async adjustRollStock(input: AdjustRollStockInput): Promise<RollRecord> {
    const state = this.loadState();
    const allowed: UserRole[] = ['owner', 'manager', 'warehouse', 'cutting'];
    if (!allowed.includes(state.session.role)) {
      throw new ServiceError('FORBIDDEN', 'রোল স্টক সমন্বয়ের অনুমতি নেই।');
    }
    const roll = state.rolls.find((r) => r.id === input.rollId);
    if (!roll) throw new ServiceError('NOT_FOUND', 'রোল পাওয়া যায়নি।');

    const parseDelta = (raw?: string): number => {
      if (!raw || !raw.trim()) return 0;
      const num = Number.parseFloat(normalizeDigits(raw.trim()));
      if (!Number.isFinite(num)) {
        throw new ServiceError('VALIDATION', 'সঠিক সংখ্যা লিখুন।');
      }
      return num;
    };

    const addTotal = parseDelta(input.addedTotalYards);
    const addUsed = parseDelta(input.usedDeltaYards);
    const addWaste = parseDelta(input.wasteDeltaYards);
    const addReserved = parseDelta(input.reservedDeltaYards);

    if (addTotal === 0 && addUsed === 0 && addWaste === 0 && addReserved === 0) {
      throw new ServiceError('VALIDATION', 'কমপক্ষে একটি সমন্বয়ের মান দিন।');
    }

    const nextTotal = Math.round(((Number.parseFloat(roll.totalYards) || 0) + addTotal) * 100) / 100;
    const nextUsed = Math.round(((Number.parseFloat(roll.usedYards) || 0) + addUsed) * 100) / 100;
    const nextWaste = Math.round(((Number.parseFloat(roll.wasteYards) || 0) + addWaste) * 100) / 100;
    const nextReserved = Math.round(((Number.parseFloat(roll.reservedYards) || 0) + addReserved) * 100) / 100;

    if (nextTotal < 0 || nextUsed < 0 || nextWaste < 0 || nextReserved < 0) {
      throw new ServiceError('VALIDATION', 'কোনো মজুত মান ঋণাত্মক হতে পারবে না।');
    }
    if (nextUsed + nextWaste + nextReserved > nextTotal + 0.0001) {
      throw new ServiceError('VALIDATION', 'ব্যবহৃত, অপচয় ও সংরক্ষিত কাপড়ের যোগফল মোট রোলের চেয়ে বেশি হতে পারবে না।');
    }

    roll.totalYards = String(nextTotal);
    roll.usedYards = String(nextUsed);
    roll.wasteYards = String(nextWaste);
    roll.reservedYards = String(nextReserved);
    this.saveState(state);

    const canSeeRates =
      state.session.role === 'owner' ||
      state.session.role === 'manager' ||
      state.session.role === 'accountant' ||
      state.session.role === 'warehouse';
    return canSeeRates ? roll : { ...roll, purchaseRateMinor: 0 };
  }

  async listCustody(): Promise<CustodyItem[]> {
    const state = this.loadState();
    if (state.session.role === 'guest' || state.session.role === 'customer') {
      throw new ServiceError('FORBIDDEN', 'গ্রাহকের কাপড়ের খাতা দেখার অনুমতি নেই।');
    }
    return state.custody;
  }

  async recordCustodyItem(input: RecordCustodyInput): Promise<CustodyItem> {
    const state = this.loadState();
    const allowed: UserRole[] = ['owner', 'manager', 'warehouse', 'sales', 'master'];
    if (!allowed.includes(state.session.role)) {
      throw new ServiceError('FORBIDDEN', 'গ্রাহকের কাপড় হেফাজত এন্ট্রির অনুমতি নেই।');
    }
    const order = state.orders.find((o) => o.id === input.orderId);
    if (!order) throw new ServiceError('NOT_FOUND', 'অর্ডার পাওয়া যায়নি।');
    const piece = order.pieces.find((p) => p.id === input.pieceId);
    if (!piece) throw new ServiceError('NOT_FOUND', 'পোশাক পাওয়া যায়নি।');

    const clean = (raw: string) =>
      String(raw ?? '')
        .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
        .replace(/<[^>]*>/g, '')
        .replace(/[\u0000-\u001F\u007F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const descriptionBn = clean(input.descriptionBn);
    if (descriptionBn.length < 2 || descriptionBn.length > 160) {
      throw new ServiceError('VALIDATION', 'কাপড়ের বিবরণ সঠিকভাবে লিখুন।', 'descriptionBn');
    }
    const yards = Number.parseFloat(normalizeDigits(String(input.receivedYards ?? '')));
    if (!Number.isFinite(yards) || yards <= 0 || yards > 200) {
      throw new ServiceError('VALIDATION', 'গৃহীত কাপড়ের সঠিক পরিমাণ লিখুন।', 'receivedYards');
    }

    const customTag = clean(input.tag ?? '').toUpperCase().slice(0, 24);
    const tag = customTag || `CUST-${String(state.custody.length + 101)}`;
    if (state.custody.some((c) => c.tag.toUpperCase() === tag.toUpperCase())) {
      throw new ServiceError('CONFLICT', 'এই হেফাজত ট্যাগটি ইতিমধ্যে ব্যবহৃত হয়েছে।', 'tag');
    }

    const item: CustodyItem = {
      id: `CU-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      tag,
      customerId: order.customerId,
      customerNameBn: order.customerNameBn,
      orderId: order.id,
      pieceId: piece.id,
      descriptionBn,
      receivedYards: String(Math.round(yards * 100) / 100),
      usedYards: '0',
      wasteYards: '0',
      returnedYards: '0',
      uom: input.uom === 'm' ? 'm' : 'yd',
      receivedAtUtc: new Date().toISOString(),
    };

    piece.custodyTag = tag;
    order.revision += 1;
    state.custody.unshift(item);
    this.saveState(state);
    return item;
  }

  async returnCustodyRemainder(input: ReturnCustodyInput): Promise<CustodyItem> {
    const state = this.loadState();
    const allowed: UserRole[] = ['owner', 'manager', 'warehouse', 'delivery'];
    if (!allowed.includes(state.session.role)) {
      throw new ServiceError('FORBIDDEN', 'অবশিষ্ট কাপড় ফেরত নথিভুক্ত করার অনুমতি নেই।');
    }
    const item = state.custody.find((c) => c.id === input.custodyId);
    if (!item) throw new ServiceError('NOT_FOUND', 'হেফাজত এন্ট্রি পাওয়া যায়নি।');

    const retDelta = Number.parseFloat(normalizeDigits(String(input.returnedYards ?? '0')));
    const wasteDelta = input.wasteYards
      ? Number.parseFloat(normalizeDigits(String(input.wasteYards)))
      : 0;

    if (!Number.isFinite(retDelta) || retDelta < 0) {
      throw new ServiceError('VALIDATION', 'ফেরতের পরিমাণ ঋণাত্মক হতে পারবে না।', 'returnedYards');
    }
    if (!Number.isFinite(wasteDelta) || wasteDelta < 0) {
      throw new ServiceError('VALIDATION', 'অপচয়ের পরিমাণ ঋণাত্মক হতে পারবে না।', 'wasteYards');
    }
    if (retDelta === 0 && wasteDelta === 0) {
      throw new ServiceError('VALIDATION', 'ফেরত অথবা অপচয়ের মান দিন।');
    }

    const received = Number.parseFloat(item.receivedYards) || 0;
    const used = Number.parseFloat(item.usedYards) || 0;
    const nextWaste = Math.round(((Number.parseFloat(item.wasteYards) || 0) + wasteDelta) * 100) / 100;
    const nextReturned = Math.round(((Number.parseFloat(item.returnedYards) || 0) + retDelta) * 100) / 100;

    if (used + nextWaste + nextReturned > received + 0.0001) {
      throw new ServiceError('VALIDATION', 'ব্যবহৃত, অপচয় ও ফেরতের যোগফল গৃহীত কাপড়ের বেশি হতে পারবে না।');
    }

    item.wasteYards = String(nextWaste);
    item.returnedYards = String(nextReturned);
    this.saveState(state);
    return item;
  }

  async listSuppliers(): Promise<SupplierRecord[]> {
    const state = this.loadState();
    if (state.session.role !== 'owner' && state.session.role !== 'manager' && state.session.role !== 'warehouse') {
      throw new ServiceError('FORBIDDEN', 'সরবরাহকারী তালিকা দেখার অনুমতি নেই।');
    }
    return state.suppliers;
  }

  async listFaqs(): Promise<FaqItem[]> {
    await this.maybeDelayOrFail();
    return this.loadState().faqs;
  }

  async getPolicy(slug: PolicyDoc['slug']): Promise<PolicyDoc | null> {
    return this.loadState().policies.find((p) => p.slug === slug) ?? null;
  }
}
