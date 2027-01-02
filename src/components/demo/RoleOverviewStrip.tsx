'use client';

import { useMemo } from 'react';
import { Activity, CheckCircle2, ClipboardList, Scissors, ShoppingBag, Sparkles, Wallet } from 'lucide-react';
import { toBnDigits } from '../../domain/format';
import { formatMoneyLocale, t } from '../../services/i18n';
import { useApp } from '../../state/AppContext';
import { useDemoDb } from './DemoDbProvider';

export type RoleOverviewVariant = 'customer' | 'employee' | 'desk';

/**
 * Phase 15 — Compact live role overview KPI strip backed by the browser IndexedDB demo database.
 * Renders Customer, Employee, or Workshop Desk metrics derived strictly from live demo records.
 */
export function RoleOverviewStrip({ variant }: { variant: RoleOverviewVariant }) {
  const { locale, session } = useApp();
  const { snapshot } = useDemoDb();

  const metrics = useMemo(() => {
    if (!snapshot) return null;
    const fmtInt = (n: number) => (locale === 'en' ? String(n) : toBnDigits(n));
    const orders = snapshot.orders;

    if (variant === 'customer') {
      const matched = session.customerId
        ? orders.filter((o) => o.customer_id === session.customerId)
        : [];
      // Scope strictly to matching customer_id when present; otherwise show this browser's local demo session orders
      const customerScoped = matched.length > 0 ? matched : orders;
      const activeCount = customerScoped.filter(
        (o) => o.status !== 'delivered' && o.status !== 'cancelled',
      ).length;
      const completedCount = customerScoped.filter((o) => o.status === 'delivered').length;
      const totalSpent = customerScoped
        .filter((o) => o.status !== 'cancelled')
        .reduce((acc, o) => acc + o.total_bdt, 0);

      return {
        title: t(locale, 'লাইভ অর্ডার সারাংশ', 'Live Order Overview'),
        subtitle: t(
          locale,
          'চেকআউট থেকে যুক্ত ডেমো অর্ডারগুলো রিয়েল-টাইমে এখানে হালনাগাদ হয়।',
          'Demo orders placed in this session sync here in real time.',
        ),
        cards: [
          {
            label: t(locale, 'সর্বমোট অর্ডার', 'Total Orders'),
            value: fmtInt(customerScoped.length),
            accent: 'text-ink',
            Icon: ShoppingBag,
          },
          {
            label: t(locale, 'চলমান কাজ', 'Active'),
            value: fmtInt(activeCount),
            accent: 'text-gold-dark',
            Icon: Activity,
          },
          {
            label: t(locale, 'সম্পন্ন', 'Delivered'),
            value: fmtInt(completedCount),
            accent: 'text-forest',
            Icon: CheckCircle2,
          },
          {
            label: t(locale, 'মোট মূল্য', 'Order Value'),
            value: formatMoneyLocale(totalSpent, locale),
            accent: 'text-forest',
            Icon: Wallet,
          },
        ],
      };
    }

    if (variant === 'employee') {
      const assigned = orders.filter((o) => o.assigned_employee_id && o.status !== 'cancelled');
      const inProduction = orders.filter(
        (o) => o.status === 'cutting' || o.status === 'stitching' || o.status === 'quality_check',
      );
      const readyCount = orders.filter((o) => o.status === 'ready').length;
      const measPending = orders.filter((o) => o.status === 'measurement_pending').length;
      return {
        title: t(locale, 'আজকের লাইভ ওয়ার্কস্পেস কিউ', 'Live Workspace Queue'),
        subtitle: t(
          locale,
          'অ্যাডমিন ও চেকআউট থেকে আসা কাজের রিয়েল-টাইম সারাংশ।',
          'Real-time queue synced from checkout and admin assignments.',
        ),
        cards: [
          {
            label: t(locale, 'নির্ধারিত কাজ', 'Assigned'),
            value: fmtInt(assigned.length),
            accent: 'text-forest',
            Icon: ClipboardList,
          },
          {
            label: t(locale, 'মাপ বাকি', 'Meas. Pending'),
            value: fmtInt(measPending),
            accent: 'text-gold-dark',
            Icon: Activity,
          },
          {
            label: t(locale, 'কাটিং / সেলাই', 'In Production'),
            value: fmtInt(inProduction.length),
            accent: 'text-ink',
            Icon: Scissors,
          },
          {
            label: t(locale, 'প্রস্তুত', 'Ready'),
            value: fmtInt(readyCount),
            accent: 'text-forest',
            Icon: CheckCircle2,
          },
        ],
      };
    }

    // Workshop Desk overview
    const measPending = orders.filter((o) => o.status === 'measurement_pending').length;
    const cuttingStitching = orders.filter(
      (o) => o.status === 'cutting' || o.status === 'stitching',
    ).length;
    const qcReady = orders.filter(
      (o) => o.status === 'quality_check' || o.status === 'ready',
    ).length;
    const pctDone =
      orders.length > 0
        ? Math.round(
            (orders.filter((o) => o.status === 'ready' || o.status === 'delivered').length /
              orders.length) *
              100,
          )
        : 0;

    return {
      title: t(locale, 'ওয়ার্কশপ লাইভ পাইপলাইন', 'Workshop Live Pipeline'),
      subtitle: t(
        locale,
        'ডেমো ডাটাবেজের চলমান কাস্টম ও রেডিমেড অর্ডারের অবস্থা।',
        'Live status across active custom and readymade demo orders.',
      ),
      cards: [
        {
          label: t(locale, 'মাপ যাচাই বাকি', 'Pending Meas.'),
          value: fmtInt(measPending),
          accent: 'text-gold-dark',
          Icon: ClipboardList,
        },
        {
          label: t(locale, 'কাটিং ও সেলাই', 'Cutting / Sewing'),
          value: fmtInt(cuttingStitching),
          accent: 'text-ink',
          Icon: Scissors,
        },
        {
          label: t(locale, 'QC ও প্রস্তুত', 'QC / Ready'),
          value: fmtInt(qcReady),
          accent: 'text-forest',
          Icon: Sparkles,
        },
        {
          label: t(locale, 'প্রস্তুতির হার', 'Completion'),
          value: `${fmtInt(pctDone)}%`,
          accent: 'text-forest',
          Icon: CheckCircle2,
        },
      ],
    };
  }, [locale, session.customerId, session.displayName, snapshot, variant]);

  if (!metrics) return null;

  return (
    <section
      data-testid={`bt-role-overview-${variant}`}
      className="border border-gold-border/65 rounded-[16px] bg-ivory-surface p-4 sm:p-5 space-y-3.5 no-print"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-base sm:text-lg font-bold text-ink">{metrics.title}</h2>
          <p className="text-xs text-ink-muted">{metrics.subtitle}</p>
        </div>
        <span className="text-[11px] font-semibold text-forest bg-forest-soft px-2.5 py-1 rounded-[8px]">
          {t(locale, 'লাইভ সিঙ্ক', 'Live Sync')}
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {metrics.cards.map(({ label, value, accent, Icon }) => (
          <div
            key={label}
            className="border border-line rounded-[12px] bg-ivory p-3 sm:p-3.5 flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <p className="text-[11px] text-ink-muted truncate">{label}</p>
              <p className={`font-serif text-lg sm:text-xl font-bold tabular-nums mt-0.5 truncate ${accent}`}>
                {value}
              </p>
            </div>
            <span
              aria-hidden="true"
              className="w-9 h-9 rounded-[10px] bg-forest-soft/80 text-forest inline-flex items-center justify-center shrink-0"
            >
              <Icon className="w-4 h-4" />
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
