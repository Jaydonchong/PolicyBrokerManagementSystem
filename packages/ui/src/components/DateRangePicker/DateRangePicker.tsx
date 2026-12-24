import { DatePicker, type ISODate } from '../DatePicker/DatePicker';
import { addDays, monthStart, monthEnd, toISO, fromISO } from '../../date-utils';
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
