'use client';

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DemoCycleMeta,
  DemoDashboardSnapshot,
  ensureDemoCycleReady,
  executeDemoReset,
  getDemoDashboardSnapshot,
  getDemoDbConfig,
  initDemoTabSync,
  subscribeDemoEvents,
} from '../../lib/demo-db';
import { t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';

interface DemoDbContextValue {
  ready: boolean;
  meta: DemoCycleMeta | null;
  snapshot: DemoDashboardSnapshot | null;
  storageKind: string;
  error: string | null;
  refreshSnapshot: () => Promise<DemoDashboardSnapshot | null>;
  triggerManualReset: () => Promise<DemoCycleMeta>;
}

const DemoDbContext = createContext<DemoDbContextValue | null>(null);

export function DemoDbProvider({ children }: { children: ReactNode }) {
  const { locale, route, showToast } = useApp();
  const [ready, setReady] = useState(false);
  const [meta, setMeta] = useState<DemoCycleMeta | null>(null);
  const [snapshot, setSnapshot] = useState<DemoDashboardSnapshot | null>(null);
  const [storageKind, setStorageKind] = useState<string>('indexeddb');
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const refreshingRef = useRef(false);
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  const refreshSnapshot = useCallback(async (): Promise<DemoDashboardSnapshot | null> => {
    if (refreshingRef.current) return null;
    refreshingRef.current = true;
    try {
      const snap = await getDemoDashboardSnapshot();
      if (!mountedRef.current) return snap;
      setMeta(snap.meta);
      setSnapshot(snap);
      setStorageKind(snap.storageKind);
      setError(null);
      setReady(true);
      return snap;
    } catch (err) {
      if (mountedRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : t(
                localeRef.current,
                'ব্রাউজার ডেমো ডাটাবেজ চালু করা যায়নি।',
                'Unable to initialize browser demo database.',
              ),
        );
        setReady(true);
      }
      return null;
    } finally {
      refreshingRef.current = false;
    }
  }, []);

  const checkCycleAndRefresh = useCallback(
    async (notifyIfExpired = true) => {
      try {
        const res = await ensureDemoCycleReady();
        if (notifyIfExpired && res.wasReset && res.reason === 'expired_24h') {
          showToastRef.current(
            t(
              localeRef.current,
              '২৪ ঘণ্টা পূর্ণ হওয়ায় ডেমো ডাটা স্বয়ংক্রিয়ভাবে রিসেট হয়েছে।',
              'Demo data automatically reset after the 24-hour cycle expired.',
            ),
          );
        }
        await refreshSnapshot();
      } catch (err) {
        if (mountedRef.current) {
          setError(err instanceof Error ? err.message : 'Demo DB check failed');
          setReady(true);
        }
      }
    },
    [refreshSnapshot],
  );

  // Initial startup + cross-tab sync subscription
  useEffect(() => {
    mountedRef.current = true;
    const cfg = getDemoDbConfig();
    if (!cfg.enabled) {
      setReady(true);
      return () => {
        mountedRef.current = false;
      };
    }

    const cleanupTabSync = initDemoTabSync();
    const unsubEvents = subscribeDemoEvents((event) => {
      if (event.type === 'DEMO_RESET') {
        showToastRef.current(
          t(
            localeRef.current,
            'ডেমো ডাটা রিসেট হয়ে নতুন ২৪ ঘণ্টার চক্র শুরু হয়েছে।',
            'Demo data reset — a fresh 24-hour cycle has started.',
          ),
        );
      }
      void refreshSnapshot();
    });

    void checkCycleAndRefresh(true);

    // Expiration checks on focus, visibility change, and lightweight 60s interval
    const onFocus = () => void checkCycleAndRefresh(true);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkCycleAndRefresh(true);
      }
    };
    const timer = window.setInterval(() => {
      void checkCycleAndRefresh(true);
    }, 60_000);

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      mountedRef.current = false;
      cleanupTabSync();
      unsubEvents();
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [checkCycleAndRefresh, refreshSnapshot]);

  // Also check expiration whenever route changes
  useEffect(() => {
    if (!ready) return;
    void ensureDemoCycleReady().then((res) => {
      if (res.wasReset && res.reason === 'expired_24h') {
        showToastRef.current(
          t(
            localeRef.current,
            '২৪ ঘণ্টা পূর্ণ হওয়ায় ডেমো ডাটা স্বয়ংক্রিয়ভাবে রিসেট হয়েছে।',
            'Demo data automatically reset after 24 hours.',
          ),
        );
        void refreshSnapshot();
      }
    });
  }, [route.path, ready, refreshSnapshot]);

  const triggerManualReset = useCallback(async () => {
    const nextMeta = await executeDemoReset('manual_admin');
    await refreshSnapshot();
    return nextMeta;
  }, [refreshSnapshot]);

  const value = useMemo<DemoDbContextValue>(
    () => ({
      ready,
      meta,
      snapshot,
      storageKind,
      error,
      refreshSnapshot,
      triggerManualReset,
    }),
    [ready, meta, snapshot, storageKind, error, refreshSnapshot, triggerManualReset],
  );

  return <DemoDbContext.Provider value={value}>{children}</DemoDbContext.Provider>;
}

export function useDemoDb(): DemoDbContextValue {
  const ctx = useContext(DemoDbContext);
  if (!ctx) {
    throw new Error('useDemoDb must be used inside DemoDbProvider');
  }
  return ctx;
}
