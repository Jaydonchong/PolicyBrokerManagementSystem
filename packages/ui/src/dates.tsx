import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export type ISODate = string;
export interface DatePickerProps {
  label: string;
  value: ISODate | null;
  onChange: (value: ISODate | null) => void;
  renderFooter?: (close: () => void) => ReactNode;
}
export interface DateRange {
  from: ISODate | null;
  to: ISODate | null;
}
export interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  quick: { forward: boolean; backward: boolean; current: boolean };
  today?: ISODate;
}

function toISO(date: Date): ISODate {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function fromISO(value: ISODate | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return toISO(date) === value ? date : null;
}
function displayDate(value: ISODate | null): string {
  const date = fromISO(value);
  return date
    ? `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`
    : '';
}
function parseDisplay(value: string): ISODate | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  return fromISO(iso) ? iso : null;
}
function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}
function monthStart(date: Date, offset = 0): Date {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1);
}
function monthEnd(date: Date, offset = 0): Date {
  return new Date(date.getFullYear(), date.getMonth() + offset + 1, 0);
}

export function DatePicker({ label, value, onChange, renderFooter }: DatePickerProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.setCustomValidity('');
  }, [value]);
  const [edit, setEdit] = useState<{ base: ISODate | null; text: string; invalid: boolean } | null>(
    null,
  );
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => fromISO(value) ?? new Date());
  const draft = edit?.base === value ? edit.text : displayDate(value);
  const invalid = edit?.base === value && edit.invalid;
  function commit() {
    const parsed = parseDisplay(draft);
    if (!draft.trim()) {
      setEdit(null);
      onChange(null);
      return;
    }
    if (!parsed) {
      setEdit({ base: value, text: draft, invalid: true });
      return;
    }
    setEdit(null);
    onChange(parsed);
  }
  function choose(date: Date) {
    const next = toISO(date);
    inputRef.current?.setCustomValidity('');
    setEdit(null);
    onChange(next);
    closeCalendar();
  }
  function closeCalendar() {
    setOpen(false);
  }
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const offset = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const days = new Date(year, monthIndex + 1, 0).getDate();
  return (
    <div
      className="q-field q-date-field"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          commit();
          setOpen(false);
        }
      }}
    >
      <label htmlFor={id}>{label}</label>
      <div className="q-date-control">
        <input
          ref={inputRef}
          id={id}
          value={draft}
          placeholder="DD/MM/YYYY"
          inputMode="numeric"
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onChange={(event) => {
            const text = event.target.value;
            const invalidDate = Boolean(text.trim() && !parseDisplay(text));
            event.currentTarget.setCustomValidity(
              invalidDate ? 'Enter a valid date in DD/MM/YYYY format.' : '',
            );
            setEdit({ base: value, text, invalid: false });
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commit();
              setOpen(false);
            }
            if (event.key === 'Escape') setOpen(false);
          }}
        />
        <button
          type="button"
          className="q-calendar-trigger"
          aria-label={`Open calendar for ${label}`}
          aria-expanded={open}
          onClick={() => {
            if (!open) setMonth(fromISO(value) ?? new Date());
            setOpen(!open);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M7 3v4m10-4v4M3 10h18" />
          </svg>
        </button>
      </div>
      {invalid && (
        <small className="q-error" id={`${id}-error`}>
          Enter a valid date in DD/MM/YYYY format.
        </small>
      )}
      {open && (
        <div
          className="q-calendar"
          role="group"
          aria-label={`Calendar for ${label}`}
          onKeyDown={(event) => {
            if (event.key === 'Escape') closeCalendar();
          }}
        >
          <div className="q-calendar-header">
            <strong>{month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</strong>
            <div>
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setMonth(monthStart(month, -1))}
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setMonth(monthStart(month, 1))}
              >
                ›
              </button>
            </div>
          </div>
          <div className="q-calendar-grid">
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((day) => (
              <span className="q-weekday" key={day}>
                {day}
              </span>
            ))}
            {Array.from({ length: offset }, (_, index) => (
              <span key={`blank-${index}`} />
            ))}
            {Array.from({ length: days }, (_, index) => {
              const date = new Date(year, monthIndex, index + 1);
              return (
                <button
                  type="button"
                  key={index}
                  className="q-day"
                  aria-label={displayDate(toISO(date))}
                  aria-pressed={toISO(date) === value}
                  onClick={() => choose(date)}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
          {renderFooter?.(closeCalendar)}
        </div>
      )}
    </div>
  );
}

function getRanges(today: Date, quick: DateRangePickerProps['quick']) {
  const tomorrow = addDays(today, 1);
  const yesterday = addDays(today, -1);
  const quarter = Math.floor(today.getMonth() / 3) * 3;
  const quarterStart = (offset: number) => new Date(today.getFullYear(), quarter + offset * 3, 1);
  const quarterEnd = (offset: number) => new Date(today.getFullYear(), quarter + offset * 3 + 3, 0);
  const weekStart = addDays(today, -((today.getDay() + 6) % 7));
  const ranges: { label: string; from: Date; to: Date }[] = [];
  if (quick.forward)
    ranges.push(
      { label: 'Next 7 days', from: tomorrow, to: addDays(today, 7) },
      { label: 'Next 1 month', from: tomorrow, to: monthEnd(today, 1) },
      { label: 'Next 3 months', from: tomorrow, to: monthEnd(today, 3) },
      { label: 'Next quarter', from: quarterStart(1), to: quarterEnd(1) },
      { label: 'Rest of this year', from: tomorrow, to: new Date(today.getFullYear(), 11, 31) },
    );
  if (quick.backward)
    ranges.push(
      { label: 'Last 7 days', from: addDays(today, -7), to: yesterday },
      { label: 'Last month', from: monthStart(today, -1), to: monthEnd(today, -1) },
      { label: 'Last 3 months', from: monthStart(today, -3), to: monthEnd(today, -1) },
      { label: 'Last quarter', from: quarterStart(-1), to: quarterEnd(-1) },
      { label: 'YTD', from: new Date(today.getFullYear(), 0, 1), to: today },
    );
  if (quick.current)
    ranges.push(
      { label: 'This week', from: weekStart, to: addDays(weekStart, 6) },
      { label: 'This month', from: monthStart(today), to: monthEnd(today) },
      { label: 'This quarter', from: quarterStart(0), to: quarterEnd(0) },
      {
        label: 'This year',
        from: new Date(today.getFullYear(), 0, 1),
        to: new Date(today.getFullYear(), 11, 31),
      },
    );
  return ranges.filter((range) => range.from <= range.to);
}

export function DateRangePicker({ value, onChange, quick, today }: DateRangePickerProps) {
  const invalid = Boolean(value.from && value.to && value.from > value.to);
  const ranges = getRanges(fromISO(today ?? null) ?? new Date(), quick);
  function renderQuickRanges(close: () => void) {
    if (!ranges.length) return null;
    return (
      <div className="q-quick-ranges" aria-label="Quick date ranges">
        {ranges.map((range) => {
          const from = toISO(range.from);
          const to = toISO(range.to);
          return (
            <button
              type="button"
              key={range.label}
              aria-pressed={value.from === from && value.to === to}
              onClick={() => {
                onChange({ from, to });
                close();
              }}
            >
              {range.label}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className="q-range">
      <div className="q-range-fields">
        <DatePicker
          label="From"
          value={value.from}
          onChange={(from) => onChange({ ...value, from })}
          renderFooter={renderQuickRanges}
        />
        <DatePicker
          label="To"
          value={value.to}
          onChange={(to) => onChange({ ...value, to })}
          renderFooter={renderQuickRanges}
        />
      </div>
      {invalid && <small className="q-error">From must be on or before To.</small>}
      <button
        className="q-link-button"
        type="button"
        onClick={() => onChange({ from: null, to: null })}
      >
        Clear range
      </button>
    </div>
  );
}
