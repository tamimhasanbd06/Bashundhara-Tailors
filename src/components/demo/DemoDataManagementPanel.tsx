'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import {
  DemoValidationReport,
  exportSanitizedDemoReport,
  getDemoDbConfig,
  getRemainingCycleTime,
  validateDemoIntegrity,
} from '../../lib/demo-db';
import { t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { useDemoDb } from './DemoDbProvider';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDhaka(iso: string | undefined): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dhaka',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function DemoDataManagementPanel() {
  const { locale, showToast } = useApp();
  const { meta, snapshot, storageKind, refreshSnapshot, triggerManualReset } = useDemoDb();
  const cfg = getDemoDbConfig();

  const [remaining, setRemaining] = useState(() => getRemainingCycleTime(meta));
  const [validation, setValidation] = useState<DemoValidationReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    setRemaining(getRemainingCycleTime(meta));
    const timer = window.setInterval(() => {
      setRemaining(getRemainingCycleTime(meta));
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [meta]);

  const handleRefresh = async () => {
    setBusy(true);
    await refreshSnapshot();
    setBusy(false);
    showToast(t(locale, 'ডেমো পরিসংখ্যান হালনাগাদ হয়েছে।', 'Demo statistics refreshed.'));
  };

  const handleValidate = async () => {
    setBusy(true);
    const report = await validateDemoIntegrity();
    setValidation(report);
    setBusy(false);
    showToast(
      report.ok
        ? t(locale, 'ডেমো ডাটার অখণ্ডতা ঠিক আছে।', 'Demo database integrity check passed.')
        : t(locale, `${report.issues.length}টি অসামঞ্জস্য পাওয়া গেছে।`, `Found ${report.issues.length} integrity issue(s).`),
    );
  };

  const handleExport = async () => {
    setBusy(true);
    const json = await exportSanitizedDemoReport();
    setBusy(false);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bashundhara-demo-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(t(locale, 'স্যানিটাইজড ডেমো রিপোর্ট ডাউনলোড হয়েছে।', 'Sanitized demo report exported.'));
  };

  const handleReset = async () => {
    setBusy(true);
    await triggerManualReset();
    setValidation(null);
    setConfirmOpen(false);
    setBusy(false);
    showToast(
      t(
        locale,
        'ডেমো ডাটা রিসেট হয়েছে ও নতুন ২৪ ঘণ্টার চক্র শুরু হয়েছে।',
        'Demo data reset. A fresh 24-hour cycle has started.',
      ),
    );
  };

  const tempProductChanges =
    (snapshot?.productOverrides.length ?? 0) + (snapshot?.customProducts.length ?? 0);

  return (
    <section
      aria-labelledby="bt-demo-mgmt-title"
      className="border border-gold-border/80 rounded-[16px] bg-ivory-surface p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-gold-dark uppercase tracking-wide inline-flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            {t(locale, 'অস্থায়ী ব্রাউজার-লোকাল স্টোরেজ', 'Temporary Browser-Local Storage')}
          </p>
          <h2 id="bt-demo-mgmt-title" className="font-display text-xl sm:text-2xl font-bold text-ink">
            {t(locale, 'ডেমো ডাটা ব্যবস্থাপনা', 'Demo Data Management')}
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            {t(
              locale,
              'সব অস্থায়ী অর্ডার, পেমেন্ট ও স্টক পরিবর্তন প্রতি ২৪ ঘণ্টায় স্বয়ংক্রিয়ভাবে রিসেট হয়। মূল ক্যাটালগ ও ভাষা পছন্দ অপরিবর্তিত থাকে।',
              'Temporary orders, simulated payments, and stock edits auto-reset every 24 hours. Original deployment data and language preferences remain intact.',
            )}
          </p>
        </div>
        <span className="text-xs font-semibold px-3 py-1.5 rounded-[8px] bg-forest-soft text-forest inline-flex items-center gap-1.5">
          <Timer className="w-3.5 h-3.5" aria-hidden="true" />
          {t(
            locale,
            `বাকি: ${remaining.hours} ঘণ্টা ${remaining.minutes} মিনিট`,
            `Remaining: ${remaining.hours}h ${remaining.minutes}m`,
          )}
        </span>
      </div>

      {/* Metadata strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-ivory border border-line rounded-[12px] p-3.5 space-y-1">
          <span className="text-ink-muted block">{t(locale, 'ডেমো মোড ও স্টোরেজ', 'Mode & Storage')}</span>
          <strong className="text-ink block">
            {cfg.enabled ? 'DEMO' : 'PROD'} · {storageKind === 'indexeddb' ? 'IndexedDB' : 'Memory Fallback'}
          </strong>
        </div>
        <div className="bg-ivory border border-line rounded-[12px] p-3.5 space-y-1">
          <span className="text-ink-muted block">{t(locale, 'বর্তমান চক্র ID', 'Active Cycle ID')}</span>
          <strong className="font-mono text-forest block truncate">{meta?.cycle_id ?? '—'}</strong>
        </div>
        <div className="bg-ivory border border-line rounded-[12px] p-3.5 space-y-1">
          <span className="text-ink-muted block">{t(locale, 'সর্বশেষ রিসেট', 'Last Reset (BST)')}</span>
          <strong className="text-ink block">{formatDhaka(meta?.last_reset_at)}</strong>
        </div>
        <div className="bg-ivory border border-line rounded-[12px] p-3.5 space-y-1">
          <span className="text-ink-muted block">{t(locale, 'পরবর্তী স্বয়ংক্রিয় রিসেট', 'Next Auto-Reset (BST)')}</span>
          <strong className="text-ink block">{formatDhaka(meta?.expires_at)}</strong>
        </div>
      </div>

      {/* Counts grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center">
        {[
          [t(locale, 'গ্রাহক', 'Customers'), snapshot?.customers.length ?? 0],
          [t(locale, 'অর্ডার', 'Orders'), snapshot?.orders.length ?? 0],
          [t(locale, 'পেমেন্ট', 'Payments'), snapshot?.payments.length ?? 0],
          [t(locale, 'পণ্য পরিবর্তন', 'Product Edits'), tempProductChanges],
          [t(locale, 'স্টক মুভমেন্ট', 'Stock Moves'), snapshot?.stockMovements.length ?? 0],
          [t(locale, 'ব্যবহৃত জায়গা', 'Est. Storage'), formatBytes(snapshot?.estimatedBytes ?? 0)],
        ].map(([label, val]) => (
          <div key={String(label)} className="border border-line rounded-[10px] bg-ivory p-3">
            <span className="block text-[11px] text-ink-muted">{label}</span>
            <strong className="block text-base font-bold text-ink tabular-nums mt-0.5">{val}</strong>
          </div>
        ))}
      </div>

      {/* Validation result */}
      {validation && (
        <div
          className={`rounded-[12px] p-3.5 border text-xs flex items-start gap-2.5 ${
            validation.ok
              ? 'bg-forest-soft/70 border-forest/30 text-forest'
              : 'bg-danger-soft border-danger/30 text-danger'
          }`}
        >
          {validation.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div>
            <strong className="block">
              {validation.ok
                ? t(locale, 'অখণ্ডতা যাচাই সফল (০টি ত্রুটি)', 'Integrity validation passed (0 issues)')
                : t(locale, `${validation.issues.length}টি অসামঞ্জস্য পাওয়া গেছে`, `${validation.issues.length} integrity issue(s)`)}
            </strong>
            {validation.issues.length > 0 && (
              <ul className="list-disc list-inside mt-1 space-y-0.5">
                {validation.issues.map((iss) => (
                  <li key={iss}>{iss}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={busy}
          className="inline-flex items-center gap-1.5 border border-line hover:border-forest bg-ivory text-ink text-xs font-semibold px-3.5 min-h-[42px] rounded-[10px] cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{t(locale, 'পরিসংখ্যান রিফ্রেশ', 'Refresh Stats')}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleValidate()}
          disabled={busy}
          className="inline-flex items-center gap-1.5 border border-line hover:border-forest bg-ivory text-ink text-xs font-semibold px-3.5 min-h-[42px] rounded-[10px] cursor-pointer disabled:opacity-60"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
          <span>{t(locale, 'ডাটা যাচাই করুন', 'Validate Demo Data')}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleExport()}
          disabled={busy}
          className="inline-flex items-center gap-1.5 border border-line hover:border-forest bg-ivory text-ink text-xs font-semibold px-3.5 min-h-[42px] rounded-[10px] cursor-pointer disabled:opacity-60"
        >
          <Download className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
          <span>{t(locale, 'রিপোর্ট এক্সপোর্ট (JSON)', 'Export Sanitized Report')}</span>
        </button>

        {!confirmOpen ? (
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={busy}
            className="inline-flex items-center gap-1.5 bg-danger/10 hover:bg-danger text-danger hover:text-white border border-danger/30 text-xs font-semibold px-3.5 min-h-[42px] rounded-[10px] cursor-pointer transition-colors ml-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t(locale, 'এখনই ডেমো ডাটা রিসেট করুন', 'Reset Demo Data Now')}</span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2 ml-auto bg-danger-soft border border-danger/30 rounded-[10px] p-2">
            <span className="text-xs text-danger font-medium">
              {t(locale, 'সব অস্থায়ী অর্ডার ও পরিবর্তন মুছবে। নিশ্চিত?', 'Clear all temporary demo records?')}
            </span>
            <button
              type="button"
              onClick={() => void handleReset()}
              disabled={busy}
              className="bg-danger text-white text-xs font-semibold px-3 min-h-[34px] rounded-[8px] cursor-pointer"
            >
              {t(locale, 'নিশ্চিত রিসেট', 'Confirm Reset')}
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="border border-line bg-ivory text-ink text-xs font-medium px-3 min-h-[34px] rounded-[8px] cursor-pointer"
            >
              {t(locale, 'বাতিল', 'Cancel')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
