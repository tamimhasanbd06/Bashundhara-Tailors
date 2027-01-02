'use client';

import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Package,
  Scissors,
  Shirt,
  ShoppingBag,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { DemoDashboardSnapshot, DemoOrder, DemoOrderStatus } from '../../lib/demo-db';
import { toBnDigits } from '../../domain/format';
import { AppLocale, formatMoneyLocale, t } from '../../services/i18n';

export type AnalyticsDateRange = '7d' | '30d' | 'all';

export interface DonutSegment {
  key: string;
  label: string;
  value: number;
  color: string;
}

export interface DailyPoint {
  dateKey: string;
  label: string;
  value: number;
  count: number;
}

/**
 * Pure helper to build stroke-dasharray arcs for an accessible SVG donut chart.
 */
export function buildDonutArcs(segments: DonutSegment[], radius = 42) {
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  if (total <= 0) {
    return {
      circumference,
      total: 0,
      arcs: [] as Array<DonutSegment & { dash: number; offset: number; pct: number }>,
    };
  }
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

/**
 * Filters demo orders strictly inside the selected date window (using Asia/Dhaka date boundaries).
 */
export function filterOrdersByRange(
  orders: DemoOrder[],
  range: AnalyticsDateRange,
  now = new Date(),
): DemoOrder[] {
  if (range === 'all') return orders;
  const days = range === '7d' ? 7 : 30;
  const cutoffMs = now.getTime() - days * 86_400_000;
  return orders.filter((ord) => {
    const ts = Date.parse(ord.created_at);
    return Number.isNaN(ts) ? false : ts >= cutoffMs;
  });
}

/**
 * Groups orders into chronological daily points for SVG trend/bar charts.
 */
export function buildDailySeries(
  orders: DemoOrder[],
  locale: AppLocale,
  valueOf: (o: DemoOrder) => number,
): DailyPoint[] {
  const map = new Map<string, { value: number; count: number }>();
  for (const ord of orders) {
    const dt = new Date(ord.created_at);
    const key = Number.isNaN(dt.getTime())
      ? 'today'
      : new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Dhaka',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(dt);
    const prev = map.get(key) ?? { value: 0, count: 0 };
    map.set(key, { value: prev.value + valueOf(ord), count: prev.count + 1 });
  }
  const sorted = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-7);
  return sorted.map(([dateKey, agg]) => ({
    dateKey,
    label:
      dateKey === 'today'
        ? t(locale, 'আজ', 'Today')
        : dateKey.slice(5).replace('-', '/'),
    value: agg.value,
    count: agg.count,
  }));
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

const PAYMENT_LABELS: Record<string, { bn: string; en: string; color: string }> = {
  bkash: { bn: 'বিকাশ', en: 'bKash', color: '#c2185b' },
  nagad: { bn: 'নগদ', en: 'Nagad', color: '#d97706' },
  rocket: { bn: 'রকেট', en: 'Rocket', color: '#6b21a8' },
  bank_transfer: { bn: 'ব্যাংক', en: 'Bank', color: '#1b5f87' },
  cash: { bn: 'ক্যাশ', en: 'Cash', color: '#0f3d2e' },
};

function DateRangePills({
  range,
  onChange,
  locale,
}: {
  range: AnalyticsDateRange;
  onChange: (r: AnalyticsDateRange) => void;
  locale: AppLocale;
}) {
  const options: Array<{ id: AnalyticsDateRange; bn: string; en: string }> = [
    { id: '7d', bn: '৭ দিন', en: '7 Days' },
    { id: '30d', bn: '৩০ দিন', en: '30 Days' },
    { id: 'all', bn: 'সব সময়', en: 'All Time' },
  ];
  return (
    <div
      className="inline-flex items-center rounded-[10px] border border-line bg-ivory p-0.5 gap-0.5"
      role="group"
      aria-label={t(locale, 'তারিখ পরিসীমা ফিল্টার', 'Date range filter')}
    >
      {options.map((opt) => {
        const active = range === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            data-testid={`bt-analytics-range-${opt.id}`}
            className={`px-2.5 min-h-[30px] rounded-[8px] text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              active ? 'bg-forest text-ivory shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {locale === 'en' ? opt.en : opt.bn}
          </button>
        );
      })}
    </div>
  );
}

function InteractiveDonutCard({
  title,
  centerSub,
  segments,
  emptyText,
  locale,
  totalOverride,
}: {
  title: string;
  centerSub: string;
  segments: DonutSegment[];
  emptyText: string;
  locale: AppLocale;
  totalOverride?: number;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const fmtInt = (n: number) => (locale === 'en' ? String(n) : toBnDigits(n));
  const donut = buildDonutArcs(segments, 42);
  const activeArc = donut.arcs.find((a) => a.key === hovered) ?? null;

  return (
    <div className="border border-line rounded-[14px] bg-ivory p-4 flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <span className="text-[11px] text-ink-muted tabular-nums">
          {activeArc
            ? `${activeArc.label}: ${fmtInt(activeArc.value)} (${fmtInt(activeArc.pct)}%)`
            : `${fmtInt(totalOverride ?? donut.total)}`}
        </span>
      </div>

      <div className="flex items-center gap-4 flex-1">
        <svg
          viewBox="0 0 110 110"
          className="w-[100px] h-[100px] shrink-0 -rotate-90"
          role="img"
          aria-label={title}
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
              strokeWidth={hovered === arc.key ? 17 : 14}
              strokeDasharray={`${arc.dash} ${donut.circumference}`}
              strokeDashoffset={-arc.offset}
              className="transition-all duration-150 cursor-pointer"
              onMouseEnter={() => setHovered(arc.key)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(arc.key)}
              onBlur={() => setHovered(null)}
              tabIndex={0}
            >
              <title>{`${arc.label}: ${arc.value} (${arc.pct}%)`}</title>
            </circle>
          ))}
          <g transform="rotate(90 55 55)">
            <text x="55" y="53" textAnchor="middle" className="fill-ink text-[15px] font-bold tabular-nums">
              {fmtInt(activeArc ? activeArc.value : (totalOverride ?? donut.total))}
            </text>
            <text x="55" y="67" textAnchor="middle" className="fill-ink-muted text-[8px]">
              {activeArc ? `${fmtInt(activeArc.pct)}%` : centerSub}
            </text>
          </g>
        </svg>

        <div className="flex-1 min-w-0 space-y-1 text-xs">
          {donut.arcs.length === 0 ? (
            <p className="text-ink-subtle text-xs leading-relaxed">{emptyText}</p>
          ) : (
            donut.arcs.slice(0, 5).map((arc) => (
              <button
                key={arc.key}
                type="button"
                onMouseEnter={() => setHovered(arc.key)}
                onMouseLeave={() => setHovered(null)}
                className={`w-full flex items-center justify-between gap-2 px-1.5 py-0.5 rounded-[6px] text-left transition-colors cursor-pointer ${
                  hovered === arc.key ? 'bg-forest-soft/80' : 'hover:bg-sand/40'
                }`}
              >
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
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function InteractiveTrendCard({
  title,
  points,
  locale,
  valueFormat = 'money',
  emptyText,
  accentHex = '#0f3d2e',
}: {
  title: string;
  points: DailyPoint[];
  locale: AppLocale;
  valueFormat?: 'money' | 'count';
  emptyText: string;
  accentHex?: string;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const fmtVal = (v: number) =>
    valueFormat === 'money'
      ? formatMoneyLocale(v, locale)
      : locale === 'en'
        ? String(v)
        : toBnDigits(v);

  const total = points.reduce((s, p) => s + p.value, 0);
  const maxVal = Math.max(1, ...points.map((p) => p.value));
  const activePoint = activeIdx !== null ? points[activeIdx] : null;

  const width = 280;
  const height = 96;
  const padX = 16;
  const padY = 14;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const coords = points.map((p, idx) => {
    const x = points.length <= 1 ? width / 2 : padX + (idx / (points.length - 1)) * plotW;
    const y = padY + plotH - (p.value / maxVal) * plotH;
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`
      : '';

  return (
    <div className="border border-line rounded-[14px] bg-ivory p-4 flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-2">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <span className="text-xs font-bold text-forest tabular-nums">
          {activePoint ? `${activePoint.label}: ${fmtVal(activePoint.value)}` : fmtVal(total)}
        </span>
      </div>

      {coords.length === 0 ? (
        <div className="flex-1 min-h-[96px] flex items-center justify-center text-xs text-ink-subtle text-center px-3">
          {emptyText}
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-end">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[96px] overflow-visible" role="img" aria-label={title}>
            <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="#dfd3be" strokeWidth="1" />
            <line x1={padX} y1={padY + plotH / 2} x2={width - padX} y2={padY + plotH / 2} stroke="#dfd3be" strokeDasharray="3 3" strokeWidth="1" />
            {coords.length > 1 && <path d={areaPath} fill={accentHex} fillOpacity="0.11" />}
            {coords.length > 1 && (
              <path d={linePath} fill="none" stroke={accentHex} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            )}
            {coords.map((c, idx) => (
              <g key={c.dateKey}>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={activeIdx === idx ? 5.5 : 4}
                  fill={activeIdx === idx ? '#b8924a' : accentHex}
                  stroke="#faf6f0"
                  strokeWidth="2"
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onMouseLeave={() => setActiveIdx(null)}
                  onFocus={() => setActiveIdx(idx)}
                  onBlur={() => setActiveIdx(null)}
                  tabIndex={0}
                >
                  <title>{`${c.label}: ${fmtVal(c.value)} (${c.count})`}</title>
                </circle>
              </g>
            ))}
          </svg>
          <div className="flex justify-between text-[10px] text-ink-subtle tabular-nums px-1">
            {coords.map((c) => (
              <span key={c.dateKey}>{c.label}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Phase 15B — Admin Complete Interactive Analytics Charts (6 live views + date filter).
 */
export function DashboardAnalyticsCharts({
  snapshot,
  locale,
}: {
  snapshot: DemoDashboardSnapshot;
  locale: AppLocale;
}) {
  const [range, setRange] = useState<AnalyticsDateRange>('all');
  const fmtInt = (n: number) => (locale === 'en' ? String(n) : toBnDigits(n));

  const scopedOrders = useMemo(
    () => filterOrdersByRange(snapshot.orders, range),
    [snapshot.orders, range],
  );
  const activeOrders = useMemo(
    () => scopedOrders.filter((o) => o.status !== 'cancelled'),
    [scopedOrders],
  );

  // 1. Revenue trend
  const revTrend = useMemo(
    () => buildDailySeries(activeOrders, locale, (o) => o.total_bdt),
    [activeOrders, locale],
  );

  // 2. Status donut
  const statusSegments = useMemo<DonutSegment[]>(() => {
    const map = new Map<DemoOrderStatus, number>();
    for (const ord of scopedOrders) {
      map.set(ord.status, (map.get(ord.status) ?? 0) + 1);
    }
    return [...map.entries()].map(([st, count]) => ({
      key: st,
      label: locale === 'en' ? STATUS_LABELS[st].en : STATUS_LABELS[st].bn,
      value: count,
      color: STATUS_COLORS[st],
    }));
  }, [scopedOrders, locale]);

  // 3. Payment distribution
  const paymentSegments = useMemo<DonutSegment[]>(() => {
    const map = new Map<string, number>();
    for (const ord of activeOrders) {
      map.set(ord.payment_method, (map.get(ord.payment_method) ?? 0) + ord.paid_bdt);
    }
    return [...map.entries()].map(([method, amt]) => ({
      key: method,
      label:
        locale === 'en'
          ? (PAYMENT_LABELS[method]?.en ?? method)
          : (PAYMENT_LABELS[method]?.bn ?? method),
      value: amt,
      color: PAYMENT_LABELS[method]?.color ?? '#57534e',
    }));
  }, [activeOrders, locale]);

  // 4. Inventory health from live snapshot
  const totalVariants = Math.max(0, snapshot.variantStock.length);
  const outStock = snapshot.summary.out_of_stock_variants;
  const lowStock = snapshot.summary.low_stock_variants;
  const healthyStock = Math.max(0, totalVariants - outStock - lowStock);

  // 5. Production stage analytics
  const prodStages: Array<{ key: DemoOrderStatus; bn: string; en: string; color: string }> = [
    { key: 'measurement_pending', bn: 'মাপ বাকি', en: 'Meas. Pending', color: '#b8924a' },
    { key: 'cutting', bn: 'কাটিং', en: 'Cutting', color: '#1f5a46' },
    { key: 'stitching', bn: 'সেলাই', en: 'Stitching', color: '#0f3d2e' },
    { key: 'quality_check', bn: 'মান যাচাই', en: 'QC', color: '#48896f' },
    { key: 'ready', bn: 'প্রস্তুত', en: 'Ready', color: '#1b5f87' },
    { key: 'delivered', bn: 'ডেলিভার্ড', en: 'Delivered', color: '#0b221a' },
  ];
  const stageMax = Math.max(
    1,
    ...prodStages.map((st) => scopedOrders.filter((o) => o.status === st.key).length),
  );

  // 6. Employee workload
  const workload = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const emp of snapshot.employees) {
      counts.set(emp.id, { name: emp.name_bn, count: 0 });
    }
    for (const ord of activeOrders) {
      if (ord.assigned_employee_id && ord.status !== 'delivered') {
        const cur = counts.get(ord.assigned_employee_id) ?? {
          name: ord.assigned_employee_name || ord.assigned_employee_id,
          count: 0,
        };
        cur.count += 1;
        counts.set(ord.assigned_employee_id, cur);
      }
    }
    return [...counts.values()];
  }, [activeOrders, snapshot.employees]);
  const maxWorkload = Math.max(1, ...workload.map((w) => w.count));

  return (
    <div data-testid="bt-dashboard-analytics" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-forest">
          <BarChart3 className="w-4 h-4" aria-hidden="true" />
          <span>{t(locale, 'অ্যাডমিন ইন্টারেক্টিভ বিশ্লেষণ', 'Admin Interactive Analytics')}</span>
        </div>
        <DateRangePills range={range} onChange={setRange} locale={locale} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <InteractiveTrendCard
          title={t(locale, 'আয়ের প্রবণতা', 'Revenue Trend')}
          points={revTrend}
          locale={locale}
          valueFormat="money"
          emptyText={t(locale, 'এই সময়কালে কোনো বিক্রি পাওয়া যায়নি।', 'No revenue recorded in this range.')}
        />

        <InteractiveDonutCard
          title={t(locale, 'অর্ডার ধাপ অনুপাত', 'Order Analytics')}
          centerSub={t(locale, 'অর্ডার', 'ORDERS')}
          segments={statusSegments}
          locale={locale}
          emptyText={t(locale, 'চেকআউট থেকে প্রথম অর্ডার এলে চার্ট পূর্ণ হবে।', 'Place an order to populate this chart.')}
        />

        <InteractiveDonutCard
          title={t(locale, 'পেমেন্ট মাধ্যম বিতরণ', 'Payment Distribution')}
          centerSub={t(locale, 'টাকা', 'BDT')}
          segments={paymentSegments}
          locale={locale}
          emptyText={t(locale, 'কোনো পেমেন্ট এখনো নথিভুক্ত হয়নি।', 'No demo payments recorded yet.')}
        />

        {/* Inventory Overview */}
        <div className="border border-line rounded-[14px] bg-ivory p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-ink inline-flex items-center gap-1.5">
              <Package className="w-4 h-4 text-forest" aria-hidden="true" />
              <span>{t(locale, 'ইনভেন্টরি স্বাস্থ্য', 'Inventory Overview')}</span>
            </h3>
            <span className="text-[11px] text-ink-muted tabular-nums">
              {fmtInt(totalVariants)} {t(locale, 'ভ্যারিয়েন্ট', 'variants')}
            </span>
          </div>
          <div className="space-y-2.5 text-xs flex-1 flex flex-col justify-center">
            {[
              { label: t(locale, 'পর্যাপ্ত স্টক', 'In Stock'), val: healthyStock, color: '#0f3d2e' },
              { label: t(locale, 'কম স্টক', 'Low Stock'), val: lowStock, color: '#b8924a' },
              { label: t(locale, 'স্টক শেষ', 'Out of Stock'), val: outStock, color: '#9a3027' },
            ].map((row) => {
              const pct = totalVariants > 0 ? Math.round((row.val / totalVariants) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-ink-muted">{row.label}</span>
                    <span className="font-semibold text-ink tabular-nums">
                      {fmtInt(row.val)} ({fmtInt(pct)}%)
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

        {/* Production Analytics */}
        <div className="border border-line rounded-[14px] bg-ivory p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-ink inline-flex items-center gap-1.5">
              <Scissors className="w-4 h-4 text-forest" aria-hidden="true" />
              <span>{t(locale, 'উৎপাদন বিশ্লেষণ', 'Production Analytics')}</span>
            </h3>
            <span className="text-[11px] text-ink-muted tabular-nums">
              {fmtInt(activeOrders.length)} {t(locale, 'সক্রিয়', 'active')}
            </span>
          </div>
          <div className="space-y-2 text-xs">
            {prodStages.map((st) => {
              const cnt = scopedOrders.filter((o) => o.status === st.key).length;
              const pct = Math.round((cnt / stageMax) * 100);
              return (
                <div key={st.key} className="flex items-center gap-2.5">
                  <span className="w-24 shrink-0 text-ink-muted truncate">
                    {locale === 'en' ? st.en : st.bn}
                  </span>
                  <div className="flex-1 h-2 bg-sand/70 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: st.color }}
                    />
                  </div>
                  <span className="w-6 text-right font-semibold text-ink tabular-nums">{fmtInt(cnt)}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Employee Workload */}
        <div className="border border-line rounded-[14px] bg-ivory p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-ink">
              {t(locale, 'কর্মীদের কাজের চাপ', 'Employee Workload')}
            </h3>
            <span className="text-[11px] text-ink-muted tabular-nums">
              {fmtInt(workload.length)} {t(locale, 'কর্মী', 'staff')}
            </span>
          </div>
          <div className="space-y-2.5 text-xs flex-1 flex flex-col justify-center">
            {workload.length === 0 ? (
              <p className="text-ink-subtle text-xs">
                {t(locale, 'কোনো কর্মী রেকর্ড পাওয়া যায়নি।', 'No staff records loaded.')}
              </p>
            ) : (
              workload.slice(0, 5).map((emp) => {
                const pct = Math.round((emp.count / maxWorkload) * 100);
                return (
                  <div key={emp.name} className="space-y-1">
                    <div className="flex justify-between gap-2">
                      <span className="truncate text-ink">{emp.name}</span>
                      <span className="tabular-nums font-semibold text-forest shrink-0">
                        {fmtInt(emp.count)}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-sand/70 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-forest transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Phase 15B — Customer Dedicated Interactive Overview
 * (Spending trend, order distribution, order progress, recent orders, quick actions)
 */
export function CustomerAnalyticsOverview({
  snapshot,
  locale,
  customerId,
  onNavigate,
}: {
  snapshot: DemoDashboardSnapshot;
  locale: AppLocale;
  customerId?: string;
  onNavigate: (path: string) => void;
}) {
  const [range, setRange] = useState<AnalyticsDateRange>('all');
  const fmtInt = (n: number) => (locale === 'en' ? String(n) : toBnDigits(n));

  const baseOrders = useMemo(() => {
    if (!customerId) return [];
    return snapshot.orders.filter((o) => o.customer_id === customerId);
  }, [snapshot.orders, customerId]);

  const orders = useMemo(() => filterOrdersByRange(baseOrders, range), [baseOrders, range]);
  const nonCancelled = orders.filter((o) => o.status !== 'cancelled');
  const spendingTrend = useMemo(
    () => buildDailySeries(nonCancelled, locale, (o) => o.total_bdt),
    [nonCancelled, locale],
  );
  const totalSpent = nonCancelled.reduce((s, o) => s + o.total_bdt, 0);
  const delivered = orders.filter((o) => o.status === 'delivered').length;
  const active = nonCancelled.filter((o) => o.status !== 'delivered').length;

  const typeSegments: DonutSegment[] = [
    { key: 'READYMADE', label: t(locale, 'রেডিমেড', 'Readymade'), value: nonCancelled.filter((o) => o.order_type === 'READYMADE').length, color: '#0f3d2e' },
    { key: 'CUSTOM', label: t(locale, 'কাস্টম', 'Custom'), value: nonCancelled.filter((o) => o.order_type === 'CUSTOM').length, color: '#b8924a' },
    { key: 'MIXED', label: t(locale, 'মিশ্র', 'Mixed'), value: nonCancelled.filter((o) => o.order_type === 'MIXED').length, color: '#1b5f87' },
  ];

  const progressSteps: Array<{ key: DemoOrderStatus[]; bn: string; en: string; color: string }> = [
    { key: ['measurement_pending', 'pending_payment'], bn: 'মাপ / অপেক্ষমাণ', en: 'Pending', color: '#b8924a' },
    { key: ['confirmed'], bn: 'নিশ্চিত', en: 'Confirmed', color: '#0f3d2e' },
    { key: ['cutting', 'stitching', 'quality_check'], bn: 'তৈরি চলছে', en: 'In Production', color: '#2e725a' },
    { key: ['ready', 'shipped'], bn: 'প্রস্তুত / পথে', en: 'Ready / Shipped', color: '#1b5f87' },
    { key: ['delivered'], bn: 'সম্পন্ন', en: 'Delivered', color: '#0b221a' },
  ];

  return (
    <section
      data-testid="bt-role-overview-customer"
      className="border border-gold-border/65 rounded-[16px] bg-ivory-surface p-4 sm:p-5 space-y-4 no-print"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-lg font-bold text-ink">
            {t(locale, 'আমার লাইভ অর্ডার ও ব্যয় সারাংশ', 'Customer Overview & Spending Analytics')}
          </h2>
          <p className="text-xs text-ink-muted">
            {t(locale, 'এই সেশনের ডেমো অর্ডারগুলো রিয়েল-টাইমে এখানে হালনাগাদ হয়।', 'Live metrics calculated from your demo session orders.')}
          </p>
        </div>
        <DateRangePills range={range} onChange={setRange} locale={locale} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {[
          { label: t(locale, 'সর্বমোট অর্ডার', 'Total Orders'), val: fmtInt(orders.length), Icon: ShoppingBag },
          { label: t(locale, 'চলমান কাজ', 'Active'), val: fmtInt(active), Icon: Activity },
          { label: t(locale, 'সম্পন্ন', 'Delivered'), val: fmtInt(delivered), Icon: CheckCircle2 },
          { label: t(locale, 'মোট ব্যয়', 'Total Spend'), val: formatMoneyLocale(totalSpent, locale), Icon: Wallet },
        ].map(({ label, val, Icon }) => (
          <div key={label} className="border border-line rounded-[12px] bg-ivory p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] text-ink-muted truncate">{label}</p>
              <p className="font-serif text-lg sm:text-xl font-bold text-ink tabular-nums mt-0.5 truncate">{val}</p>
            </div>
            <span className="w-9 h-9 rounded-[10px] bg-forest-soft text-forest inline-flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <InteractiveTrendCard
          title={t(locale, 'ব্যয়ের প্রবণতা', 'Spending Trend')}
          points={spendingTrend}
          locale={locale}
          valueFormat="money"
          accentHex="#b8924a"
          emptyText={t(locale, 'প্রথম অর্ডার দিলে ব্যয়ের গ্রাফ দেখা যাবে।', 'Place an order to see your spending trend.')}
        />

        <InteractiveDonutCard
          title={t(locale, 'অর্ডার বিতরণ', 'Order Distribution')}
          centerSub={t(locale, 'মোট', 'TOTAL')}
          segments={typeSegments}
          locale={locale}
          emptyText={t(locale, 'এখনো কোনো ডেমো অর্ডার নেই।', 'No demo orders yet.')}
        />

        <div className="border border-line rounded-[14px] bg-ivory p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-ink">{t(locale, 'অর্ডার অগ্রগতি', 'Order Progress')}</h3>
          <div className="space-y-2 text-xs">
            {progressSteps.map((step) => {
              const cnt = orders.filter((o) => step.key.includes(o.status)).length;
              const pct = orders.length > 0 ? Math.round((cnt / orders.length) * 100) : 0;
              return (
                <div key={step.en} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-ink-muted">{locale === 'en' ? step.en : step.bn}</span>
                    <span className="tabular-nums font-semibold text-ink">{fmtInt(cnt)}</span>
                  </div>
                  <div className="h-2 bg-sand/70 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: step.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent orders + quick actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className="lg:col-span-2 border border-line rounded-[12px] bg-ivory p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-ink">{t(locale, 'সাম্প্রতিক ডেমো অর্ডার', 'Recent Demo Orders')}</h3>
          {orders.length === 0 ? (
            <p className="text-xs text-ink-muted py-3">
              {t(locale, 'রেডিমেড বা কাস্টম টেইলারিং থেকে অর্ডার দিলে এখানে তালিকা দেখা যাবে।', 'Orders placed from Readymade or Custom Tailoring appear here immediately.')}
            </p>
          ) : (
            <div className="divide-y divide-line">
              {orders.slice(0, 4).map((ord) => (
                <div key={ord.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <strong className="font-mono text-forest">{ord.order_no}</strong>
                    <span className="ml-2 text-ink-muted">
                      {locale === 'en' ? STATUS_LABELS[ord.status].en : STATUS_LABELS[ord.status].bn}
                    </span>
                  </div>
                  <span className="font-bold text-ink tabular-nums">
                    {formatMoneyLocale(ord.total_bdt, locale)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-line rounded-[12px] bg-ivory p-4 space-y-2">
          <h3 className="text-sm font-semibold text-ink">{t(locale, 'দ্রুত কাজ', 'Quick Actions')}</h3>
          {[
            { path: '/readymade', label: t(locale, 'রেডিমেড কিনুন', 'Shop Readymade'), Icon: Shirt },
            { path: '/custom-tailoring', label: t(locale, 'কাস্টম অর্ডার দিন', 'Custom Tailoring'), Icon: Scissors },
            { path: '/track-order', label: t(locale, 'অর্ডার ট্র্যাক করুন', 'Track Order'), Icon: Activity },
          ].map(({ path, label, Icon }) => (
            <button
              key={path}
              type="button"
              onClick={() => onNavigate(path)}
              className="w-full min-h-[40px] px-3 rounded-[9px] border border-gold-border/70 bg-ivory-surface hover:bg-forest-soft text-xs font-semibold text-ink flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Icon className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                {label}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Phase 15B — Employee Dedicated Interactive Overview
 * (Assigned tasks, completion donut, workload distribution, productivity overview)
 */
export function EmployeeAnalyticsOverview({
  snapshot,
  locale,
}: {
  snapshot: DemoDashboardSnapshot;
  locale: AppLocale;
}) {
  const [range, setRange] = useState<AnalyticsDateRange>('all');
  const fmtInt = (n: number) => (locale === 'en' ? String(n) : toBnDigits(n));

  const orders = useMemo(() => filterOrdersByRange(snapshot.orders, range), [snapshot.orders, range]);
  const assigned = orders.filter((o) => o.assigned_employee_id && o.status !== 'cancelled');
  const completed = orders.filter((o) => o.status === 'ready' || o.status === 'delivered');
  const pending = orders.filter(
    (o) =>
      o.status === 'measurement_pending' ||
      o.status === 'confirmed' ||
      o.status === 'cutting' ||
      o.status === 'stitching' ||
      o.status === 'quality_check',
  );
  const activeOrDone = orders.filter((o) => o.status !== 'cancelled');
  const completionPct =
    activeOrDone.length > 0 ? Math.round((completed.length / activeOrDone.length) * 100) : 0;

  const completionDonut: DonutSegment[] = [
    { key: 'completed', label: t(locale, 'সম্পন্ন / প্রস্তুত', 'Completed / Ready'), value: completed.length, color: '#0f3d2e' },
    { key: 'pending', label: t(locale, 'চলমান / অপেক্ষমাণ', 'Pending / Active'), value: pending.length, color: '#b8924a' },
  ];

  const workloadBars = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    for (const emp of snapshot.employees) map.set(emp.id, { name: emp.name_bn, count: 0 });
    for (const ord of assigned) {
      const key = ord.assigned_employee_id!;
      const cur = map.get(key) ?? { name: ord.assigned_employee_name || key, count: 0 };
      cur.count += 1;
      map.set(key, cur);
    }
    return [...map.values()];
  }, [assigned, snapshot.employees]);
  const maxW = Math.max(1, ...workloadBars.map((b) => b.count));

  const stageSeries = useMemo(
    () => buildDailySeries(completed, locale, () => 1),
    [completed, locale],
  );

  return (
    <section
      data-testid="bt-role-overview-employee"
      className="border border-gold-border/65 rounded-[16px] bg-ivory-surface p-4 sm:p-5 space-y-4 no-print"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-lg font-bold text-ink">
            {t(locale, 'এমপ্লয়ী লাইভ উৎপাদন ও কাজের সারাংশ', 'Employee Productivity & Workload Overview')}
          </h2>
          <p className="text-xs text-ink-muted">
            {t(locale, 'অ্যাডমিন থেকে নির্ধারিত কাজ ও বাস্তবসম্মত অগ্রগতির চিত্র।', 'Live tasks and completion analytics from IndexedDB.')}
          </p>
        </div>
        <DateRangePills range={range} onChange={setRange} locale={locale} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {[
          { label: t(locale, 'নির্ধারিত কাজ', 'Assigned'), val: fmtInt(assigned.length), Icon: ClipboardList },
          { label: t(locale, 'অপেক্ষমাণ / চলমান', 'Pending'), val: fmtInt(pending.length), Icon: Activity },
          { label: t(locale, 'প্রস্তুত / সম্পন্ন', 'Completed'), val: fmtInt(completed.length), Icon: CheckCircle2 },
          { label: t(locale, 'সম্পন্নের হার', 'Completion Rate'), val: `${fmtInt(completionPct)}%`, Icon: Sparkles },
        ].map(({ label, val, Icon }) => (
          <div key={label} className="border border-line rounded-[12px] bg-ivory p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] text-ink-muted truncate">{label}</p>
              <p className="font-serif text-lg sm:text-xl font-bold text-ink tabular-nums mt-0.5 truncate">{val}</p>
            </div>
            <span className="w-9 h-9 rounded-[10px] bg-forest-soft text-forest inline-flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <InteractiveDonutCard
          title={t(locale, 'সম্পন্ন বনাম বাকি কাজ', 'Task Completion')}
          centerSub={t(locale, 'কাজ', 'TASKS')}
          segments={completionDonut}
          locale={locale}
          emptyText={t(locale, 'কাজ নির্ধারিত হলে চার্ট দেখা যাবে।', 'Assigned orders will appear here.')}
        />

        <div className="border border-line rounded-[14px] bg-ivory p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-ink">{t(locale, 'টিম ওয়ার্কলোড বিতরণ', 'Workload Distribution')}</h3>
          <div className="space-y-2 text-xs">
            {workloadBars.length === 0 ? (
              <p className="text-ink-subtle">{t(locale, 'কোনো কর্মীর তথ্য নেই।', 'No staff loaded.')}</p>
            ) : (
              workloadBars.slice(0, 5).map((b) => (
                <div key={b.name} className="space-y-1">
                  <div className="flex justify-between gap-2">
                    <span className="truncate text-ink">{b.name}</span>
                    <span className="tabular-nums font-semibold text-forest">{fmtInt(b.count)}</span>
                  </div>
                  <div className="h-2 bg-sand/70 rounded-full overflow-hidden">
                    <div className="h-full bg-forest rounded-full transition-all" style={{ width: `${Math.round((b.count / maxW) * 100)}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <InteractiveTrendCard
          title={t(locale, 'দৈনিক সম্পন্ন কাজ', 'Productivity Trend')}
          points={stageSeries}
          locale={locale}
          valueFormat="count"
          emptyText={t(locale, 'প্রস্তুত বা ডেলিভার্ড অর্ডার হলে গ্রাফ পূর্ণ হবে।', 'Completed orders populate productivity trend.')}
        />
      </div>
    </section>
  );
}

/**
 * Phase 15B — Workshop Desk Dedicated Interactive Overview
 * (Production pipeline, garment distribution, daily completed garments, pending measurements)
 */
export function DeskAnalyticsOverview({
  snapshot,
  locale,
}: {
  snapshot: DemoDashboardSnapshot;
  locale: AppLocale;
}) {
  const [range, setRange] = useState<AnalyticsDateRange>('all');
  const fmtInt = (n: number) => (locale === 'en' ? String(n) : toBnDigits(n));

  const orders = useMemo(() => filterOrdersByRange(snapshot.orders, range), [snapshot.orders, range]);
  const nonCancelledOrderIds = useMemo(
    () => new Set(orders.filter((o) => o.status !== 'cancelled').map((o) => o.id)),
    [orders],
  );
  const items = useMemo(
    () => snapshot.items.filter((it) => nonCancelledOrderIds.has(it.order_id)),
    [snapshot.items, nonCancelledOrderIds],
  );

  const measPending = orders.filter((o) => o.status === 'measurement_pending').length;
  const cuttingStitching = orders.filter((o) => o.status === 'cutting' || o.status === 'stitching').length;
  const qcReady = orders.filter((o) => o.status === 'quality_check' || o.status === 'ready').length;
  const completedOrders = orders.filter((o) => o.status === 'ready' || o.status === 'delivered');

  const garmentSegments = useMemo<DonutSegment[]>(() => {
    const labelMap: Record<string, { bn: string; en: string }> = {
      custom: { bn: 'কাস্টম', en: 'Custom' },
      custom_tailoring: { bn: 'কাস্টম টেইলারিং', en: 'Custom Tailoring' },
      readymade: { bn: 'রেডিমেড', en: 'Readymade' },
      panjabi: { bn: 'পাঞ্জাবি', en: 'Panjabi' },
      jubba: { bn: 'জুব্বা', en: 'Jubba' },
      pajama: { bn: 'পায়জামা', en: 'Pajama' },
      sherwani: { bn: 'শেরওয়ানি', en: 'Sherwani' },
      koti: { bn: 'কোটি', en: 'Koti' },
      suit: { bn: 'স্যুট', en: 'Suit' },
      blazer: { bn: 'ব্লেজার', en: 'Blazer' },
      coat: { bn: 'কোট', en: 'Coat' },
      shirt: { bn: 'শার্ট', en: 'Shirt' },
      pant: { bn: 'প্যান্ট', en: 'Pant' },
      'blazer-pant': { bn: 'ব্লেজার প্যান্ট', en: 'Blazer Pant' },
      'formal-dress': { bn: 'ফরমাল ড্রেস', en: 'Formal Dress' },
    };
    const map = new Map<string, number>();
    for (const it of items) {
      const rawKey = (it.category_slug || (it.item_type === 'custom_tailoring' ? 'custom' : 'readymade')).toLowerCase();
      map.set(rawKey, (map.get(rawKey) ?? 0) + it.qty);
    }
    const palette = ['#0f3d2e', '#b8924a', '#1b5f87', '#48896f', '#7c5c20', '#9a3027'];
    return [...map.entries()].map(([key, val], idx) => {
      const localized = labelMap[key];
      const fallback = key.replace(/[-_]+/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
      return {
        key,
        label: localized ? t(locale, localized.bn, localized.en) : fallback,
        value: val,
        color: palette[idx % palette.length],
      };
    });
  }, [items, locale]);

  const pipelineStages: Array<{ key: DemoOrderStatus; bn: string; en: string; color: string }> = [
    { key: 'measurement_pending', bn: 'মাপ বাকি', en: 'Pending Meas.', color: '#b8924a' },
    { key: 'confirmed', bn: 'নিশ্চিত', en: 'Confirmed', color: '#0f3d2e' },
    { key: 'cutting', bn: 'কাটিং', en: 'Cutting', color: '#1f5a46' },
    { key: 'stitching', bn: 'সেলাই', en: 'Stitching', color: '#2e725a' },
    { key: 'quality_check', bn: 'মান যাচাই', en: 'QC', color: '#48896f' },
    { key: 'ready', bn: 'প্রস্তুত', en: 'Ready', color: '#1b5f87' },
    { key: 'delivered', bn: 'ডেলিভার্ড', en: 'Delivered', color: '#0b221a' },
  ];
  const maxPipe = Math.max(1, ...pipelineStages.map((s) => orders.filter((o) => o.status === s.key).length));
  const dailyDone = useMemo(() => buildDailySeries(completedOrders, locale, () => 1), [completedOrders, locale]);

  return (
    <section
      data-testid="bt-role-overview-desk"
      className="border border-gold-border/65 rounded-[16px] bg-ivory-surface p-4 sm:p-5 space-y-4 no-print"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-lg font-bold text-ink">
            {t(locale, 'ওয়ার্কশপ লাইভ পাইপলাইন ও বিশ্লেষণ', 'Workshop Production Pipeline & Analytics')}
          </h2>
          <p className="text-xs text-ink-muted">
            {t(locale, 'মাপ যাচাই, কাটিং, সেলাই ও প্রস্তুত পোশাকের রিয়েল-টাইম চিত্র।', 'Real-time garment mix, daily throughput, and stage analytics.')}
          </p>
        </div>
        <DateRangePills range={range} onChange={setRange} locale={locale} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {[
          { label: t(locale, 'মাপ যাচাই বাকি', 'Pending Meas.'), val: fmtInt(measPending), Icon: ClipboardList },
          { label: t(locale, 'কাটিং ও সেলাই', 'Cutting / Sewing'), val: fmtInt(cuttingStitching), Icon: Scissors },
          { label: t(locale, 'QC ও প্রস্তুত', 'QC / Ready'), val: fmtInt(qcReady), Icon: Sparkles },
          { label: t(locale, 'মোট পোশাক পিস', 'Garment Pieces'), val: fmtInt(items.reduce((s, it) => s + it.qty, 0)), Icon: Shirt },
        ].map(({ label, val, Icon }) => (
          <div key={label} className="border border-line rounded-[12px] bg-ivory p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] text-ink-muted truncate">{label}</p>
              <p className="font-serif text-lg sm:text-xl font-bold text-ink tabular-nums mt-0.5 truncate">{val}</p>
            </div>
            <span className="w-9 h-9 rounded-[10px] bg-forest-soft text-forest inline-flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="border border-line rounded-[14px] bg-ivory p-4 space-y-2">
          <h3 className="text-sm font-semibold text-ink">{t(locale, 'উৎপাদন পাইপলাইন', 'Production Pipeline')}</h3>
          <div className="space-y-1.5 text-xs">
            {pipelineStages.map((st) => {
              const cnt = orders.filter((o) => o.status === st.key).length;
              return (
                <div key={st.key} className="flex items-center gap-2">
                  <span className="w-24 shrink-0 text-ink-muted truncate">{locale === 'en' ? st.en : st.bn}</span>
                  <div className="flex-1 h-2 bg-sand/70 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${Math.round((cnt / maxPipe) * 100)}%`, backgroundColor: st.color }} />
                  </div>
                  <span className="w-6 text-right tabular-nums font-semibold text-ink">{fmtInt(cnt)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <InteractiveDonutCard
          title={t(locale, 'পোশাক বিতরণ', 'Garment Distribution')}
          centerSub={t(locale, 'পিস', 'PCS')}
          segments={garmentSegments}
          locale={locale}
          emptyText={t(locale, 'চেকআউট থেকে পোশাক যুক্ত হলে চার্ট পূর্ণ হবে।', 'Orders populate garment distribution.')}
        />

        <InteractiveTrendCard
          title={t(locale, 'দৈনিক সম্পন্ন পোশাক', 'Daily Completed Garments')}
          points={dailyDone}
          locale={locale}
          valueFormat="count"
          accentHex="#0f3d2e"
          emptyText={t(locale, 'প্রস্তুত বা ডেলিভার্ড হলে দৈনিক বার পূর্ণ হবে।', 'Completed orders appear here by day.')}
        />
      </div>
    </section>
  );
}
