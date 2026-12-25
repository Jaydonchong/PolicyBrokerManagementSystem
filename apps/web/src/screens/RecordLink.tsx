import type { MouseEvent, ReactNode } from 'react';
import type { InsuranceRecord } from '../data/model';
import { pathForRecord } from '../navigation';

export function RecordLink({
  record,
  onView,
  children,
}: {
  record: InsuranceRecord;
  onView: (record: InsuranceRecord) => void;
  children: ReactNode;
}) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    const isModified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (event.button !== 0 || isModified) return;
    event.preventDefault();
    onView(record);
  }
  return (
    <a className="record-link" href={pathForRecord(record)} onClick={handleClick}>
      {children}
    </a>
  );
}
