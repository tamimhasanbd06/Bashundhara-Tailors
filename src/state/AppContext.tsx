'use client';

import {
  createContext,
  ReactNode,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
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
import { AppLocale } from '../services/i18n';
import {
  STORAGE_KEYS,
  readStorageJson,
  removeStorageKey,
  writeStorageJson,
} from '../services/localStorageStore';
import { setInMemoryAuthToken } from '../services/serverSession';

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
  applyServerSession: (next: SessionUser) => void;
  switchRole: (role: UserRole, customerId?: string) => Promise<void>;
  logout: () => Promise<void>;
  resetDemo: () => Promise<void>;
  toast: string | null;
  showToast: (message: string) => void;
  clearToast: () => void;
  locale: AppLocale;
  setLocale: (next: AppLocale) => void;
  toggleLocale: () => void;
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

const AppContext = createContext<AppContextValue | null>(null);

function SearchParamsSync({ onSync }: { onSync: (key: string) => void }) {
  const searchParams = useSearchParams();
  const key = searchParams?.toString() ?? '';
  useEffect(() => {
    onSync(key);
  }, [key, onSync]);
  return null;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const [searchKey, setSearchKey] = useState<string>('');

  const route = useMemo<RouteState>(() => {
    const params: Record<string, string> = {};
    if (searchKey) {
      const sp = new URLSearchParams(searchKey);
      sp.forEach((v, k) => {
        params[k] = v;
      });
    }
    return { path: pathname, params };
  }, [pathname, searchKey]);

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
  const [draft, setDraftState] = useState<CustomDraft>(DEFAULT_DRAFT);
  const [toast, setToast] = useState<string | null>(null);
  const [locale, setLocaleState] = useState<AppLocale>('bn');

  // Hydrate custom draft and UI locale after mount to prevent SSR/client hydration mismatch
  useEffect(() => {
    const savedPrefs = readStorageJson<{ locale?: string } | null>(STORAGE_KEYS.uiPrefs, null);
    let cookieLocale: string | null = null;
    if (typeof document !== 'undefined') {
      const m = document.cookie.match(/(?:^|;\s*)bt_locale=(bn|en)(?:;|$)/);
      cookieLocale = m ? m[1] : null;
    }
    const resolved: AppLocale =
      savedPrefs?.locale === 'en' || savedPrefs?.locale === 'bn'
        ? savedPrefs.locale
        : cookieLocale === 'en' || cookieLocale === 'bn'
          ? cookieLocale
          : 'bn';
    setLocaleState(resolved);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = resolved;
      document.cookie = `bt_locale=${resolved}; Path=/; Max-Age=31536000; SameSite=Lax`;
    }
    const saved = readStorageJson<Partial<CustomDraft> | null>(STORAGE_KEYS.customDraft, null);
    if (!saved || typeof saved !== 'object') return;
    setDraftState({
      ...DEFAULT_DRAFT,
      ...saved,
      referencePhotoUrl: null,
      referencePhotoName: null,
    });
  }, []);

  const setLocale = useCallback((next: AppLocale) => {
    setLocaleState(next);
    const existing = readStorageJson<Record<string, unknown>>(STORAGE_KEYS.uiPrefs, {});
    writeStorageJson(STORAGE_KEYS.uiPrefs, { ...existing, locale: next });
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
      document.cookie = `bt_locale=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'bn' ? 'en' : 'bn');
  }, [locale, setLocale]);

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

  const navigate = useCallback(
    (to: string) => {
      const target = to.startsWith('/') ? to : `/${to}`;
      router.push(target);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [router],
  );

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

  const applyServerSession = useCallback(
    (next: SessionUser) => {
      setSession(next);
      resetDraft();
      showToast(`${next.roleLabelBn} হিসেবে প্রবেশ করেছেন`);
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
    setInMemoryAuthToken(null);
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
      credentials: 'include',
    }).catch(() => undefined);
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
        applyServerSession,
        switchRole,
        logout,
        resetDemo,
        toast,
        showToast,
        clearToast,
        locale,
        setLocale,
        toggleLocale,
      }}
    >
      <Suspense fallback={null}>
        <SearchParamsSync onSync={setSearchKey} />
      </Suspense>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
