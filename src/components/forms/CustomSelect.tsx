import { KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface CustomSelectOption<T extends string = string> {
  value: T;
  labelBn: string;
  descriptionBn?: string;
  disabled?: boolean;
}

export interface CustomSelectProps<T extends string = string> {
  id?: string;
  label: string;
  value: T | '';
  options: readonly CustomSelectOption<T>[];
  placeholderBn?: string;
  onChange: (value: T) => void;
  hint?: string;
  error?: string | null;
  disabled?: boolean;
  required?: boolean;
}

/**
 * ডিফল্ট ব্রাউজার <select> ছাড়াই সম্পূর্ণ কিবোর্ড-অ্যাক্সেসিবল কাস্টম ড্রপডাউন।
 * ArrowUp/ArrowDown, Enter, Space, Esc ও বাইরে ক্লিক বন্ধ সমর্থিত; কেবল হুইটলিস্ট মান গৃহীত।
 */
export function CustomSelect<T extends string = string>({
  id,
  label,
  value,
  options,
  placeholderBn = 'নির্বাচন করুন',
  onChange,
  hint,
  error,
  disabled = false,
  required = false,
}: CustomSelectProps<T>) {
  const fallbackId = useId();
  const triggerId = id ?? fallbackId;
  const listboxId = `${triggerId}-listbox`;
  const errorId = `${triggerId}-error`;
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(() =>
    Math.max(
      0,
      options.findIndex((o) => o.value === value && !o.disabled),
    ),
  );

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const moveActive = (delta: 1 | -1) => {
    if (options.length === 0) return;
    let next = activeIndex;
    for (let i = 0; i < options.length; i += 1) {
      next = (next + delta + options.length) % options.length;
      if (!options[next].disabled) {
        setActiveIndex(next);
        return;
      }
    }
  };

  const commitOption = (option: CustomSelectOption<T> | undefined) => {
    if (!option || option.disabled) return;
    // হুইটলিস্ট যাচাই: কেবল প্রদত্ত options তালিকার মানই গ্রহণ করা হবে
    const isAllowed = options.some((o) => o.value === option.value && !o.disabled);
    if (!isAllowed) return;
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        moveActive(1);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        moveActive(-1);
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        commitOption(options[activeIndex]);
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
  };

  return (
    <div ref={containerRef} className="space-y-1.5 relative">
      <label htmlFor={triggerId} className="block text-sm font-medium text-ink">
        {label}
        {required && (
          <span className="text-danger ml-1" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? errorId : undefined}
        disabled={disabled}
        onClick={() => {
          if (!open) {
            const idx = options.findIndex((o) => o.value === value && !o.disabled);
            setActiveIndex(idx >= 0 ? idx : Math.max(0, options.findIndex((o) => !o.disabled)));
          }
          setOpen((prev) => !prev);
        }}
        onKeyDown={handleKeyDown}
        className={`w-full min-h-[44px] px-3.5 rounded-[10px] border bg-ivory-surface text-left text-base flex items-center justify-between gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-forest/35 focus:border-forest cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
          error ? 'border-danger' : open ? 'border-forest' : 'border-line hover:border-line-strong'
        }`}
      >
        <span className={selectedOption ? 'text-ink truncate' : 'text-ink-subtle truncate'}>
          {selectedOption ? selectedOption.labelBn : placeholderBn}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-ink-muted shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={label}
          className="absolute z-40 mt-1 w-full max-h-64 overflow-y-auto rounded-[12px] border border-line bg-ivory-surface shadow-lg p-1.5 space-y-0.5"
        >
          {options.map((opt, idx) => {
            const selected = opt.value === value;
            const active = idx === activeIndex;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={selected}
                aria-disabled={opt.disabled || undefined}
                onMouseEnter={() => {
                  if (!opt.disabled) setActiveIndex(idx);
                }}
                onClick={() => commitOption(opt)}
                className={`min-h-[44px] px-3 py-2 rounded-[8px] flex items-center justify-between gap-2 text-sm transition-colors ${
                  opt.disabled
                    ? 'text-ink-subtle cursor-not-allowed opacity-60'
                    : active
                    ? 'bg-forest-soft text-ink cursor-pointer'
                    : 'text-ink hover:bg-forest-soft/60 cursor-pointer'
                }`}
              >
                <span className="space-y-0.5">
                  <span className={selected ? 'block font-semibold text-forest' : 'block'}>
                    {opt.labelBn}
                  </span>
                  {opt.descriptionBn && (
                    <span className="block text-xs text-ink-muted">{opt.descriptionBn}</span>
                  )}
                </span>
                {selected && <Check className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />}
              </li>
            );
          })}
        </ul>
      )}

      {hint && !error && <p className="text-xs text-ink-muted">{hint}</p>}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
