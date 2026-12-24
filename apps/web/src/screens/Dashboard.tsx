import { AnalyticsChart, Banner, KpiCard } from '@qbe/ui';
import { daysBetween, DEMO_DATE, recordStatus, type PrototypeData } from '../data/model';

export function Dashboard({ data, onPolicies }: { data: PrototypeData; onPolicies: () => void }) {
  const policies = data.records.filter(
    (record) => record.kind === 'policies' && recordStatus(record) !== 'Cancelled',
  );
  const issued = policies.filter(
    (record) =>
      record.issuingDate &&
      daysBetween(record.issuingDate, DEMO_DATE) >= 0 &&
      daysBetween(record.issuingDate, DEMO_DATE) < 7,
  );
  const expiring = policies.filter(
    (record) =>
      record.issuingDate && record.expiryDate && daysBetween(DEMO_DATE, record.expiryDate) >= 0,
  );
  const within = (days: number) =>
    expiring.filter((record) => daysBetween(DEMO_DATE, record.expiryDate!) <= days).length;
  const pending = policies.filter(
    (record) =>
      recordStatus(record) === 'Awaiting issue' &&
      record.createdDate &&
      daysBetween(record.createdDate, DEMO_DATE) > 15,
  );
  const bands = [
    { label: '0–7 days', value: within(7) },
    { label: '8–30 days', value: within(30) - within(7) },
    { label: '31–60 days', value: within(60) - within(30) },
  ];
  return (
    <section className="screen">
      <div className="screen-heading">
        <div>
          <span className="eyebrow">Dashboard · 17 Dec 2026</span>
          <h1>Policy attention</h1>
          <p>Track policy expiry and issuance.</p>
        </div>
        <button className="q-button q-primary" type="button" onClick={onPolicies}>
          View policies
        </button>
      </div>
      {within(7) > 0 && (
        <Banner
          variant="warning"
          title="Policies expiring soon"
          subtext={
            <>
              <strong>{within(7)}</strong> {within(7) === 1 ? 'policy expires' : 'policies expire'}{' '}
              in the next <em>7 days</em>.
            </>
          }
          action={
            <button className="q-link-button" type="button" onClick={onPolicies}>
              Review policies
            </button>
          }
        />
      )}
      <div className="kpi-grid">
        <KpiCard
          label="Issued in the last 7 days"
          value={issued.length}
          detail="Policy documents received"
        />
        <KpiCard label="Expiring in 7 days" value={within(7)} detail="Includes today" />
        <KpiCard
          label="Expiring in 30 / 60 days"
          value={within(30) + ' / ' + within(60)}
          detail="Cumulative counts"
        />
        <KpiCard
          label="Awaiting issue over 15 days"
          value={pending.length}
          detail="Since creation"
        />
      </div>
      <div className="section-heading">
        <span className="eyebrow">Analytics · sample data</span>
        <h2>Patterns behind the counts</h2>
        <p>Weekly issue history and non-overlapping expiry bands.</p>
      </div>
      <div className="chart-grid">
        <AnalyticsChart title="Policies issued by week" kind="line" points={data.weeklyIssues} />
        <AnalyticsChart title="Expiry workload" kind="bar" points={bands} />
      </div>
    </section>
  );
}
