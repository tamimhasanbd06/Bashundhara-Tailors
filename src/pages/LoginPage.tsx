import { useState } from 'react';
import { RotateCcw, ShieldAlert, ArrowRight } from 'lucide-react';
import { UserRole } from '../domain/types';
import { useApp } from '../state/AppContext';

interface DemoOption {
  role: UserRole;
  customerId?: string;
  titleBn: string;
  subtitleBn: string;
  targetPath: string;
}

const CUSTOMER_OPTIONS: DemoOption[] = [
  {
    role: 'customer',
    customerId: 'C1',
    titleBn: 'রাহুল আহমেদ (গ্রাহক ১)',
    subtitleBn: 'অর্ডার BT-1001 · ২ সদস্য · ৩ পোশাক · আংশিক পরিশোধিত',
    targetPath: '/account',
  },
  {
    role: 'customer',
    customerId: 'C2',
    titleBn: 'ফারহান করিম (গ্রাহক ২)',
    subtitleBn: 'পৃথক গ্রাহক প্রোফাইল · গ্রাহক ১-এর তথ্য দেখতে পারবেন না',
    targetPath: '/account',
  },
];

const STAFF_OPTIONS: DemoOption[] = [
  { role: 'owner', titleBn: 'মালিক', subtitleBn: 'সম্পূর্ণ হিসাব, অর্ডার, মজুত ও সরবরাহকারী', targetPath: '/desk' },
  { role: 'manager', titleBn: 'ম্যানেজার', subtitleBn: 'দৈনন্দিন অর্ডার, টাকা গ্রহণ ও মজুত ব্যবস্থাপনা', targetPath: '/desk' },
  { role: 'sales', titleBn: 'বিক্রয়কর্মী', subtitleBn: 'অর্ডার তালিকা ও অবস্থা পর্যবেক্ষণ', targetPath: '/desk' },
  { role: 'master', titleBn: 'মাস্টার', subtitleBn: 'মাপ যাচাই ও কাজের ধাপ নিয়ন্ত্রণ', targetPath: '/desk' },
  { role: 'cutting', titleBn: 'কাটিং মাস্টার', subtitleBn: 'কাটিংয়ের প্রস্তুতি ও কাপড় ব্যবহারের খাতা', targetPath: '/desk' },
  { role: 'tailor', titleBn: 'দর্জি', subtitleBn: 'সেলাইয়ের কাজ ও অবস্থা হালনাগাদ', targetPath: '/desk' },
  { role: 'qc', titleBn: 'মান পরীক্ষক', subtitleBn: 'মান পরীক্ষা ও প্রস্তুত ঘোষণা', targetPath: '/desk' },
  { role: 'cashier', titleBn: 'ক্যাশিয়ার', subtitleBn: 'কাউন্টার ও ডিজিটাল টাকা গ্রহণ এবং রসিদ', targetPath: '/desk' },
  { role: 'accountant', titleBn: 'হিসাবরক্ষক', subtitleBn: 'বিক্রি, আদায়, বকেয়া ও ক্রয়দর পর্যবেক্ষণ', targetPath: '/desk' },
  { role: 'warehouse', titleBn: 'গুদাম কর্মী', subtitleBn: 'রোল মজুত, গ্রাহকের কাপড় ও সরবরাহকারী তালিকা', targetPath: '/desk' },
  { role: 'delivery', titleBn: 'ডেলিভারি কর্মী', subtitleBn: 'প্রস্তুত পোশাক হস্তান্তর', targetPath: '/desk' },
];

function getSafeLocalNext(nextParam: string | undefined, fallback: string): string {
  if (!nextParam) return fallback;
  if (!nextParam.startsWith('/') || nextParam.startsWith('//')) return fallback;
  if (nextParam.startsWith('/login')) return fallback;
  return nextParam;
}

export function LoginPage() {
  const { route, navigate, session, switchRole, logout, resetDemo } = useApp();
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const handleSelect = async (option: DemoOption) => {
    const key = `${option.role}-${option.customerId ?? ''}`;
    setBusyKey(key);
    try {
      await switchRole(option.role, option.customerId);
      const safeTarget = getSafeLocalNext(route.params.next, option.targetPath);
      navigate(safeTarget);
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
          এটি নমুনা সংস্করণ। কোনো বাস্তব পাসওয়ার্ড বা ওটিপি যাচাই চালু নেই। নিচের যেকোনো ভূমিকা বেছে নিয়ে গ্রাহক হিসাব বা দপ্তর প্যানেল পরীক্ষা করতে পারবেন।
        </p>
      </div>

      <div className="border border-gold-border bg-ivory-surface rounded-lg p-4 md:p-5 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-forest shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm text-ink-muted leading-relaxed">
          <span className="font-semibold text-ink">নিরাপত্তা ও তথ্য বিভাজন নোট:</span>{' '}
          চূড়ান্ত সংস্করণে মোবাইল ওটিপি ও সার্ভার-ভিত্তিক ভূমিকা যাচাই যুক্ত হবে। বর্তমান ডেমোতেও গ্রাহক ১ ও গ্রাহক ২-এর তথ্য সম্পূর্ণ আলাদা রাখা হয়েছে।
        </div>
      </div>

      {session.role !== 'guest' && (
        <div className="border border-line bg-ivory-surface rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm">
            <span className="text-ink-muted">বর্তমান প্রবেশ:</span>{' '}
            <span className="font-semibold text-ink">{session.displayName}</span>
            <span className="mx-2 text-ink-subtle">·</span>
            <span className="text-forest font-medium">{session.roleLabelBn}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate(session.role === 'customer' ? '/account' : '/desk')}
              className="bg-forest text-white px-4 min-h-[44px] rounded-md text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              {session.role === 'customer' ? 'আমার অ্যাকাউন্টে যান' : 'দপ্তর প্যানেলে যান'}
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="border border-line text-ink px-4 min-h-[44px] rounded-md text-sm font-medium whitespace-nowrap hover:bg-ivory cursor-pointer"
            >
              বের হয়ে যান
            </button>
          </div>
        </div>
      )}

      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-ink">গ্রাহক হিসেবে প্রবেশ</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CUSTOMER_OPTIONS.map((opt) => {
            const key = `${opt.role}-${opt.customerId ?? ''}`;
            return (
              <button
                key={key}
                type="button"
                disabled={busyKey !== null}
                onClick={() => handleSelect(opt)}
                className="text-left border border-line hover:border-forest rounded-lg bg-ivory-surface p-5 min-h-[96px] flex flex-col justify-between gap-3 transition-colors cursor-pointer disabled:opacity-60"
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
          {STAFF_OPTIONS.map((opt) => {
            const key = `${opt.role}-${opt.customerId ?? ''}`;
            return (
              <button
                key={key}
                type="button"
                disabled={busyKey !== null}
                onClick={() => handleSelect(opt)}
                className="text-left border border-line hover:border-forest rounded-lg bg-ivory-surface p-4 min-h-[84px] flex flex-col justify-between transition-colors cursor-pointer disabled:opacity-60"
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
          onClick={() => resetDemo()}
          className="inline-flex items-center justify-center gap-2 border border-line bg-ivory-surface hover:border-forest text-ink px-4 min-h-[44px] rounded-md text-sm font-medium whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>নমুনা তথ্য রিসেট করুন</span>
        </button>
      </div>
    </div>
  );
}
