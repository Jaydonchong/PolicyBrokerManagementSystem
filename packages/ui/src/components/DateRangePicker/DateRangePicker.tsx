import { useId, useLayoutEffect, useRef, useState } from 'react';
import { CalendarMonth } from '../DatePicker/CalendarMonth';
import type { ISODate } from '../DatePicker/DatePicker';
import {
  addDays,
  displayDate,
  fromISO,
  monthEnd,
  monthStart,
  parseDisplay,
  toISO,
} from '../../date-utils';
import './styles.scss';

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

function getRanges(today: Date, quick: DateRangePickerProps['quick']) {
  const tomorrow = addDays(today, 1);
  const yesterday = addDays(today, -1);
  const quarter = Math.floor(today.getMonth() / 3) * 3;
  const quarterStart = (offset: number) => new Date(today.getFullYear(), quarter + offset * 3, 1);
  const quarterEnd = (offset: number) => new Date(today.getFullYear(), quarter + offset * 3 + 3, 0);
  const weekStart = addDays(today, -((today.getDay() + 6) % 7));
  type Range = { label: string; from: Date; to: Date };
  const columns: Range[][] = [];
  if (quick.backward)
    columns.push([
      { label: 'Last 7 days', from: addDays(today, -7), to: yesterday },
      { label: 'Last month', from: monthStart(today, -1), to: monthEnd(today, -1) },
      { label: 'Last 3 months', from: monthStart(today, -3), to: monthEnd(today, -1) },
      { label: 'Last quarter', from: quarterStart(-1), to: quarterEnd(-1) },
      { label: 'YTD', from: new Date(today.getFullYear(), 0, 1), to: today },
    ]);
  if (quick.current)
    columns.push([
      { label: 'This week', from: weekStart, to: addDays(weekStart, 6) },
      { label: 'This month', from: monthStart(today), to: monthEnd(today) },
      { label: 'This quarter', from: quarterStart(0), to: quarterEnd(0) },
      {
        label: 'This year',
        from: new Date(today.getFullYear(), 0, 1),
        to: new Date(today.getFullYear(), 11, 31),
      },
    ]);
  if (quick.forward)
    columns.push([
      { label: 'Next 7 days', from: tomorrow, to: addDays(today, 7) },
      { label: 'Next 1 month', from: tomorrow, to: monthEnd(today, 1) },
      { label: 'Next 3 months', from: tomorrow, to: monthEnd(today, 3) },
      { label: 'Next quarter', from: quarterStart(1), to: quarterEnd(1) },
      { label: 'Rest of this year', from: tomorrow, to: new Date(today.getFullYear(), 11, 31) },
    ]);
  return columns
    .map((column) => column.filter((range) => range.from <= range.to))
    .filter((column) => column.length > 0);
}

export function DateRangePicker({ value, onChange, quick, today }: DateRangePickerProps) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(
    () => fromISO(value.from) ?? fromISO(today ?? null) ?? new Date(),
  );
  const [draft, setDraft] = useState<DateRange>(value);
  const [selectingEnd, setSelectingEnd] = useState(false);
  const [edit, setEdit] = useState<{
    from: ISODate | null;
    to: ISODate | null;
    text: string;
    invalid: boolean;
  } | null>(null);
  const currentEdit = edit?.from === value.from && edit.to === value.to ? edit : null;
  const formatted = [displayDate(value.from), displayDate(value.to)].join(' – ');
  const inputText = currentEdit?.text ?? (value.from || value.to ? formatted : '');
  const columns = getRanges(fromISO(today ?? null) ?? new Date(), quick);
  const invalid = Boolean(value.from && value.to && value.from > value.to);

  useLayoutEffect(() => {
    const popover = popoverRef.current;
    const control = controlRef.current;
    if (!open || !popover || !control) return;

    const hasPopover = typeof popover.showPopover === 'function';
    if (hasPopover) popover.showPopover();

    function positionPopover() {
      if (!popover || !control) return;
      const bounds = control.getBoundingClientRect();
      const inset = 8;
      const gap = 5;
      const below = Math.max(0, window.innerHeight - bounds.bottom - gap - inset);
      const above = Math.max(0, bounds.top - gap - inset);
      popover.style.maxHeight = `${window.innerHeight - inset * 2}px`;
      const height = popover.getBoundingClientRect().height;
      const width = popover.getBoundingClientRect().width;
      const fitsBesideControl = height <= Math.max(above, below);
      if (window.innerWidth <= 640 && !fitsBesideControl) {
        popover.style.top = `${Math.max(inset, Math.min(bounds.bottom + gap, window.innerHeight - height - inset))}px`;
        popover.style.left = `${Math.max(inset, Math.min(bounds.left, window.innerWidth - width - inset))}px`;
        return;
      }
      const placeAbove = below < height && above > below;
      const available = placeAbove ? above : below;
      popover.style.maxHeight = `${Math.max(available, 120)}px`;
      const top = placeAbove
        ? bounds.top - gap - Math.min(height, Math.max(available, 120))
        : bounds.bottom + gap;
      popover.style.top = `${Math.max(inset, top)}px`;
      popover.style.left = `${Math.max(inset, Math.min(bounds.left, window.innerWidth - width - inset))}px`;
    }

    positionPopover();
    const observer = new ResizeObserver(positionPopover);
    observer.observe(popover);
    observer.observe(control);
    window.addEventListener('resize', positionPopover);
    function handleScroll(event: Event) {
      if (event.target instanceof Node && popover?.contains(event.target)) return;
      positionPopover();
    }
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', positionPopover);
      window.removeEventListener('scroll', handleScroll, true);
      if (hasPopover && popover.isConnected) popover.hidePopover();
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  function openPicker() {
    if (open) return;
    setDraft(value);
    setSelectingEnd(false);
    setMonth(fromISO(value.from) ?? fromISO(today ?? null) ?? new Date());
    setOpen(true);
  }

  function applyRange(range: DateRange, returnFocus = true) {
    setEdit(null);
    onChange(range);
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }

  function commitText() {
    if (!currentEdit) return;
    const text = currentEdit.text.trim();
    if (!text) {
      applyRange({ from: null, to: null }, false);
      return;
    }
    const parts = text.split(/\s*[–—]\s*|\s+-\s+/);
    const from = parseDisplay(parts[0] ?? '');
    const to = parseDisplay(parts[1] ?? '');
    const valid = parts.length === 2 && from && to && from <= to;
    if (!valid) {
      setEdit({ ...currentEdit, invalid: true });
      return;
    }
    applyRange({ from, to }, false);
  }

  function chooseDate(date: ISODate) {
    setEdit(null);
    if (!selectingEnd || !draft.from) {
      setDraft({ from: date, to: null });
      setSelectingEnd(true);
      return;
    }
    setDraft(date < draft.from ? { from: date, to: draft.from } : { from: draft.from, to: date });
    setSelectingEnd(false);
  }

  function cancelPicker() {
    setOpen(false);
    setEdit(null);
    triggerRef.current?.focus();
  }

  return (
    <div
      className="q-range"
      ref={rootRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          commitText();
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          cancelPicker();
        }
      }}
    >
      <div className="q-control q-date-control" ref={controlRef}>
        <input
          id={id}
          aria-label="Date range"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-invalid={Boolean(currentEdit?.invalid || invalid)}
          aria-describedby={currentEdit?.invalid || invalid ? `${id}-error` : undefined}
          placeholder="DD/MM/YYYY – DD/MM/YYYY"
          value={inputText}
          onClick={openPicker}
          onChange={(event) =>
            setEdit({ from: value.from, to: value.to, text: event.target.value, invalid: false })
          }
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commitText();
            }
            if (event.key === 'ArrowDown' && !open) {
              event.preventDefault();
              openPicker();
            }
          }}
        />
        <button
          ref={triggerRef}
          type="button"
          className="q-calendar-trigger"
          aria-label="Open date range calendar"
          aria-expanded={open}
          aria-controls={open ? `${id}-popover` : undefined}
          onClick={() => (open ? cancelPicker() : openPicker())}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M7 3v4m10-4v4M3 10h18" />
          </svg>
        </button>
      </div>
      {(currentEdit?.invalid || invalid) && (
        <small className="q-error" id={`${id}-error`}>
          {invalid
            ? 'Start date must be on or before end date.'
            : 'Enter a valid range in DD/MM/YYYY format.'}
        </small>
      )}
      {open && (
        <div
          ref={popoverRef}
          id={`${id}-popover`}
          className="q-range-popover"
          popover="manual"
          role="dialog"
          aria-label="Choose date range"
        >
          <div className="q-range-months">
            <CalendarMonth
              month={month}
              from={draft.from}
              to={draft.to}
              onChoose={chooseDate}
              onPrevious={() => setMonth(monthStart(month, -1))}
              onNext={() => setMonth(monthStart(month, 1))}
              compactNext
            />
            <CalendarMonth
              month={monthStart(month, 1)}
              from={draft.from}
              to={draft.to}
              onChoose={chooseDate}
              onNext={() => setMonth(monthStart(month, 1))}
            />
          </div>
          <p className="q-range-hint">
            {selectingEnd ? 'Select an end date.' : 'Select a start date, then an end date.'}
          </p>
          {columns.length > 0 && (
            <div className="q-quick-ranges" aria-label="Quick date ranges">
              {columns.map((column) => (
                <div className="q-quick-column" key={column[0].label}>
                  {column.map((range) => {
                    const from = toISO(range.from);
                    const to = toISO(range.to);
                    return (
                      <button
                        type="button"
                        key={range.label}
                        aria-pressed={value.from === from && value.to === to}
                        onClick={() => applyRange({ from, to })}
                      >
                        {range.label}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
          <div className="q-range-actions">
            <button
              className="q-link-button"
              type="button"
              onClick={() => applyRange({ from: null, to: null })}
            >
              Clear range
            </button>
            <div>
              <button className="q-button" type="button" onClick={cancelPicker}>
                Cancel
              </button>
              <button
                className="q-button q-primary"
                type="button"
                disabled={!draft.from || !draft.to}
                onClick={() => applyRange(draft)}
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
