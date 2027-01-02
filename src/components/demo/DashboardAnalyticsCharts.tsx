'use client';

import { DemoDashboardSnapshot, DemoOrderStatus } from '../../lib/demo-db';
import { toBnDigits } from '../../domain/format';
import { AppLocale, formatMoneyLocale, t } from '../../services/i18n';

export interface DonutSegment {
  key: string;
  label: string;
  value: number;
  color: string;
}

/**
 * Pure helper to build stroke-dasharray arcs for an accessible SVG donut chart.
 */
export function buildDonutArcs(segments: DonutSegment[], radius = 42) {
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  if (total <= 0) return { circumference, total: 0, arcs: [] as Array<DonutSegment & { dash: number; offset: number; pct: number }> };
  let offset = 0;
  const arcs = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const ratio = s.value / total;
      const dash = ratio * circumference;
      const arc = { ...s, dash, offset, pct: Math.round(ratio * 100) };
      offset += dash;
      return arc;
    });
  return { circumference, total, arcs };
}

const STATUS_COLORS: Record<DemoOrderStatus, string> = {
  measurement_pending: '#b8924a',
  pending_payment: '#a66a2c',
  confirmed: '#0f3d2e',
  cutting: '#1f5a46',
  stitching: '#2e725a',
  quality_check: '#48896f',
  ready: '#639e85',
  shipped: '#1b5f87',
  delivered: '#0b221a',
  cancelled: '#9a3027',
};

const STATUS_LABELS: Record<DemoOrderStatus, { bn: string; en: string }> = {
  measurement_pending: { bn: 'মাপ অপেক্ষমাণ', en: 'Meas. Pending' },
  pending_payment: { bn: 'পেমেন্ট বাকি', en: 'Pending Pay' },
  confirmed: { bn: 'নিশ্চিত', en: 'Confirmed' },
  cutting: { bn: 'কাটিং', en: 'Cutting' },
  stitching: { bn: 'সেলাই', en: 'Stitching' },
  quality_check: { bn: 'মান যাচাই', en: 'QC' },
  ready: { bn: 'প্রস্তুত', en: 'Ready' },
  shipped: { bn: 'পাঠানো হয়েছে', en: 'Shipped' },
  delivered: { bn: 'ডেলিভার্ড', en: 'Delivered' },
  cancelled: { bn: 'বাতিল', en: 'Cancelled' },
};

/**
 * Phase 15 — Zero-dependency responsive SVG analytics charts backed by real IndexedDB demo records.
 */
export function DashboardAnalyticsCharts({
  snapshot,
  locale,
}: {
  snapshot: DemoDashboardSnapshot;
  locale: AppLocale;
}) {
  const s = snapshot.summary;
  const fmtInt = (n: number) => (locale === 'en' ? String(n) : toBnDigits(n));

  // 1. Order status donut segments
  const statusSegments: DonutSegment[] = (Object.keys(s.status_distribution) as DemoOrderStatus[]).map((st) => ({
    key: st,
    label: locale === 'en' ? STATUS_LABELS[st].en : STATUS_LABELS[st].bn,
    value: s.status_distribution[st],
    color: STATUS_COLORS[st],
  }));
  const donut = buildDonutArcs(statusSegments, 42);

  // 2. Order type revenue/count breakdown
  const orderTypeMap: Record<string, { bn: string; en: string; count: number; revenue: number; color: string }> = {
    readymade: { bn: 'রেডিমেড', en: 'Readymade', count: 0, revenue: 0, color: '#0f3d2e' },
    custom: { bn: 'কাস্টম', en: 'Custom', count: 0, revenue: 0, color: '#b8924a' },
    mixed: { bn: 'মিশ্র', en: 'Mixed', count: 0, revenue: 0, color: '#1b5f87' },
  };
  for (const ord of snapshot.orders) {
    if (ord.status === 'cancelled') continue;
    const key = ord.order_type in orderTypeMap ? ord.order_type : 'mixed';
    orderTypeMap[key].count += 1;
    orderTypeMap[key].revenue += ord.total_bdt;
  }
  const typeRows = Object.entries(orderTypeMap).map(([key, v]) => ({ key, ...v }));
  const maxRevenue = Math.max(1, ...typeRows.map((r) => r.revenue));

  // 3. Collection ratio
  const gross = Math.max(0, s.gross_sales_bdt);
  const collected = Math.max(0, s.simulated_collected_bdt);
  const outstanding = Math.max(0, s.outstanding_balance_bdt);
  const collectedPct = gross > 0 ? Math.min(100, Math.round((collected / gross) * 100)) : 0;

  return (
    <div
      data-testid="bt-dashboard-analytics"
      className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
    >
      {/* Chart 1: Order Status Donut */}
      <div className="border border-line rounded-[14px] bg-ivory p-4 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-ink">
            {t(locale, 'অর্ডার ধাপ অনুপাত', 'Order Pipeline Mix')}
          </h3>
          <span className="text-xs text-ink-muted tabular-nums">
            {fmtInt(s.total_orders)} {t(locale, 'অর্ডার', 'orders')}
          </span>
        </div>

        <div className="flex items-center gap-4 flex-1">
          <svg
            viewBox="0 0 110 110"
            className="w-[104px] h-[104px] shrink-0 -rotate-90"
            role="img"
            aria-label={t(locale, 'অর্ডার ধাপ ডোনাট চার্ট', 'Order status donut chart')}
          >
            <circle cx="55" cy="55" r="42" fill="none" stroke="#e4d8c5" strokeWidth="14" />
            {donut.arcs.map((arc) => (
              <circle
                key={arc.key}
                cx="55"
                cy="55"
                r="42"
                fill="none"
                stroke={arc.color}
                strokeWidth="14"
                strokeDasharray={`${arc.dash} ${donut.circumference}`}
                strokeDashoffset={-arc.offset}
              >
                <title>{`${arc.label}: ${arc.value} (${arc.pct}%)`}</title>
              </circle>
            ))}
            <g transform="rotate(90 55 55)">
              <text x="55" y="53" textAnchor="middle" className="fill-ink text-[15px] font-bold tabular-nums">
                {fmtInt(donut.total)}
              </text>
              <text x="55" y="67" textAnchor="middle" className="fill-ink-muted text-[8px]">
                {t(locale, 'মোট', 'TOTAL')}
              </text>
            </g>
          </svg>

          <div className="flex-1 min-w-0 space-y-1 text-xs">
            {donut.arcs.length === 0 ? (
              <p className="text-ink-subtle text-xs">
                {t(locale, 'চেকআউট থেকে প্রথম অর্ডার এলে চার্ট পূর্ণ হবে।', 'Place an order to populate this chart.')}
              </p>
            ) : (
              donut.arcs.slice(0, 5).map((arc) => (
                <div key={arc.key} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                      style={{ backgroundColor: arc.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-ink-muted">{arc.label}</span>
                  </span>
                  <span className="tabular-nums font-semibold text-ink shrink-0">
                    {fmtInt(arc.value)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Chart 2: Revenue by Order Type */}
      <div className="border border-line rounded-[14px] bg-ivory p-4 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-ink">
            {t(locale, 'ধরন অনুযায়ী বিক্রি', 'Sales by Order Type')}
          </h3>
          <span className="text-xs text-forest font-semibold tabular-nums">
            {formatMoneyLocale(gross, locale)}
          </span>
        </div>

        <div className="space-y-3 flex-1 flex flex-col justify-center">
          {typeRows.map((row) => {
            const pct = gross > 0 ? Math.round((row.revenue / maxRevenue) * 100) : 0;
            return (
              <div key={row.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-medium text-ink">
                    {locale === 'en' ? row.en : row.bn}{' '}
                    <span className="text-ink-subtle tabular-nums">({fmtInt(row.count)})</span>
                  </span>
                  <span className="font-semibold text-ink tabular-nums">
                    {formatMoneyLocale(row.revenue, locale)}
                  </span>
                </div>
                <div className="h-2.5 w-full bg-sand/70 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: row.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chart 3: Collection Progress */}
      <div className="border border-line rounded-[14px] bg-ivory p-4 flex flex-col md:col-span-2 xl:col-span-1">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-ink">
            {t(locale, 'আদায় ও বকেয়া বিশ্লেষণ', 'Collection & Balance')}
          </h3>
          <span className="text-xs font-bold text-forest tabular-nums">
            {fmtInt(collectedPct)}%
          </span>
        </div>

        <div className="flex-1 flex flex-col justify-center space-y-3">
          <div
            className="h-3.5 w-full rounded-full bg-sand overflow-hidden flex"
            role="progressbar"
            aria-valuenow={collectedPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t(locale, 'সিমুলেটেড আদায়ের হার', 'Simulated collection ratio')}
          >
            <div
              className="h-full bg-forest transition-all duration-300"
              style={{ width: `${collectedPct}%` }}
            />
            <div
              className="h-full bg-gold transition-all duration-300"
              style={{ width: `${gross > 0 ? Math.max(0, 100 - collectedPct) : 0}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs pt-1">
            <div className="border border-line/80 bg-ivory-surface rounded-[10px] p-2.5">
              <span className="block text-[11px] text-ink-muted">
                {t(locale, 'সিমুলেটেড আদায়', 'Collected')}
              </span>
              <strong className="text-sm font-bold text-forest tabular-nums">
                {formatMoneyLocale(collected, locale)}
              </strong>
            </div>
            <div className="border border-line/80 bg-ivory-surface rounded-[10px] p-2.5">
              <span className="block text-[11px] text-ink-muted">
                {t(locale, 'বাকি পাওনা', 'Outstanding')}
              </span>
              <strong className="text-sm font-bold text-gold-dark tabular-nums">
                {formatMoneyLocale(outstanding, locale)}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
