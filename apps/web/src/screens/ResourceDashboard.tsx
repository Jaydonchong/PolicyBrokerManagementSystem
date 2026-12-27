import { DateRangePicker, KpiCard, type DateRange } from '@qbe/ui';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DEMO_DATE, type PrototypeData } from '../data/model';
import { currentMonthRange } from '../data/policyDashboard';
import { collectedPaymentTotals } from '../data/invoiceDashboard';
import {
  quoteWorkloadFilters,
  resourceDashboardMetrics,
  resourceDashboardRows,
  resourceDashboardUrl,
  unpaidInvoiceFilters,
  unpaidInvoiceTotals,
  type DashboardResource,
  type QuoteAge,
} from '../data/resourceDashboard';
import { DashboardWorkloadTable } from './DashboardWorkloadTable';
import { InvoiceDashboardCharts } from './InvoiceDashboardCharts';

function dashboardMoney(cents: number) {
  return `RM ${(cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function ResourceDashboard({
  kind,
  data,
}: {
  kind: DashboardResource;
  data: PrototypeData;
}) {
  const [range, setRange] = useState<DateRange>(currentMonthRange);
  const [period, setPeriod] = useState(30);
  const [quoteAge, setQuoteAge] = useState<QuoteAge>('recent');
  const month = currentMonthRange();
  const metrics = resourceDashboardMetrics(kind, range.from ?? month.from, range.to ?? month.to);
  const workload =
    kind === 'quotes' ? quoteWorkloadFilters(quoteAge) : unpaidInvoiceFilters(period);
  const rows = (filter: typeof workload) => resourceDashboardRows(data.records, kind, filter);
  const isQuote = kind === 'quotes';
  const unpaid = isQuote ? null : unpaidInvoiceTotals(data.records);
  const collected = isQuote ? null : collectedPaymentTotals(data.records);
  return (
    <section className="screen dashboard-screen">
      <div className="screen-heading">
        <h1>{isQuote ? 'Quotes' : 'Invoice'}</h1>
        <div className="dashboard-range" role="group" aria-label="Date range">
          <span className="filter-label">Date range</span>
          <DateRangePicker
            value={range}
            onChange={setRange}
            today={DEMO_DATE}
            quick={{ forward: true, backward: true, current: true }}
          />
        </div>
      </div>
      <div className="kpi-grid resource-kpi-grid">
        {metrics.map(({ label, filter }) => (
          <Link className="dashboard-metric" key={label} to={resourceDashboardUrl(kind, filter)}>
            <KpiCard label={label} value={rows(filter).length} />
          </Link>
        ))}
      </div>
      {unpaid && collected && (
        <div className="dashboard-money-row">
          <KpiCard
            label="Unpaid invoices"
            value={dashboardMoney(unpaid.balanceCents)}
            detail={`${unpaid.count} invoice outstanding`}
          />
          <KpiCard
            label="Payments made"
            value={dashboardMoney(collected.amountCents)}
            detail={`${collected.count} ${collected.count === 1 ? 'payment' : 'payments'} made`}
          />
        </div>
      )}
      <DashboardWorkloadTable
        title={isQuote ? 'Unsecured Quote' : 'Unpaid invoices'}
        rows={rows(workload)}
        records={data.records}
        to={resourceDashboardUrl(kind, workload)}
        dateLabel={isQuote ? 'Created date' : 'Issued date'}
        dateOf={(record) => (isQuote ? record.createdDate : record.issuingDate)}
        showAge={!isQuote}
      >
        {isQuote ? (
          <label className="dashboard-period">
            Created
            <select
              value={quoteAge}
              onChange={(event) => setQuoteAge(event.target.value as QuoteAge)}
            >
              <option value="recent">Within the last 30 days</option>
              <option value="middle">30 -60 days ago</option>
              <option value="older">More than 60 days</option>
            </select>
          </label>
        ) : (
          <label className="dashboard-period">
            Period
            <select value={period} onChange={(event) => setPeriod(Number(event.target.value))}>
              {[30, 60, 90].map((days) => (
                <option key={days} value={days}>
                  More than {days} days
                </option>
              ))}
            </select>
          </label>
        )}
      </DashboardWorkloadTable>
      {!isQuote && <InvoiceDashboardCharts records={data.records} />}
    </section>
  );
}
