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
  readStorageJson,
  STORAGE_KEYS,
  writeStorageJson,
} from '../../services/localStorageStore';
import {
  BT_PWA_VERSION,
  checkServerReachable,
  clearAppPublicCaches,
  DEFAULT_NOTIFICATION_PREFS,
  getActiveSwVersion,
  getNotificationPermissionState,
  getPublicCacheSummary,
  isAndroidDevice,
  isIosDevice,
  isSafariBrowser,
  isStandaloneDisplay,
  isVapidConfigured,
  NotificationPrefs,
  registerAppServiceWorker,
  syncAppBadge,
} from '../../services/pwaManager';
import { useApp } from '../../state/AppContext';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

interface PwaContextValue {
  swVersion: string;
  swRegistered: boolean;
  updateAvailable: boolean;
  applyUpdate: () => void;
  checkForUpdates: () => Promise<'updated' | 'up-to-date' | 'unavailable'>;
  isOnline: boolean;
  justReconnected: boolean;
  dismissReconnected: () => void;
  isInstalled: boolean;
  canPromptInstall: boolean;
  isIos: boolean;
  isAndroid: boolean;
  isSafari: boolean;
  installPromptDismissed: boolean;
  dismissInstallPrompt: (days?: number) => void;
  promptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  iosGuideOpen: boolean;
  openIosGuide: () => void;
  closeIosGuide: () => void;
  notificationPermission: NotificationPermission | 'unsupported';
  vapidReady: boolean;
  notifPrefs: NotificationPrefs;
  updateNotifPrefs: (next: Partial<NotificationPrefs>) => void;
  requestNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>;
  cacheSummary: { cacheCount: number; entryCount: number };
  refreshCacheSummary: () => Promise<void>;
  clearSafeCaches: () => Promise<number>;
}

const PwaContext = createContext<PwaContextValue | null>(null);

export function PwaProvider({ children }: { children: ReactNode }) {
  const { cart } = useApp();
  const [swVersion, setSwVersion] = useState(BT_PWA_VERSION);
  const [swRegistered, setSwRegistered] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [justReconnected, setJustReconnected] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installPromptDismissed, setInstallPromptDismissed] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isSafari, setIsSafari] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >('unsupported');
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [cacheSummary, setCacheSummary] = useState({ cacheCount: 0, entryCount: 0 });

  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const userRequestedUpdateRef = useRef(false);

  const refreshCacheSummary = useCallback(async () => {
    const summary = await getPublicCacheSummary();
    setCacheSummary(summary);
  }, []);

  // Client environment initialization
  useEffect(() => {
    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    setIsInstalled(isStandaloneDisplay());
    setIsIos(isIosDevice());
    setIsAndroid(isAndroidDevice());
    setIsSafari(isSafariBrowser());
    setNotificationPermission(getNotificationPermissionState());

    const savedPrefs = readStorageJson<NotificationPrefs>(
      STORAGE_KEYS.pwaNotifPrefs,
      DEFAULT_NOTIFICATION_PREFS,
    );
    setNotifPrefs({
      orderUpdates: Boolean(savedPrefs.orderUpdates),
      fittingReminders: Boolean(savedPrefs.fittingReminders),
      promotions: Boolean(savedPrefs.promotions),
    });

    const dismissedUntil = readStorageJson<number>(STORAGE_KEYS.pwaInstallDismissedUntil, 0);
    setInstallPromptDismissed(typeof dismissedUntil === 'number' && dismissedUntil > Date.now());

    void refreshCacheSummary();
  }, [refreshCacheSummary]);

  // Listen to install prompt & appinstalled events
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setIosGuideOpen(false);
    };

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null;
    const handleDisplayChange = () => {
      setIsInstalled(isStandaloneDisplay());
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mq?.addEventListener?.('change', handleDisplayChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mq?.removeEventListener?.('change', handleDisplayChange);
    };
  }, []);

  // Track online/offline transitions with real server health confirmation on reconnect
  useEffect(() => {
    const handleOffline = () => {
      setIsOnline(false);
      setJustReconnected(false);
    };

    const handleOnline = async () => {
      const reachable = await checkServerReachable();
      if (reachable) {
        setIsOnline(true);
        setJustReconnected(true);
      } else {
        setIsOnline(false);
      }
    };

    const handleOnlineEvent = () => {
      void handleOnline();
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnlineEvent);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnlineEvent);
    };
  }, []);

  // Register Service Worker in production builds and monitor updates
  useEffect(() => {
    let cancelled = false;
    const handleControllerChange = () => {
      // Only reload when the user explicitly clicked "Update Now" to prevent reload loops
      if (userRequestedUpdateRef.current) {
        userRequestedUpdateRef.current = false;
        window.location.reload();
      }
    };

    const initSw = async () => {
      const reg = await registerAppServiceWorker();
      if (!reg || cancelled) return;
      registrationRef.current = reg;
      setSwRegistered(true);

      const ver = await getActiveSwVersion(reg);
      if (!cancelled) setSwVersion(ver);

      if (reg.waiting && navigator.serviceWorker.controller) {
        setWaitingWorker(reg.waiting);
      }

      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            setWaitingWorker(installing);
          }
        });
      });

      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    };

    void initSw();

    return () => {
      cancelled = true;
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      }
    };
  }, []);

  // Sync Badging API with live cart quantity
  useEffect(() => {
    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    void syncAppBadge(totalQty);
  }, [cart]);

  const applyUpdate = useCallback(() => {
    if (!waitingWorker) return;
    userRequestedUpdateRef.current = true;
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  }, [waitingWorker]);

  const checkForUpdates = useCallback(async (): Promise<
    'updated' | 'up-to-date' | 'unavailable'
  > => {
    const reg = registrationRef.current;
    if (!reg) return 'unavailable';
    try {
      await reg.update();
      if (reg.waiting) {
        setWaitingWorker(reg.waiting);
        return 'updated';
      }
      return 'up-to-date';
    } catch {
      return 'unavailable';
    }
  }, []);

  const dismissInstallPrompt = useCallback((days = 7) => {
    const until = Date.now() + days * 24 * 60 * 60 * 1000;
    writeStorageJson(STORAGE_KEYS.pwaInstallDismissedUntil, until);
    setInstallPromptDismissed(true);
  }, []);

  const promptInstall = useCallback(async (): Promise<
    'accepted' | 'dismissed' | 'unavailable'
  > => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setIsInstalled(true);
          setDeferredPrompt(null);
        }
        return choice.outcome;
      } catch {
        return 'unavailable';
      }
    }
    if (isIos) {
      setIosGuideOpen(true);
      return 'unavailable';
    }
    return 'unavailable';
  }, [deferredPrompt, isIos]);

  const updateNotifPrefs = useCallback((next: Partial<NotificationPrefs>) => {
    setNotifPrefs((prev) => {
      const merged = { ...prev, ...next };
      writeStorageJson(STORAGE_KEYS.pwaNotifPrefs, merged);
      return merged;
    });
  }, []);

  const requestNotificationPermission = useCallback(async (): Promise<
    NotificationPermission | 'unsupported'
  > => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      return result;
    } catch {
      return getNotificationPermissionState();
    }
  }, []);

  const clearSafeCaches = useCallback(async () => {
    const removed = await clearAppPublicCaches();
    await refreshCacheSummary();
    return removed;
  }, [refreshCacheSummary]);

  const value = useMemo<PwaContextValue>(
    () => ({
      swVersion,
      swRegistered,
      updateAvailable: Boolean(waitingWorker),
      applyUpdate,
      checkForUpdates,
      isOnline,
      justReconnected,
      dismissReconnected: () => setJustReconnected(false),
      isInstalled,
      canPromptInstall: Boolean(deferredPrompt),
      isIos,
      isAndroid,
      isSafari,
      installPromptDismissed,
      dismissInstallPrompt,
      promptInstall,
      iosGuideOpen,
      openIosGuide: () => setIosGuideOpen(true),
      closeIosGuide: () => setIosGuideOpen(false),
      notificationPermission,
      vapidReady: isVapidConfigured(),
      notifPrefs,
      updateNotifPrefs,
      requestNotificationPermission,
      cacheSummary,
      refreshCacheSummary,
      clearSafeCaches,
    }),
    [
      swVersion,
      swRegistered,
      waitingWorker,
      applyUpdate,
      checkForUpdates,
      isOnline,
      justReconnected,
      isInstalled,
      deferredPrompt,
      isIos,
      isAndroid,
      isSafari,
      installPromptDismissed,
      dismissInstallPrompt,
      promptInstall,
      iosGuideOpen,
      notificationPermission,
      notifPrefs,
      updateNotifPrefs,
      requestNotificationPermission,
      cacheSummary,
      refreshCacheSummary,
      clearSafeCaches,
    ],
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwa(): PwaContextValue {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error('usePwa must be used inside PwaProvider');
  }
  return ctx;
}
