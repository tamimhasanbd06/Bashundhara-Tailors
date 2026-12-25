import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import {
  CartLine,
  FabricSource,
  GarmentCategory,
  MeasurementMode,
  MeasurementUnit,
  MeasurementValue,
  SessionUser,
  SiteInfo,
  UserRole,
} from '../domain/types';
import { tailorService } from '../services';
import {
  STORAGE_KEYS,
  readStorageJson,
  removeStorageKey,
  writeStorageJson,
} from '../services/localStorageStore';

export interface CustomDraft {
  productId: string;
  category: GarmentCategory;
  wearerId: string;
  wearerNameBn: string;
  fabricSource: FabricSource;
  fabricId?: string;
  customerFabricNote: string;
  design: Record<string, string>;
  specialNote: string;
  referencePhotoUrl: string | null;
  referencePhotoName: string | null;
  measurementMode: MeasurementMode;
  measurementUnit: MeasurementUnit;
  measurementValues: Record<string, MeasurementValue>;
}

export interface RouteState {
  path: string;
  params: Record<string, string>;
}

interface AppContextValue {
  route: RouteState;
  navigate: (to: string) => void;
  site: SiteInfo | null;
  siteLoading: boolean;
  siteError: string | null;
  session: SessionUser;
  cart: CartLine[];
  cartLoading: boolean;
  cartError: string | null;
  draft: CustomDraft;
  setDraft: (updater: (prev: CustomDraft) => CustomDraft) => void;
  resetDraft: (overrides?: Partial<CustomDraft>) => void;
  refreshCart: () => Promise<void>;
  refreshSession: () => Promise<void>;
  reloadShellData: () => Promise<void>;
  loginWithCredentials: (identifier: string, pin: string) => Promise<SessionUser>;
  switchRole: (role: UserRole, customerId?: string) => Promise<void>;
  logout: () => Promise<void>;
  resetDemo: () => Promise<void>;
  toast: string | null;
  showToast: (message: string) => void;
  clearToast: () => void;
}

const DEFAULT_DRAFT: CustomDraft = {
  productId: 'P1',
  category: 'panjabi',
  wearerId: 'W1',
  wearerNameBn: 'নিজের জন্য',
  fabricSource: 'shop',
  fabricId: 'F1',
  customerFabricNote: '',
  design: {
    collar: 'ব্যান্ড কলার',
    sleeve: 'ফুল হাতা',
    cuff: 'সাধারণ কাফ',
    pocket: 'দুই পাশে পকেট',
    button: 'সাধারণ বোতাম',
    fit: 'রেগুলার ফিট',
    embroidery: 'নেই',
  },
  specialNote: '',
  referencePhotoUrl: null,
  referencePhotoName: null,
  measurementMode: 'shop',
  measurementUnit: 'in',
  measurementValues: {},
};

function parseRoute(hashOrPath: string): RouteState {
  const cleaned = hashOrPath.replace(/^#/, '') || '/';
  const [rawPath, queryStr] = cleaned.split('?');
  const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const params: Record<string, string> = {};
  if (queryStr) {
    const sp = new URLSearchParams(queryStr);
    sp.forEach((v, k) => {
      params[k] = v;
    });
  }
  return { path, params };
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<RouteState>(() =>
    typeof window === 'undefined' ? { path: '/', params: {} } : parseRoute(window.location.hash),
  );
  const [site, setSite] = useState<SiteInfo | null>(null);
  const [siteLoading, setSiteLoading] = useState<boolean>(true);
  const [siteError, setSiteError] = useState<string | null>(null);
  const [session, setSession] = useState<SessionUser>({
    id: 'guest',
    role: 'guest',
    displayName: 'অতিথি',
    roleLabelBn: 'অতিথি',
  });
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartLoading, setCartLoading] = useState<boolean>(true);
  const [cartError, setCartError] = useState<string | null>(null);
  const [draft, setDraftState] = useState<CustomDraft>(() => {
    const saved = readStorageJson<Partial<CustomDraft> | null>(STORAGE_KEYS.customDraft, null);
    if (!saved || typeof saved !== 'object') return DEFAULT_DRAFT;
    return {
      ...DEFAULT_DRAFT,
      ...saved,
      referencePhotoUrl: null,
      referencePhotoName: null,
    };
  });
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const refreshCart = useCallback(async () => {
    setCartLoading(true);
    setCartError(null);
    try {
      const list = await tailorService.getCart();
      setCart(list);
    } catch {
      setCartError('ব্যাগের তথ্য লোড করা যায়নি');
    } finally {
      setCartLoading(false);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    const s = await tailorService.getSession();
    setSession(s);
  }, []);

  const reloadShellData = useCallback(async () => {
    setSiteLoading(true);
    setSiteError(null);
    setCartLoading(true);
    setCartError(null);

    const [infoRes, sessRes, cartRes] = await Promise.allSettled([
      tailorService.getSiteInfo(),
      tailorService.getSession(),
      tailorService.getCart(),
    ]);

    if (infoRes.status === 'fulfilled') {
      setSite(infoRes.value);
    } else {
      setSiteError('ঘোষণার তথ্য লোড করা যায়নি');
    }
    setSiteLoading(false);

    if (sessRes.status === 'fulfilled') {
      setSession(sessRes.value);
    }

    if (cartRes.status === 'fulfilled') {
      setCart(cartRes.value);
    } else {
      setCartError('ব্যাগের তথ্য লোড করা যায়নি');
    }
    setCartLoading(false);
  }, []);

  useEffect(() => {
    void reloadShellData();
  }, [reloadShellData]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((to: string) => {
    const target = to.startsWith('/') ? to : `/${to}`;
    window.location.hash = `#${target}`;
    setRoute(parseRoute(target));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const persistDraft = useCallback((next: CustomDraft) => {
    writeStorageJson(STORAGE_KEYS.customDraft, {
      ...next,
      referencePhotoUrl: null,
      referencePhotoName: null,
    });
  }, []);

  const setDraft = useCallback(
    (updater: (prev: CustomDraft) => CustomDraft) => {
      setDraftState((prev) => {
        const next = updater(prev);
        persistDraft(next);
        return next;
      });
    },
    [persistDraft],
  );

  const resetDraft = useCallback(
    (overrides?: Partial<CustomDraft>) => {
      setDraftState((prev) => {
        if (prev.referencePhotoUrl && !overrides?.referencePhotoUrl) {
          URL.revokeObjectURL(prev.referencePhotoUrl);
        }
        const next = { ...DEFAULT_DRAFT, ...overrides };
        if (overrides) {
          persistDraft(next);
        } else {
          removeStorageKey(STORAGE_KEYS.customDraft);
        }
        return next;
      });
    },
    [persistDraft],
  );

  const loginWithCredentials = useCallback(
    async (identifier: string, pin: string): Promise<SessionUser> => {
      const next = await tailorService.loginWithCredentials(identifier, pin);
      setSession(next);
      resetDraft();
      const lines = await tailorService.getCart();
      setCart(lines);
      showToast(`${next.roleLabelBn} হিসেবে প্রবেশ করেছেন (ডেমো)`);
      return next;
    },
    [resetDraft, showToast],
  );

  const switchRole = useCallback(
    async (role: UserRole, customerId?: string) => {
      const next = await tailorService.switchDemoRole(role, customerId);
      setSession(next);
      resetDraft();
      const lines = await tailorService.getCart();
      setCart(lines);
      showToast(`${next.roleLabelBn} হিসেবে প্রবেশ করেছেন (ডেমো)`);
    },
    [resetDraft, showToast],
  );

  const logout = useCallback(async () => {
    const next = await tailorService.logout();
    setSession(next);
    resetDraft();
    const lines = await tailorService.getCart();
    setCart(lines);
    showToast('সফলভাবে বের হয়েছেন');
    navigate('/');
  }, [navigate, resetDraft, showToast]);

  const resetDemo = useCallback(async () => {
    await tailorService.resetDemoData();
    const [sess, lines] = await Promise.all([
      tailorService.getSession(),
      tailorService.getCart(),
    ]);
    setSession(sess);
    setCart(lines);
    resetDraft();
    showToast('নমুনা তথ্য প্রাথমিক অবস্থায় ফিরিয়ে আনা হয়েছে');
  }, [resetDraft, showToast]);

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        site,
        siteLoading,
        siteError,
        session,
        cart,
        cartLoading,
        cartError,
        draft,
        setDraft,
        resetDraft,
        refreshCart,
        refreshSession,
        reloadShellData,
        loginWithCredentials,
        switchRole,
        logout,
        resetDemo,
        toast,
        showToast,
        clearToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
