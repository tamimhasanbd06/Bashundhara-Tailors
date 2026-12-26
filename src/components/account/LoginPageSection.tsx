import { FormEvent, useEffect, useState } from 'react';
import { ArrowRight, KeyRound, RotateCcw, ShieldAlert } from 'lucide-react';
import { tailorService } from '../../services';
import { DemoAuthAccountPreview } from '../../services/contracts';
import { authenticateFromAuthJson } from '../../services/erpStore';
import { t } from '../../services/i18n';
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
export function LoginPageSection() {
  const {
    route,
    navigate,
    session,
    loginWithCredentials,
    switchRole,
    logout,
    resetDemo,
    showToast,
    locale,
  } = useApp();

  const [demoAccounts, setDemoAccounts] = useState<DemoAuthAccountPreview[]>([]);
  const [roleGroupTab, setRoleGroupTab] = useState<'all' | 'admin' | 'employee' | 'customer'>('all');
  const [identifier, setIdentifier] = useState('');
  const [pin, setPin] = useState('');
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

    const cleanId = sanitizeTextInput(identifier, { maxLength: 80 });
    const cleanPin = sanitizeTextInput(pin, { maxLength: 16 });
    if (!cleanId || !cleanPin) {
      setError('মোবাইল/ইমেইল এবং ডেমো পিন উভয়ই লিখুন।');
      return;
    }

    setBusyKey('form');
    setError(null);
    try {
      if (roleGroupTab !== 'all') {
        const erpMatch = authenticateFromAuthJson(cleanId, cleanPin, roleGroupTab);
        if (!erpMatch) {
          setError(
            t(
              locale,
              `নির্বাচিত ভূমিকা (${roleGroupTab}) অনুযায়ী ইমেইল/ফোন ও পাসওয়ার্ড মেলেনি।`,
              `Credentials do not match the selected ${roleGroupTab} role.`,
            ),
          );
          setBusyKey(null);
          return;
        }
      }
      const nextSession = await loginWithCredentials(cleanId, cleanPin);
      const fallback =
        nextSession.role === 'customer'
          ? '/account'
          : nextSession.role === 'owner' || nextSession.role === 'manager'
            ? '/admin'
            : '/employee';
      const safeTarget = resolvePostLoginTarget(route.params.next, nextSession.role, fallback);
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
    <div className="max-w-[960px] mx-auto px-4 md:px-6 py-10 md:py-14 space-y-8">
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
          <span className="font-semibold text-ink">ডেমো নিরাপত্তা নোট:</span>{' '}
          কোনো বাস্তব ব্যাকএন্ড অথেনটিকেশন বা আসল পাসওয়ার্ড এখানে নেই। গ্রাহক ১ ও গ্রাহক ২-এর তথ্য এবং কর্মীদের অনুমতি (RBAC) সম্পূর্ণ আলাদা রাখা হয়েছে।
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

      {/* মোবাইল / ইমেইল ও ডেমো পিন দিয়ে লগইন ফর্ম */}
      <section className="border border-line bg-ivory-surface rounded-[14px] p-5 md:p-6 space-y-5">
        <div className="flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-forest" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-ink">
            মোবাইল বা ইমেইল ও ডেমো পিন দিয়ে প্রবেশ
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-line pb-3">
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
              className={`px-3.5 min-h-[38px] rounded-[8px] text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                roleGroupTab === key
                  ? 'bg-forest text-white'
                  : 'text-ink-muted hover:text-ink hover:bg-forest-soft/70'
              }`}
            >
              {t(locale, bn, en)}
            </button>
          ))}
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
            <CustomInput
              label="ডেমো পিন"
              type="password"
              inputMode="numeric"
              placeholder="ডিফল্ট পিন: 1234"
              value={pin}
              onValueChange={setPin}
              required
              autoComplete="current-password"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={busyKey !== null}>
              {busyKey === 'form' ? 'যাচাই হচ্ছে...' : 'প্রবেশ করুন'}
            </Button>
            {demoAccounts.slice(0, 3).map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => fillCredentials(acc)}
                className="text-xs px-3 min-h-[40px] rounded-[8px] border border-line text-ink-muted hover:border-forest hover:text-ink transition-colors cursor-pointer"
              >
                {acc.email} ({acc.demoPinHint})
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

      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-ink">দ্রুত গ্রাহক হিসেবে প্রবেশ</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {customerCards.map((opt) => {
            const key = `${opt.role}-${opt.customerId ?? ''}`;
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
          দ্রুত দপ্তর ও কর্মী হিসেবে প্রবেশ
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {staffCards.map((opt) => {
            const key = `${opt.role}-${opt.customerId ?? ''}`;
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
