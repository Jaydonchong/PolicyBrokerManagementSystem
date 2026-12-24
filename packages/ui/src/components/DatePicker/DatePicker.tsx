import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { toISO, fromISO, displayDate, parseDisplay, monthStart } from '../../date-utils';
import './styles.scss';

export type ISODate = string;

export interface DatePickerProps {
  label: string;
  value: ISODate | null;
  onChange: (value: ISODate | null) => void;
  renderFooter?: (close: () => void) => ReactNode;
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
      <div className="q-control q-date-control">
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
