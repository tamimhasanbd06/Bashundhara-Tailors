'use client';

import { Check } from 'lucide-react';
import {
  CommerceOrder,
  CommerceOrderItem,
  CommerceOrderStatusEntry,
  ORDER_STAGE_LABELS,
  ORDER_STAGE_ORDER,
} from '../../domain/commerce';
import { AppLocale, formatDhakaDateLocale, formatMoneyLocale, t } from '../../services/i18n';

export function CommerceOrderTimelineCard({
  order,
  items,
  history,
  locale,
}: {
  order: CommerceOrder;
  items: CommerceOrderItem[];
  history: CommerceOrderStatusEntry[];
  locale: AppLocale;
}) {
  const currentIdx = Math.max(0, ORDER_STAGE_ORDER.indexOf(order.stage));

  return (
    <article className="rounded-[16px] border border-gold-border/60 bg-ivory-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="text-xs text-ink-muted">{t(locale, 'অর্ডার নম্বর', 'Order No.')}</p>
          <p className="font-mono text-lg font-bold text-forest">{order.order_no}</p>
          <p className="text-xs text-ink-muted mt-0.5">
            {formatDhakaDateLocale(order.created_at, locale)} · {order.customer_name}
          </p>
        </div>
        <div className="text-right">
          <span className="inline-block px-3 py-1 rounded-[6px] text-xs font-semibold bg-forest-soft text-forest">
            {locale === 'en'
              ? ORDER_STAGE_LABELS[order.stage].en
              : ORDER_STAGE_LABELS[order.stage].bn}
          </span>
          <p className="text-base font-bold text-ink tabular-nums mt-1">
            {formatMoneyLocale(order.total_bdt, locale)}
          </p>
        </div>
      </div>

      {/* 7-Stage Progress Bar */}
      <ol className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2" aria-label={t(locale, 'অর্ডার পর্যায়', 'Production stages')}>
        {ORDER_STAGE_ORDER.map((stage, idx) => {
          const done = idx <= currentIdx;
          const active = idx === currentIdx;
          return (
            <li
              key={stage}
              className={`rounded-[10px] border px-2.5 py-2 text-center text-[11px] font-semibold flex flex-col items-center gap-1 ${
                active
                  ? 'bg-forest text-ivory border-forest'
                  : done
                    ? 'bg-forest-soft text-forest border-forest/30'
                    : 'bg-ivory text-ink-muted border-line'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] ${
                  active ? 'bg-gold text-midnight' : done ? 'bg-forest text-ivory' : 'bg-line/70 text-ink-muted'
                }`}
              >
                {done ? <Check className="w-3 h-3" aria-hidden="true" /> : idx + 1}
              </span>
              <span className="leading-tight">
                {locale === 'en' ? ORDER_STAGE_LABELS[stage].en : ORDER_STAGE_LABELS[stage].bn}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Immutable Order Items Snapshot */}
      <div className="space-y-2 border-t border-line pt-4">
        <p className="text-xs font-semibold text-ink-muted">
          {t(locale, 'অর্ডারকৃত আইটেমসমূহ (সংরক্ষিত স্ন্যাপশট)', 'Ordered Items (Immutable Snapshot)')}
        </p>
        <ul className="divide-y divide-line/60 text-sm">
          {items.map((item) => (
            <li key={item.id} className="py-2.5 flex justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-ivory border border-line text-forest mr-2">
                  {item.item_type}
                </span>
                {item.readymade_snapshot ? (
                  <span className="font-medium text-ink">
                    {locale === 'en'
                      ? item.readymade_snapshot.product_name_en
                      : item.readymade_snapshot.product_name_bn}{' '}
                    ({item.readymade_snapshot.color_name_en} / {item.readymade_snapshot.size_code})
                  </span>
                ) : item.custom_snapshot ? (
                  <span className="font-medium text-ink">
                    {locale === 'en'
                      ? item.custom_snapshot.garment_name_en
                      : item.custom_snapshot.garment_name_bn}{' '}
                    — {locale === 'en' ? item.custom_snapshot.fabric_name_en : item.custom_snapshot.fabric_name_bn}{' '}
                    ({item.custom_snapshot.required_yards} yd)
                  </span>
                ) : null}
                <span className="text-xs text-ink-muted ml-2">× {item.qty}</span>
              </div>
              <span className="font-semibold text-ink tabular-nums shrink-0">
                {formatMoneyLocale(item.line_total_bdt, locale)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Status History */}
      {history.length > 0 && (
        <div className="border-t border-line pt-4 space-y-1.5">
          <p className="text-xs font-semibold text-ink-muted">
            {t(locale, 'অগ্রগতির ইতিহাস', 'Status History')}
          </p>
          {history.map((h) => (
            <div key={h.id} className="text-xs text-ink-muted flex flex-wrap justify-between gap-2">
              <span>
                <strong className="text-ink">
                  {locale === 'en' ? ORDER_STAGE_LABELS[h.stage].en : ORDER_STAGE_LABELS[h.stage].bn}
                </strong>{' '}
                — {locale === 'en' ? h.note_en : h.note_bn}
              </span>
              <span className="tabular-nums">{formatDhakaDateLocale(h.created_at, locale)}</span>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
