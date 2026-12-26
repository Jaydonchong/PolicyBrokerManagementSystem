import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { fromISO, displayDate, parseDisplay, monthStart } from '../../date-utils';
import { CalendarMonth } from './CalendarMonth';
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
  function choose(next: ISODate) {
    inputRef.current?.setCustomValidity('');
    setEdit(null);
    onChange(next);
    closeCalendar();
  }
  function closeCalendar() {
    setOpen(false);
  }
  return (
    <div
      className="q-field q-date-field"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          closeCalendar();
        }
      }}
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
        <div className="q-calendar" role="group" aria-label={`Calendar for ${label}`}>
          <CalendarMonth
            month={month}
            from={value}
            to={value}
            onChoose={choose}
            onPrevious={() => setMonth(monthStart(month, -1))}
            onNext={() => setMonth(monthStart(month, 1))}
          />
          {renderFooter?.(closeCalendar)}
        </div>
      )}
    </div>
  );
}
