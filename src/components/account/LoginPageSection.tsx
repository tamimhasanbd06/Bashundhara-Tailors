import { FormEvent, useEffect, useState } from 'react';
import { ArrowRight, Eye, EyeOff, KeyRound, RotateCcw, ShieldAlert } from 'lucide-react';
import { tailorService } from '../../services';
import { DemoAuthAccountPreview } from '../../services/contracts';
import { UserRole } from '../../domain/types';
import { t } from '../../services/i18n';
import { setInMemoryAuthToken } from '../../services/serverSession';
import { useApp } from '../../state/AppContext';
import { Button, DemoNotice } from '../DesignPrimitives';
import { CustomInput, sanitizeTextInput } from '../forms';
import {
  DEMO_CUSTOMER_OPTIONS,
  DEMO_STAFF_OPTIONS,
  DemoAccountOption,
  resolvePostLoginTarget,
} from './accountHelpers';

/**
 * বসুন্ধরা টেইলার্স — ০৬-অ্যাকাউন্ট / ডেমো প্রবেশদ্বার (/login)
 * একক ডেমো প্রবেশ উৎস: src/data/auth-users.json (tailorService পোর্টের মাধ্যমে)।
 * সফল সেশন কেন্দ্রীয় স্টোরেজ সহায়ক দিয়ে ব্রাউজারে সংরক্ষিত থাকে।
 */
export function LoginPageSection({
  defaultRoleGroup = 'all',
}: {
  defaultRoleGroup?: 'all' | 'admin' | 'employee' | 'customer';
} = {}) {
  const {
    route,
    navigate,
    session,
    loginWithCredentials,
    applyServerSession,
    switchRole,
    logout,
    resetDemo,
    showToast,
    locale,
  } = useApp();

  const [demoAccounts, setDemoAccounts] = useState<DemoAuthAccountPreview[]>([]);
  const [roleGroupTab, setRoleGroupTab] = useState<'all' | 'admin' | 'employee' | 'customer'>(
    defaultRoleGroup,
  );
  const [identifier, setIdentifier] = useState('');
  const [pin, setPin] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    tailorService
      .listDemoAuthAccounts()
      .then((list) => {
        if (active) setDemoAccounts(list);
      })
      .catch(() => {
        if (active) setDemoAccounts([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const customerAccounts = demoAccounts.filter((a) => a.role === 'customer');
  const staffAccounts = demoAccounts.filter((a) => a.role !== 'customer');

  const handleCredentialSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busyKey !== null) return;

    const cleanId = sanitizeTextInput(identifier, { maxLength: 120 });
    const cleanPassword = pin;
    if (!cleanId || !cleanPassword.trim()) {
      setError(
        t(
          locale,
          'ইমেইল/মোবাইল নম্বর এবং পাসওয়ার্ড উভয়ই লিখুন।',
          'Please enter both email/phone and password.',
        ),
      );
      return;
    }

    setBusyKey('form');
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        credentials: 'include',
        body: JSON.stringify({
          identifier: cleanId,
          password: cleanPassword,
          roleGroup: roleGroupTab === 'all' ? undefined : roleGroupTab,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        user?: {
          id: string;
          role: string;
          role_group: 'admin' | 'employee' | 'customer';
          customer_id?: string;
          name_bn: string;
          redirect_path?: string;
        };
      };

      if (!res.ok || !payload.user) {
        setError(
          payload.error ||
            t(
              locale,
              'ইমেইল/ফোন নম্বর ও পাসওয়ার্ড যাচাই করুন।',
              'Please verify your email/phone and password.',
            ),
        );
        return;
      }

      // Cookie-based session: server sets HttpOnly cookie; clear any stale in-memory token copy.
      setInMemoryAuthToken(null);

      let mappedRole: UserRole = 'customer';
      try {
        const nextSession = await loginWithCredentials(cleanId, cleanPassword);
        mappedRole = nextSession.role;
      } catch {
        // Dynamically created server employees may not exist in the static mock JSON.
        const rawRole = payload.user.role;
        mappedRole =
          rawRole === 'owner' ||
          rawRole === 'manager' ||
          rawRole === 'master' ||
          rawRole === 'cutting' ||
          rawRole === 'tailor' ||
          rawRole === 'qc' ||
          rawRole === 'cashier' ||
          rawRole === 'delivery' ||
          rawRole === 'customer'
            ? rawRole
            : payload.user.role_group === 'admin'
              ? 'owner'
              : payload.user.role_group === 'employee'
                ? 'tailor'
                : 'customer';
        applyServerSession({
          id: payload.user.id,
          role: mappedRole,
          customerId: payload.user.customer_id,
          displayName: payload.user.name_bn,
          roleLabelBn:
            payload.user.role_group === 'admin'
              ? 'অ্যাডমিন'
              : payload.user.role_group === 'employee'
                ? 'এমপ্লয়ি'
                : 'গ্রাহক',
        });
      }

      const fallback =
        mappedRole === 'customer'
          ? '/account'
          : mappedRole === 'owner' || mappedRole === 'manager'
            ? '/admin'
            : '/employee';
      const safeTarget = resolvePostLoginTarget(route.params.next, mappedRole, fallback);
      navigate(safeTarget);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'প্রবেশ করা যায়নি। মোবাইল/ইমেইল ও পিন যাচাই করুন।',
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleSelect = async (option: DemoAccountOption) => {
    const key = `${option.role}-${option.customerId ?? ''}`;
    setBusyKey(key);
    setError(null);
    try {
      setInMemoryAuthToken(null);
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        credentials: 'include',
      }).catch(() => undefined);
      await switchRole(option.role, option.customerId);
      const roleHome =
        option.role === 'customer'
          ? '/account'
          : option.role === 'owner' || option.role === 'manager'
            ? '/admin'
            : '/employee';
      const safeTarget = resolvePostLoginTarget(route.params.next, option.role, roleHome);
      navigate(safeTarget);
    } catch {
      setError('ভূমিকা পরিবর্তন করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setBusyKey(null);
    }
  };

  const handleLogout = async () => {
    setBusyKey('logout');
    setError(null);
    try {
      await logout();
      showToast('অ্যাকাউন্ট থেকে বের হয়েছেন');
    } catch {
      setError('বের হতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setBusyKey(null);
    }
  };

  const handleReset = async () => {
    setBusyKey('reset');
    setError(null);
    try {
      await resetDemo();
      showToast('নমুনা তথ্য প্রাথমিক অবস্থায় ফিরে এসেছে');
    } catch {
      setError('নমুনা তথ্য রিসেট করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setBusyKey(null);
    }
  };

  const fillCredentials = (acc: DemoAuthAccountPreview) => {
    setIdentifier(acc.email);
    setPin(acc.demoPinHint);
    setError(null);
  };

  const customerCards: DemoAccountOption[] =
    customerAccounts.length > 0
      ? customerAccounts.map((a) => ({
          role: a.role,
          customerId: a.customerId,
          titleBn: a.displayNameBn,
          subtitleBn: a.subtitleBn,
          targetPath: a.redirectPath,
        }))
      : [...DEMO_CUSTOMER_OPTIONS];

  const staffCards: DemoAccountOption[] =
    staffAccounts.length > 0
      ? staffAccounts.map((a) => ({
          role: a.role,
          titleBn: a.displayNameBn,
          subtitleBn: a.subtitleBn,
          targetPath: a.redirectPath,
        }))
      : [...DEMO_STAFF_OPTIONS];

  return (
    <div className="max-w-[var(--container-max-width)] mx-auto px-4 sm:px-6 lg:px-10 py-10 md:py-14 space-y-8">
      <div className="space-y-2 border-b border-line pb-6">
        <p className="text-xs font-medium tracking-wide text-forest">ডেমো প্রবেশদ্বার</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-ink">
          অ্যাকাউন্ট বা দপ্তর প্যানেলে প্রবেশ করুন
        </h1>
        <p className="text-sm md:text-base text-ink-muted max-w-[680px]">
          সব ডেমো প্রবেশ তথ্য <code className="text-xs bg-ivory px-1.5 py-0.5 rounded">auth-users.json</code> ফাইল থেকে যাচাই হয়। সফল লগইনের সেশন ও কাস্টম অর্ডারের ড্রাফট কেন্দ্রীয় স্টোরেজের মাধ্যমে সংরক্ষিত থাকে।
        </p>
      </div>

      <div className="border border-gold-border bg-ivory-surface rounded-[14px] p-4 md:p-5 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-forest shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm text-ink-muted leading-relaxed">
          <span className="font-semibold text-ink">সার্ভার নিরাপত্তা নোট:</span>{' '}
          ফর্ম লগইন সার্ভারের প্রাইভেট <code className="text-xs bg-ivory px-1 rounded">login.json</code> ফাইলে সংরক্ষিত হ্যাশড পাসওয়ার্ডের মাধ্যমে যাচাই হয় এবং নিরাপদ <code className="text-xs bg-ivory px-1 rounded">HttpOnly</code> সেশন কুকি ইস্যু করে। লগআউটে সার্ভার-সাইড সেশন বাতিল হয়।
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-[10px] border border-danger/40 bg-danger-soft text-danger text-sm"
        >
          {error}
        </div>
      )}

      {/* ইমেইল / মোবাইল ও পূর্ণ পাসওয়ার্ড দিয়ে লগইন ফর্ম */}
      <section className="border border-line bg-ivory-surface rounded-[14px] p-5 md:p-6 space-y-5">
        <div className="flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-forest" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-ink">
            {t(locale, 'ইমেইল বা মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে প্রবেশ', 'Sign In with Email/Phone & Password')}
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex flex-wrap gap-1.5">
            {([
              ['all', 'সব ভূমিকা', 'All Roles'],
              ['admin', 'অ্যাডমিন', 'Admin'],
              ['employee', 'এমপ্লয়ি', 'Employee'],
              ['customer', 'কাস্টমার', 'Customer'],
            ] as const).map(([key, bn, en]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setRoleGroupTab(key);
                  setError(null);
                }}
                className={`px-3.5 min-h-[40px] rounded-[8px] text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                  roleGroupTab === key
                    ? 'bg-forest text-white'
                    : 'text-ink-muted hover:text-ink hover:bg-forest-soft/70'
                }`}
              >
                {t(locale, bn, en)}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <a href="/login/admin" className="text-forest underline underline-offset-4 hover:text-forest-hover py-1">
              {t(locale, 'অ্যাডমিন পোর্টাল', 'Admin Login')}
            </a>
            <span className="text-ink-muted" aria-hidden="true">/</span>
            <a href="/login/employee" className="text-forest underline underline-offset-4 hover:text-forest-hover py-1">
              {t(locale, 'এমপ্লয়ি পোর্টাল', 'Employee Login')}
            </a>
            <span className="text-ink-muted" aria-hidden="true">/</span>
            <a href="/login/customer" className="text-forest underline underline-offset-4 hover:text-forest-hover py-1">
              {t(locale, 'কাস্টমার পোর্টাল', 'Customer Login')}
            </a>
          </div>
        </div>

        <form onSubmit={(e) => void handleCredentialSubmit(e)} noValidate className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CustomInput
              label="ইমেইল (প্রধান) অথবা মোবাইল নম্বর"
              placeholder="admin@gmail.com / employee@gmail.com / customer@gmail.com"
              value={identifier}
              onValueChange={setIdentifier}
              clearable
              required
              autoComplete="username"
            />
            <div className="relative">
              <CustomInput
                label={t(locale, 'পাসওয়ার্ড', 'Password')}
                type={showPassword ? 'text' : 'password'}
                maxLength={128}
                placeholder={t(locale, 'আপনার পাসওয়ার্ড লিখুন', 'Enter your password')}
                value={pin}
                onValueChange={setPin}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? t(locale, 'পাসওয়ার্ড লুকান', 'Hide password')
                    : t(locale, 'পাসওয়ার্ড দেখুন', 'Show password')
                }
                className="absolute right-1.5 bottom-[2px] inline-flex items-center justify-center min-h-[42px] min-w-[42px] rounded-[8px] text-ink-muted hover:text-ink hover:bg-forest-soft/60 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={busyKey !== null}>
              {busyKey === 'form'
                ? t(locale, 'যাচাই হচ্ছে...', 'Verifying...')
                : t(locale, 'প্রবেশ করুন', 'Sign In')}
            </Button>
            {(process.env.NEXT_PUBLIC_DEMO_MODE === 'true' || process.env.NODE_ENV !== 'production') &&
              demoAccounts.slice(0, 3).map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => fillCredentials(acc)}
                  className="text-xs px-3 min-h-[40px] rounded-[8px] border border-line text-ink-muted hover:border-forest hover:text-ink transition-colors cursor-pointer"
                >
                  {acc.email} (Demo)
                </button>
              ))}
          </div>
        </form>
      </section>

      {session.role !== 'guest' && (
        <div className="border border-line bg-ivory-surface rounded-[14px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm">
            <span className="text-ink-muted">বর্তমান প্রবেশ:</span>{' '}
            <span className="font-semibold text-ink">{session.displayName}</span>
            <span className="mx-2 text-ink-subtle">·</span>
            <span className="text-forest font-medium">{session.roleLabelBn}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() =>
                navigate(
                  session.role === 'customer'
                    ? '/account'
                    : session.role === 'owner' || session.role === 'manager'
                      ? '/admin'
                      : '/employee',
                )
              }
              className="bg-forest hover:bg-forest-hover text-white px-4 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {session.role === 'customer'
                ? 'আমার অ্যাকাউন্টে যান'
                : session.role === 'owner' || session.role === 'manager'
                  ? 'অ্যাডমিন প্যানেলে যান'
                  : 'এমপ্লয়ি প্যানেলে যান'}
            </button>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void handleLogout()}
              className="border border-line-strong text-ink px-4 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap hover:bg-ivory cursor-pointer disabled:opacity-60"
            >
              বের হয়ে যান
            </button>
          </div>
        </div>
      )}

      {(process.env.NEXT_PUBLIC_DEMO_MODE === 'true' || process.env.NODE_ENV !== 'production') && (
        <>
          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-ink">দ্রুত গ্রাহক হিসেবে প্রবেশ (Demo)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customerCards.map((opt, idx) => {
                const key = `${opt.role}-${opt.customerId ?? ''}-${opt.titleBn}-${idx}`;
                const isCurrent =
                  session.role === 'customer' && session.customerId === opt.customerId;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={busyKey !== null}
                    aria-current={isCurrent ? 'true' : undefined}
                    onClick={() => void handleSelect(opt)}
                    className={`text-left border rounded-[14px] p-5 min-h-[96px] flex flex-col justify-between gap-3 transition-colors cursor-pointer disabled:opacity-60 ${
                      isCurrent
                        ? 'border-forest bg-forest-soft'
                        : 'border-line bg-ivory-surface hover:border-forest'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-lg text-ink flex items-center justify-between gap-2">
                        <span>{opt.titleBn}</span>
                        <ArrowRight className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                      </div>
                      <p className="text-sm text-ink-muted mt-1">{opt.subtitleBn}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-ink">
              দ্রুত দপ্তর ও কর্মী হিসেবে প্রবেশ (Demo)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {staffCards.map((opt, idx) => {
                const key = `${opt.role}-${opt.customerId ?? ''}-${opt.titleBn}-${idx}`;
                const isCurrent = session.role === opt.role;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={busyKey !== null}
                    aria-current={isCurrent ? 'true' : undefined}
                    onClick={() => void handleSelect(opt)}
                    className={`text-left border rounded-[14px] p-4 min-h-[84px] flex flex-col justify-between transition-colors cursor-pointer disabled:opacity-60 ${
                      isCurrent
                        ? 'border-forest bg-forest-soft'
                        : 'border-line bg-ivory-surface hover:border-forest'
                    }`}
                  >
                    <div className="font-semibold text-base text-ink flex items-center justify-between gap-2">
                      <span>{opt.titleBn}</span>
                      <ArrowRight className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-ink-muted mt-1 leading-relaxed">{opt.subtitleBn}</p>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      <div className="pt-6 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-ink-muted">
          পরীক্ষামূলক পরিবর্তন মুছে ফেলে প্রাথমিক নমুনা তথ্যে ফিরতে চাইলে নিচের বাটন চাপুন।
        </p>
        <button
          type="button"
          disabled={busyKey !== null}
          onClick={() => void handleReset()}
          className="inline-flex items-center justify-center gap-2 border border-line-strong bg-ivory-surface hover:border-forest text-ink px-4 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer disabled:opacity-60"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>{busyKey === 'reset' ? 'রিসেট হচ্ছে...' : 'নমুনা তথ্য রিসেট করুন'}</span>
        </button>
      </div>

      <DemoNotice />
    </div>
  );
}
