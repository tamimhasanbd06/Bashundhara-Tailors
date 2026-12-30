import { STORAGE_KEYS, writeStorageJson } from '../../services/localStorageStore';
import { getDemoDbConfig } from './configuration';
import {
  buildDemoEvent,
  DemoDomainEvent,
  DemoDomainEventType,
  emitLocalDemoEvent,
  getTabId,
} from './events';

const CHANNEL_NAME = 'bt-demo-db-sync-v1';
const seenNonces = new Set<string>();
const MAX_NONCES = 200;

let channel: BroadcastChannel | null = null;
let storageBound = false;

function markNonce(nonce: string): boolean {
  if (seenNonces.has(nonce)) return false;
  seenNonces.add(nonce);
  if (seenNonces.size > MAX_NONCES) {
    const oldest = seenNonces.values().next().value;
    if (oldest) seenNonces.delete(oldest);
  }
  return true;
}

function handleIncomingEvent(event: DemoDomainEvent | null | undefined): void {
  if (!event || typeof event !== 'object' || !event.nonce || !event.type) return;
  if (!markNonce(event.nonce)) return;
  emitLocalDemoEvent(event);
}

export function initDemoTabSync(): () => void {
  if (typeof window === 'undefined') return () => {};
  const cfg = getDemoDbConfig();
  if (!cfg.syncTabs) return () => {};

  if (!channel && typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (e) => {
        const incoming = e.data as DemoDomainEvent | null | undefined;
        if (incoming?.originTabId === getTabId()) return;
        handleIncomingEvent(incoming);
      };
    } catch {
      channel = null;
    }
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEYS.demoSyncPing || !e.newValue) return;
    try {
      const parsed = JSON.parse(e.newValue) as DemoDomainEvent;
      if (parsed.originTabId === getTabId()) return;
      handleIncomingEvent(parsed);
    } catch {
      // ignore malformed sync ping
    }
  };

  if (!storageBound) {
    window.addEventListener('storage', onStorage);
    storageBound = true;
  }

  return () => {
    if (storageBound) {
      window.removeEventListener('storage', onStorage);
      storageBound = false;
    }
  };
}

export function publishDemoEvent(
  type: DemoDomainEventType,
  cycleId: string,
  entityId?: string,
): DemoDomainEvent {
  const event = buildDemoEvent(type, cycleId, entityId);
  markNonce(event.nonce);
  emitLocalDemoEvent(event);

  if (typeof window !== 'undefined' && getDemoDbConfig().syncTabs) {
    try {
      if (channel) {
        channel.postMessage(event);
      }
    } catch {
      // Fall through to storage fallback
    }
    try {
      writeStorageJson(STORAGE_KEYS.demoSyncPing, event);
    } catch {
      // ignore quota/private mode errors
    }
  }
  return event;
}
