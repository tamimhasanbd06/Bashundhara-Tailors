import { ReactNode } from 'react';

export type BadgeTone = 'emerald' | 'gold' | 'sand' | 'danger' | 'neutral';

export function Badge({
  tone = 'emerald',
  className = '',
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  const toneClass = {
    emerald: 'bg-forest-soft text-forest border-forest/25',
    gold: 'bg-warn-soft text-warn border-gold-border',
    sand: 'bg-sand text-ink border-gold-border/60',
    danger: 'bg-danger-soft text-danger border-danger/30',
    neutral: 'bg-ivory-surface text-ink-muted border-line',
  }[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${toneClass} ${className}`}
    >
      {children}
    </span>
  );
}
