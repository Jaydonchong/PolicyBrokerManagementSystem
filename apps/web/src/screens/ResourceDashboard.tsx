import { DateRangePicker, KpiCard, type DateRange } from '@qbe/ui';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DEMO_DATE, type PrototypeData } from '../data/model';
import { currentMonthRange } from '../data/policyDashboard';
import { recordFilterDate } from '../data/recordFilters';
import {
  quoteWorkloadFilters,
  resourceDashboardMetrics,
  resourceDashboardRows,
  resourceDashboardUrl,
  unpaidInvoiceFilters,
  type DashboardResource,
} from '../data/resourceDashboard';
import { DashboardWorkloadTable } from './DashboardWorkloadTable';

export function ResourceDashboard({
  kind,
  data,
}: {
  kind: DashboardResource;
  data: PrototypeData;
}) {
  const [range, setRange] = useState<DateRange>(currentMonthRange);
  const [period, setPeriod] = useState(30);
  const [statuses, setStatuses] = useState(['Secured', 'Created']);
  const month = currentMonthRange();
  const metrics = resourceDashboardMetrics(kind, range.from ?? month.from, range.to ?? month.to);
  const workload =
    kind === 'quotes' ? quoteWorkloadFilters(period, statuses) : unpaidInvoiceFilters(period);
  const rows = (filter: typeof workload) => resourceDashboardRows(data.records, kind, filter);
  const isQuote = kind === 'quotes';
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
      <div className="kpi-grid">
        {metrics.map(({ label, filter }) => (
          <Link className="dashboard-metric" key={label} to={resourceDashboardUrl(kind, filter)}>
            <KpiCard label={label} value={rows(filter).length} />
          </Link>
        ))}
      </div>
      <DashboardWorkloadTable
        title={isQuote ? 'Quote workload' : 'Unpaid invoices'}
        rows={rows(workload)}
        records={data.records}
        to={resourceDashboardUrl(kind, workload)}
        dateLabel={isQuote ? 'Activity date' : 'Issued date'}
        dateOf={(record) =>
          isQuote ? recordFilterDate(record, 'activityDate', data.records) : record.issuingDate
        }
        showStatus={isQuote}
        showAge={!isQuote}
      >
        <label className="dashboard-period">
          Period
          <select value={period} onChange={(event) => setPeriod(Number(event.target.value))}>
            {(isQuote ? [7, 30, 60] : [30, 60, 90]).map((days) => (
              <option key={days} value={days}>
                {isQuote ? 'Last ' + days + ' days' : 'More than ' + days + ' days'}
              </option>
            ))}
          </select>
        </label>
        {isQuote && (
          <fieldset className="dashboard-renewal">
            <legend className="q-sr-only">Quote status</legend>
            {['Secured', 'Created'].map((status) => (
              <label key={status}>
                <input
                  type="checkbox"
                  checked={statuses.includes(status)}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setStatuses((previous) =>
                      checked
                        ? [...previous, status]
                        : previous.filter((value) => value !== status),
                    );
                  }}
                />
                {status}
              </label>
            ))}
          </fieldset>
        )}
      </DashboardWorkloadTable>
    </section>
  );
}
