import { displayDate, toISO } from '../../date-utils';
import type { ISODate } from './DatePicker';
import './styles.scss';

interface CalendarMonthProps {
  month: Date;
  from: ISODate | null;
  to: ISODate | null;
  onChoose: (date: ISODate) => void;
  onPrevious?: () => void;
  onNext?: () => void;
  compactNext?: boolean;
}

export function CalendarMonth({
  month,
  from,
  to,
  onChoose,
  onPrevious,
  onNext,
  compactNext = false,
}: CalendarMonthProps) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const offset = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const days = new Date(year, monthIndex + 1, 0).getDate();
  return (
    <div className="q-calendar-month">
      <div className="q-calendar-header">
        <strong>{month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</strong>
        <div>
          {onPrevious && (
            <button type="button" aria-label="Previous month" onClick={onPrevious}>
              ‹
            </button>
          )}
          {onNext && (
            <button
              type="button"
              className={compactNext ? 'q-calendar-compact-next' : undefined}
              aria-label="Next month"
              onClick={onNext}
            >
              ›
            </button>
          )}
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
          const date = toISO(new Date(year, monthIndex, index + 1));
          const endpoint = date === from || date === to;
          const inRange = Boolean(from && to && date > from && date < to);
          return (
            <button
              type="button"
              key={date}
              className={inRange ? 'q-day q-day-in-range' : 'q-day'}
              aria-label={displayDate(date)}
              aria-pressed={endpoint}
              onClick={() => onChoose(date)}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
