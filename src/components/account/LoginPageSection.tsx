import { useState } from 'react';
import { ArrowRight, RotateCcw, ShieldAlert } from 'lucide-react';
import { useApp } from '../../state/AppContext';
import { DemoNotice } from '../DesignPrimitives';
import {
  DEMO_CUSTOMER_OPTIONS,
  DEMO_STAFF_OPTIONS,
  DemoAccountOption,
  resolvePostLoginTarget,
} from './accountHelpers';

/**
 * বসুন্ধরা টেইলার্স — ০৬-অ্যাকাউন্ট / ডেমো প্রবেশদ্বার (/login)
 * বাস্তব পাসওয়ার্ড বা ওটিপি নেই; কেবল MockTailorAdapter রোল-সুইচ।
 * UI থেকে সরাসরি fetch বা localStorage নিষিদ্ধ।
 */
export function LoginPageSection() {
  const { route, navigate, session, switchRole, logout, resetDemo, showToast } = useApp();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = async (option: DemoAccountOption) => {
    const key = `${option.role}-${option.customerId ?? ''}`;
    setBusyKey(key);
    setError(null);
    try {
      await switchRole(option.role, option.customerId);
      const safeTarget = resolvePostLoginTarget(route.params.next, option.role, option.targetPath);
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

  return (
    <div className="max-w-[960px] mx-auto px-4 md:px-6 py-10 md:py-14 space-y-8">
      <div className="space-y-2 border-b border-line pb-6">
        <p className="text-xs font-medium tracking-wide text-forest">ডেমো প্রবেশদ্বার</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-ink">
          ভূমিকা নির্বাচন করে প্রবেশ করুন
        </h1>
        <p className="text-sm md:text-base text-ink-muted max-w-[680px]">
          এটি নমুনা সংস্করণ। কোনো বাস্তব পাসওয়ার্ড, ওটিপি বা ব্যাকএন্ড অথেনটিকেশন চালু নেই। নিচের যেকোনো ভূমিকা বেছে নিয়ে গ্রাহক হিসাব বা দপ্তর প্যানেল পরীক্ষা করতে পারবেন।
        </p>
      </div>

      <div className="border border-gold-border bg-ivory-surface rounded-[14px] p-4 md:p-5 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-forest shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm text-ink-muted leading-relaxed">
          <span className="font-semibold text-ink">নিরাপত্তা ও তথ্য বিভাজন নোট:</span>{' '}
          চূড়ান্ত সংস্করণে মোবাইল ওটিপি ও সার্ভার-ভিত্তিক ভূমিকা যাচাই যুক্ত হবে। বর্তমান ডেমোতেও গ্রাহক ১ ও গ্রাহক ২-এর তথ্য সম্পূর্ণ আলাদা রাখা হয়েছে।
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
              onClick={() => navigate(session.role === 'customer' ? '/account' : '/desk')}
              className="bg-forest hover:bg-forest-hover text-white px-4 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {session.role === 'customer' ? 'আমার অ্যাকাউন্টে যান' : 'দপ্তর প্যানেলে যান'}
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
        <h2 className="font-display text-xl font-semibold text-ink">গ্রাহক হিসেবে প্রবেশ</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEMO_CUSTOMER_OPTIONS.map((opt) => {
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
        <h2 className="font-display text-xl font-semibold text-ink">দপ্তর ও কর্মী হিসেবে প্রবেশ</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {DEMO_STAFF_OPTIONS.map((opt) => {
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
