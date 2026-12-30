export type DemoDomainEventType =
  | 'CUSTOMER_CREATED'
  | 'PROFILE_UPDATED'
  | 'CART_UPDATED'
  | 'ORDER_CREATED'
  | 'ORDER_CONFIRMED'
  | 'ORDER_CANCELLED'
  | 'PAYMENT_SIMULATED'
  | 'PAYMENT_FAILED'
  | 'STOCK_CHANGED'
  | 'FABRIC_CONSUMED'
  | 'PRODUCT_UPDATED'
  | 'MEASUREMENT_APPROVED'
  | 'EMPLOYEE_ASSIGNED'
  | 'PRODUCTION_UPDATED'
  | 'ORDER_DELIVERED'
  | 'DEMO_RESET';

export interface DemoDomainEvent {
  type: DemoDomainEventType;
  cycleId: string;
  entityId?: string;
  timestamp: string;
  originTabId: string;
  nonce: string;
}

type Listener = (event: DemoDomainEvent) => void;

const listeners = new Set<Listener>();
let localTabId: string | null = null;

export function getTabId(): string {
  if (!localTabId) {
    localTabId = `tab-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
  }
  return localTabId;
}

export function subscribeDemoEvents(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitLocalDemoEvent(event: DemoDomainEvent): void {
  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      // Isolate listener exceptions so one subscriber never breaks others
    }
  }
}

export function buildDemoEvent(
  type: DemoDomainEventType,
  cycleId: string,
  entityId?: string,
): DemoDomainEvent {
  return {
    type,
    cycleId,
    entityId,
    timestamp: new Date().toISOString(),
    originTabId: getTabId(),
    nonce: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  };
}
