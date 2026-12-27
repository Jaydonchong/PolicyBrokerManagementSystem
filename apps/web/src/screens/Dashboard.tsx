import { AnalyticsChart, DateRangePicker, KpiCard, type DateRange } from '@qbe/ui';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DEMO_DATE, type PrototypeData } from '../data/model';
import { DashboardWorkloadTable } from './DashboardWorkloadTable';
import { ResourceDashboard } from './ResourceDashboard';
import {
  currentMonthRange,
  dailyPolicyIssues,
  dashboardPolicyFilters,
  policyDashboardRows,
  policyDashboardUrl,
} from '../data/policyDashboard';
import type { RecordFilterState } from '../data/recordFilters';
import './Dashboard.css';

const renewalTypes = ['Renewable', 'Non-renewable'];

function PolicyDashboard({ data }: { data: PrototypeData }) {
  const [range, setRange] = useState<DateRange>(currentMonthRange);
  const [period, setPeriod] = useState(30);
  const [renewable, setRenewable] = useState(renewalTypes);
  const month = currentMonthRange();
  const from = range.from ?? month.from;
  const to = range.to ?? month.to;
  const filters = dashboardPolicyFilters(from, to, period, renewable);
  const rows = (filter: RecordFilterState) => policyDashboardRows(data.records, filter);
  const metrics = [
    { label: 'Issued', filter: filters.issued },
    { label: 'Expiring in 30 days', filter: filters.expiring },
    { label: 'Effective policy', filter: filters.effective },
    { label: 'Expired in 30 days', filter: filters.expired },
  ];
  return (
    <section className="screen dashboard-screen">
      <div className="screen-heading">
        <h1>Policy</h1>
        <div className="dashboard-range" role="group" aria-label="Policy date range">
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
          <Link className="dashboard-metric" key={label} to={policyDashboardUrl(filter)}>
            <KpiCard label={label} value={rows(filter).length} />
          </Link>
        ))}
      </div>
      <DashboardWorkloadTable
        title="Expiry workload"
        rows={rows(filters.workload)}
        records={data.records}
        to={policyDashboardUrl(filters.workload)}
        dateLabel="Expiry date"
        dateOf={(record) => record.expiryDate}
      >
        <label className="dashboard-period">
          Period
          <select value={period} onChange={(event) => setPeriod(Number(event.target.value))}>
            <option value={7}>Next 7 days</option>
            <option value={30}>Next 30 days</option>
            <option value={60}>Next 60 days</option>
          </select>
        </label>
        <fieldset className="dashboard-renewal">
          <legend className="q-sr-only">Renewability</legend>
          {renewalTypes.map((type) => (
            <label key={type}>
              <input
                type="checkbox"
                checked={renewable.includes(type)}
                onChange={(event) =>
                  setRenewable((previous) =>
                    event.target.checked
                      ? [...previous, type]
                      : previous.filter((item) => item !== type),
                  )
                }
              />
              {type}
            </label>
          ))}
        </fieldset>
      </DashboardWorkloadTable>
      <DashboardWorkloadTable
        title="Not issued 15 days after creation"
        rows={rows(filters.pending)}
        records={data.records}
        to={policyDashboardUrl(filters.pending)}
        dateLabel="Date since created"
        dateOf={(record) => record.createdDate}
        showAge
      />
      <AnalyticsChart
        title="Policies issued by day"
        titleContent={
          <Link className="dashboard-title-link" to={policyDashboardUrl(filters.issued)}>
            Policies issued by day
          </Link>
        }
        kind="line"
        points={dailyPolicyIssues(rows(filters.issued), from, to)}
      />
    </section>
  );
}

export function Dashboard({ data }: { data: PrototypeData }) {
  const [params] = useSearchParams();
  const section = params.get('section');
  const active = section === 'quotes' || section === 'invoices' ? section : 'policies';
  const [navOpen, setNavOpen] = useState(true);
  return (
    <div className={`settings-layout dashboard-layout${navOpen ? '' : ' dashboard-nav-collapsed'}`}>
      <nav className="settings-nav" aria-label="Dashboard sections">
        <button
          type="button"
          className="q-button dashboard-nav-toggle"
          aria-label="Toggle dashboard navigation"
          aria-expanded={navOpen}
          aria-controls="dashboard-nav-links"
          title={navOpen ? 'Collapse navigation' : 'Expand navigation'}
          onClick={() => setNavOpen((open) => !open)}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d={navOpen ? 'M12 5 7 10 12 15' : 'M8 5 13 10 8 15'} />
          </svg>
          {navOpen && <span>Collapse</span>}
        </button>
        <div id="dashboard-nav-links" className="dashboard-nav-links" hidden={!navOpen}>
          {(
            [
              ['policies', 'Policy'],
              ['quotes', 'Quotes'],
              ['invoices', 'Invoice'],
            ] as const
          ).map(([key, label]) => (
            <Link
              key={key}
              to={key === 'policies' ? '/dashboard' : '/dashboard?section=' + key}
              aria-current={active === key ? 'page' : undefined}
            >
              {label}
            </Link>
          ))}
        </div>
      </nav>
      {active === 'policies' ? (
        <PolicyDashboard data={data} />
      ) : (
        <ResourceDashboard kind={active} data={data} />
      )}
    </div>
  );
}
