import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { daysBetween, DEMO_DATE, formatDate, type InsuranceRecord } from '../data/model';

export function DashboardPanelHeading({
  title,
  to,
  children,
}: {
  title: string;
  to?: string;
  children?: ReactNode;
}) {
  return (
    <div className="dashboard-panel-heading">
      <h2>
        {to ? (
          <Link className="dashboard-title-link" to={to}>
            {title}
          </Link>
        ) : (
          title
        )}
      </h2>
      {children}
    </div>
  );
}

export function DashboardWorkloadTable({
  title,
  rows,
  records,
  to,
  dateLabel,
  dateOf,
  showAge = false,
  children,
}: {
  title: string;
  rows: InsuranceRecord[];
  records: InsuranceRecord[];
  to: string;
  dateLabel: string;
  dateOf: (record: InsuranceRecord) => string | undefined;
  showAge?: boolean;
  children?: ReactNode;
}) {
  const sorted = [...rows].sort((a, b) => (dateOf(a) ?? '').localeCompare(dateOf(b) ?? ''));
  return (
    <section className="q-surface dashboard-panel">
      <DashboardPanelHeading title={title} to={to}>
        {children}
      </DashboardPanelHeading>
      <div className="dashboard-table-scroll">
        <table className="q-table">
          <thead>
            <tr>
              <th scope="col">Reference ID</th>
              <th scope="col">Customer name</th>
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
                <td colSpan={3}>No records match the selected filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
