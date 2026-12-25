import { TextareaHTMLAttributes, useId } from 'react';
import { toBnDigits } from '../../domain/format';

export interface CustomTextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> {
  label: string;
  value: string;
  onValueChange: (nextValue: string) => void;
  maxChars?: number;
  hint?: string;
  error?: string | null;
}

/**
 * ব্র্যান্ড ডিজাইন সিস্টেম অনুযায়ী কাস্টম টেক্সটএরিয়া (লাইভ অক্ষর গণনা ও ত্রুটি গার্ডসহ)।
 */
export function CustomTextarea({
  id,
  label,
  value,
  onValueChange,
  maxChars = 300,
  hint,
  error,
  className = '',
  rows = 3,
  disabled,
  required,
  ...rest
}: CustomTextareaProps) {
  const fallbackId = useId();
  const areaId = id ?? fallbackId;
  const errorId = `${areaId}-error`;
  const hintId = `${areaId}-hint`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={areaId} className="block text-sm font-medium text-ink">
          {label}
          {required && (
            <span className="text-danger ml-1" aria-hidden="true">
              *
            </span>
          )}
        </label>
        <span className="text-xs text-ink-muted tabular-nums">
          {toBnDigits(value.length)}/{toBnDigits(maxChars)}
        </span>
      </div>

      <textarea
        id={areaId}
        rows={rows}
        value={value}
        maxLength={maxChars}
        disabled={disabled}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        onChange={(e) => onValueChange(e.target.value)}
        className={`w-full px-3.5 py-3 rounded-[10px] border bg-ivory-surface text-base text-ink placeholder:text-ink-subtle leading-relaxed transition-colors focus:outline-none focus:ring-2 focus:ring-forest/35 focus:border-forest disabled:opacity-60 disabled:cursor-not-allowed ${
          error ? 'border-danger focus:ring-danger/25 focus:border-danger' : 'border-line hover:border-line-strong'
        } ${className}`}
        {...rest}
      />

      {hint && !error && (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
