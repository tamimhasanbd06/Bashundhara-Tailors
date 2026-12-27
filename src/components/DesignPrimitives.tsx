import { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { Minus, Plus } from 'lucide-react';
import { formatBdtFromMinor, formatDateBn, toBnDigits } from '../domain/format';

/**
 * বসুন্ধরা টেইলার্স — ০২-ডিজাইন-সিস্টেম ভিত্তিক সাধারণ উপাদানসমূহ
 * ব্র্যান্ড.css মান অনুসরণ: ন্যূনতম স্পর্শক্ষেত্র ৪৪px, স্পষ্ট ফোকাস রিং, কনট্রাস্ট ≥ ৪.৫:১
 */

export function Button({
  variant = 'primary',
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
}) {
  const styles = {
    primary:
      'bg-forest hover:bg-forest-hover text-white border border-gold/30 hover:border-gold/70 shadow-sm hover:shadow-[0_8px_18px_-10px_rgba(15,61,46,0.45)]',
    secondary:
      'border border-gold-border text-forest bg-ivory-surface hover:bg-forest hover:text-white hover:border-forest',
    danger: 'bg-danger text-white hover:opacity-92 border border-danger/20',
    ghost: 'text-ink hover:bg-sand/70 hover:text-forest',
  }[variant];

  return (
    <button
      className={`group inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-[10px] text-sm font-medium whitespace-nowrap transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${styles} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function FieldInput({
  id,
  label,
  hint,
  error,
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error) || undefined}
        className={`w-full min-h-[44px] px-3 rounded-[10px] border bg-ivory-surface text-base text-ink placeholder:text-ink-subtle ${
          error ? 'border-danger' : 'border-line'
        } ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-ink-muted">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function QuantityStepper({
  value,
  min = 1,
  max = 20,
  label = 'পরিমাণ',
  onChange,
}: {
  value: number;
  min?: number;
  max?: number;
  label?: string;
  onChange: (next: number) => void;
}) {
  return (
    <div className="inline-flex items-center border border-line rounded-[10px] bg-ivory-surface" role="group" aria-label={label}>
      <button
        type="button"
        aria-label="কমান"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="w-11 h-11 inline-flex items-center justify-center text-ink disabled:opacity-40 cursor-pointer"
      >
        <Minus className="w-4 h-4" aria-hidden="true" />
      </button>
      <span className="px-3 text-sm font-semibold text-ink tabular-nums min-w-[2.5rem] text-center">
        {toBnDigits(value)}
      </span>
      <button
        type="button"
        aria-label="বাড়ান"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="w-11 h-11 inline-flex items-center justify-center text-ink disabled:opacity-40 cursor-pointer"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function MoneyText({ minor, className = '' }: { minor: number; className?: string }) {
  return <span className={`tabular-nums whitespace-nowrap money ${className}`}>{formatBdtFromMinor(minor)}</span>;
}

export function DateText({ isoDate, className = '' }: { isoDate: string | null | undefined; className?: string }) {
  return <span className={`tabular-nums ${className}`}>{formatDateBn(isoDate)}</span>;
}

export function DemoNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="border border-line bg-ivory-surface rounded-[10px] px-4 py-3 text-xs text-ink-muted">
      {children ?? 'ডেমো সংস্করণ • সব মূল্য উদাহরণ ও নমুনা তথ্য'}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'নিশ্চিত করুন',
  cancelLabel = 'বাতিল',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bt-confirm-title"
    >
      <div className="w-full max-w-[440px] rounded-[14px] border border-line bg-ivory-surface p-6 space-y-4">
        <h2 id="bt-confirm-title" className="font-display text-xl font-bold text-ink">
          {title}
        </h2>
        <p className="text-sm text-ink-muted leading-relaxed">{description}</p>
        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button type="button" variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
