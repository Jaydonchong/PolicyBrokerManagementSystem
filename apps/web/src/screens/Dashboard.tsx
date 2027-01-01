import { AnalyticsChart, DateRangePicker, KpiCard, type DateRange } from '@qbe/ui';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { daysBetween, DEMO_DATE, type PrototypeData } from '../data/model';
import { recordFilterDate } from '../data/recordFilters';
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
import {
  dashboardSectionFromParams,
  dashboardSections,
  pathForDashboardSection,
} from '../navigation';
import './Dashboard.css';

const renewalTypes = ['Renewable', 'Non-renewable'];
const maxPaidDays = daysBetween('0001-01-01', DEMO_DATE);

function PolicyDashboard({ data }: { data: PrototypeData }) {
  const [range, setRange] = useState<DateRange>(currentMonthRange);
  const [period, setPeriod] = useState(30);
  const [paidDaysInput, setPaidDaysInput] = useState('15');
  const [renewable, setRenewable] = useState(renewalTypes);
  const enteredDays = Number(paidDaysInput);
  const validPaidDays =
    Number.isInteger(enteredDays) && enteredDays >= 1 && enteredDays <= maxPaidDays;
  const paidDays = validPaidDays ? enteredDays : 15;
  const month = currentMonthRange();
  const from = range.from ?? month.from;
  const to = range.to ?? month.to;
  const filters = dashboardPolicyFilters(from, to, period, renewable, paidDays);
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
      <DashboardWorkloadTable
        title={`Not issued ${paidDays} ${paidDays === 1 ? 'day' : 'days'} after paid`}
        rows={rows(filters.paidPending)}
        records={data.records}
        to={policyDashboardUrl(filters.paidPending)}
        dateLabel="Paid date"
        dateOf={(record) => recordFilterDate(record, 'paidDate', data.records)}
        showAge
      >
        <label className="dashboard-period">
          Days after paid
          <input
            type="number"
            min={1}
            max={maxPaidDays}
            step={1}
            value={paidDaysInput}
            onChange={(event) => setPaidDaysInput(event.target.value)}
            onBlur={() => {
              if (!validPaidDays) setPaidDaysInput('15');
            }}
          />
        </label>
      </DashboardWorkloadTable>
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
  const active = dashboardSectionFromParams(params);
  return (
    <div className="dashboard-layout">
      <nav className="settings-nav dashboard-section-nav" aria-label="Dashboard sections">
        {dashboardSections.map(([key, label]) => (
          <Link
            key={key}
            to={pathForDashboardSection(key)}
            aria-current={active === key ? 'page' : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      {active === 'policies' ? (
        <PolicyDashboard data={data} />
      ) : (
        <ResourceDashboard kind={active} data={data} />
      )}
    </div>
  );
}
