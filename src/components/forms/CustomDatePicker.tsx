import { KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDateBn, toBnDigits } from '../../domain/format';
import { addDaysIso, getTodayIsoLocal } from './fieldSecurity';

const MONTH_NAMES_BN = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
] as const;

const WEEKDAYS_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'] as const;

export interface CustomDatePickerProps {
  id?: string;
  label: string;
  value: string;
  onChange: (isoDate: string) => void;
  minDateIso?: string;
  maxDateIso?: string;
  hint?: string;
  error?: string | null;
  disabled?: boolean;
  required?: boolean;
}

function toIso(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * ডিফল্ট ব্রাউজার <input type="date"> ছাড়াই বাংলা ক্যালেন্ডার ডেট পিকার।
 * অতীত তারিখ বা অযৌক্তিক ভবিষ্যৎ তারিখ নিষ্ক্রিয় রাখে; Esc চাপলে বন্ধ ও ফোকাস ফেরত।
 */
export function CustomDatePicker({
  id,
  label,
  value,
  onChange,
  minDateIso,
  maxDateIso,
  hint,
  error,
  disabled = false,
  required = false,
}: CustomDatePickerProps) {
  const fallbackId = useId();
  const triggerId = id ?? fallbackId;
  const errorId = `${triggerId}-error`;
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const today = useMemo(() => getTodayIsoLocal(), []);
  const minIso = minDateIso ?? today;
  const maxIso = maxDateIso ?? addDaysIso(today, 365);

  const initialYearMonth = useMemo(() => {
    const base = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : minIso;
    const [y, m] = base.split('-').map(Number);
    return { year: y, monthIndex: m - 1 };
  }, [value, minIso]);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initialYearMonth.year);
  const [viewMonth, setViewMonth] = useState(initialYearMonth.monthIndex);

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

  const calendarDays = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
    const totalDays = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const cells: Array<{ iso: string; day: number; disabled: boolean } | null> = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let day = 1; day <= totalDays; day += 1) {
      const iso = toIso(viewYear, viewMonth, day);
      cells.push({
        iso,
        day,
        disabled: iso < minIso || iso > maxIso,
      });
    }
    return cells;
  }, [viewYear, viewMonth, minIso, maxIso]);

  const shiftMonth = (delta: 1 | -1) => {
    const dt = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth(dt.getUTCMonth());
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
  };

  return (
    <div ref={containerRef} className="space-y-1.5 relative" onKeyDown={handleKeyDown}>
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
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? errorId : undefined}
        disabled={disabled}
        onClick={() => {
          if (!open) {
            setViewYear(initialYearMonth.year);
            setViewMonth(initialYearMonth.monthIndex);
          }
          setOpen((prev) => !prev);
        }}
        className={`w-full min-h-[44px] px-3.5 rounded-[10px] border bg-ivory-surface text-left text-base flex items-center justify-between gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-forest/35 focus:border-forest cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
          error ? 'border-danger' : open ? 'border-forest' : 'border-line hover:border-line-strong'
        }`}
      >
        <span className={value ? 'text-ink tabular-nums' : 'text-ink-subtle'}>
          {value ? formatDateBn(value) : 'তারিখ নির্বাচন করুন'}
        </span>
        <Calendar className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`${label} — ক্যালেন্ডার`}
          className="absolute z-40 mt-1 w-full min-w-[min(290px,calc(100vw-2rem))] max-w-[340px] rounded-[14px] border border-line bg-ivory-surface shadow-lg p-3 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="আগের মাস"
              onClick={() => shiftMonth(-1)}
              className="w-10 h-10 inline-flex items-center justify-center rounded-[8px] border border-line text-ink hover:bg-forest-soft cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="text-sm font-semibold text-ink tabular-nums">
              {MONTH_NAMES_BN[viewMonth]} {toBnDigits(viewYear)}
            </span>
            <button
              type="button"
              aria-label="পরের মাস"
              onClick={() => shiftMonth(1)}
              className="w-10 h-10 inline-flex items-center justify-center rounded-[8px] border border-line text-ink hover:bg-forest-soft cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-ink-muted">
            {WEEKDAYS_BN.map((dayName) => (
              <div key={dayName} className="py-1">
                {dayName}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />;
              const selected = cell.iso === value;
              const isToday = cell.iso === today;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={cell.disabled}
                  aria-label={formatDateBn(cell.iso)}
                  aria-pressed={selected}
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`min-h-[40px] rounded-[8px] text-sm tabular-nums transition-colors ${
                    cell.disabled
                      ? 'text-ink-subtle/50 cursor-not-allowed'
                      : selected
                      ? 'bg-forest text-white font-semibold cursor-pointer'
                      : isToday
                      ? 'border border-forest text-forest font-medium hover:bg-forest-soft cursor-pointer'
                      : 'text-ink hover:bg-forest-soft cursor-pointer'
                  }`}
                >
                  {toBnDigits(cell.day)}
                </button>
              );
            })}
          </div>
        </div>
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
