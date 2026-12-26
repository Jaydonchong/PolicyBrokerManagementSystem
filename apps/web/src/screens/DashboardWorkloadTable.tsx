import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  daysBetween,
  DEMO_DATE,
  formatDate,
  recordStatus,
  type InsuranceRecord,
} from '../data/model';

export function DashboardWorkloadTable({
  title,
  rows,
  records,
  to,
  dateLabel,
  dateOf,
  showAge = false,
  showStatus = false,
  children,
}: {
  title: string;
  rows: InsuranceRecord[];
  records: InsuranceRecord[];
  to: string;
  dateLabel: string;
  dateOf: (record: InsuranceRecord) => string | undefined;
  showAge?: boolean;
  showStatus?: boolean;
  children?: ReactNode;
}) {
  const sorted = [...rows].sort((a, b) => (dateOf(a) ?? '').localeCompare(dateOf(b) ?? ''));
  return (
    <section className="q-surface dashboard-panel">
      <div className="dashboard-panel-heading">
        <h2>
          <Link className="dashboard-title-link" to={to}>
            {title}
          </Link>
        </h2>
        {children}
      </div>
      <div className="dashboard-table-scroll">
        <table className="q-table">
          <thead>
            <tr>
              <th scope="col">Reference ID</th>
              <th scope="col">Customer name</th>
              {showStatus && <th scope="col">Status</th>}
              <th scope="col">{dateLabel}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((record) => {
              const date = dateOf(record);
              return (
                <tr key={record.id}>
                  <td>{record.reference || '—'}</td>
                  <td>
                    {records.find(
                      (item) => item.kind === 'customers' && item.id === record.customerId,
                    )?.name ?? '—'}
                  </td>
                  {showStatus && <td>{recordStatus(record, records)}</td>}
                  <td>
                    {date
                      ? formatDate(date) +
                        (showAge ? ` (${daysBetween(date, DEMO_DATE)} days)` : '')
                      : '—'}
                  </td>
                </tr>
              );
            })}
            {!sorted.length && (
              <tr>
                <td colSpan={showStatus ? 4 : 3}>No records match the selected filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
