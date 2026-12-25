import { InputHTMLAttributes, useId } from 'react';
import { X } from 'lucide-react';

export interface CustomInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  label: string;
  value: string;
  onValueChange: (nextValue: string) => void;
  hint?: string;
  error?: string | null;
  clearable?: boolean;
  maskedPreview?: string | null;
}

/**
 * ব্র্যান্ড ডিজাইন সিস্টেম অনুযায়ী কাস্টম ইনপুট ফিল্ড।
 * ন্যূনতম উচ্চতা ৪৪px, স্পষ্ট ফোকাস রিং, ও বাংলা ত্রুটি বার্তা।
 */
export function CustomInput({
  id,
  label,
  value,
  onValueChange,
  hint,
  error,
  clearable = false,
  maskedPreview,
  className = '',
  disabled,
  required,
  ...rest
}: CustomInputProps) {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-medium text-ink">
        {label}
        {required && (
          <span className="text-danger ml-1" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <div className="relative">
        <input
          id={inputId}
          value={value}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          onChange={(e) => onValueChange(e.target.value)}
          className={`w-full min-h-[44px] px-3.5 rounded-[10px] border bg-ivory-surface text-base text-ink placeholder:text-ink-subtle transition-colors focus:outline-none focus:ring-2 focus:ring-forest/35 focus:border-forest disabled:opacity-60 disabled:cursor-not-allowed ${
            clearable && value ? 'pr-11' : ''
          } ${error ? 'border-danger focus:ring-danger/25 focus:border-danger' : 'border-line hover:border-line-strong'} ${className}`}
          {...rest}
        />

        {clearable && value && !disabled && (
          <button
            type="button"
            aria-label={`${label} মুছুন`}
            onClick={() => onValueChange('')}
            className="w-10 h-10 absolute right-1 top-1/2 -translate-y-1/2 inline-flex items-center justify-center rounded-[8px] text-ink-muted hover:text-ink hover:bg-forest-soft cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {maskedPreview && !error && (
        <p className="text-xs text-forest tabular-nums">মাস্কড প্রিভিউ: {maskedPreview}</p>
      )}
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
