import { DEMO_DATE, type InsuranceRecord } from './model';
import { matchesRecordFilters, type RecordFilterState } from './recordFilters';
import { recordFiltersToParams } from './recordFilterParams';

export function offsetDate(date: string, days: number): string {
  const value = new Date(date + 'T00:00:00Z');
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function currentMonthRange() {
  const start = DEMO_DATE.slice(0, 7) + '-01';
  const next = new Date(start + 'T00:00:00Z');
  next.setUTCMonth(next.getUTCMonth() + 1);
  return { from: start, to: offsetDate(next.toISOString().slice(0, 10), -1) };
}

function policyFilters(): RecordFilterState {
  return { selections: {}, ranges: {} };
}

export function policyCreationLookback() {
  return { from: offsetDate(DEMO_DATE, -365), to: DEMO_DATE };
}

export function dashboardPolicyFilters(
  from: string,
  to: string,
  days: number,
  renewable: string[],
  paidDays = 15,
) {
  const issued = policyFilters();
  issued.ranges.issuingDate = { from, to };
  issued.selections.status = ['Issued', 'Expired'];
  const effective = policyFilters();
  effective.selections.status = ['Issued'];
  effective.ranges.effectiveDate = { from: null, to: DEMO_DATE };
  const expiry = (period: number): RecordFilterState => ({
    selections: {
      status: ['Issued'],
      renewable: renewable.length ? renewable : ['__none__'],
    },
    ranges: { expiryDate: { from: DEMO_DATE, to: offsetDate(DEMO_DATE, period) } },
    excludeRenewed: true,
  });
  const expired: RecordFilterState = {
    selections: { status: ['Expired'] },
    ranges: { expiryDate: { from: offsetDate(DEMO_DATE, -30), to: offsetDate(DEMO_DATE, -1) } },
  };
  const pending: RecordFilterState = {
    selections: { status: ['Created'] },
    ranges: {
      createdDate: { ...policyCreationLookback(), to: offsetDate(DEMO_DATE, -15) },
    },
    issued: false,
  };
  const paidPending: RecordFilterState = {
    selections: { status: ['Created'] },
    ranges: { paidDate: { from: null, to: offsetDate(DEMO_DATE, -paidDays) } },
  };
  return {
    issued,
    effective,
    expiring: expiry(30),
    expired,
    workload: expiry(days),
    pending,
    paidPending,
  };
}

export function policyDashboardRows(records: InsuranceRecord[], filters: RecordFilterState) {
  return records.filter(
    (record) => record.kind === 'policies' && matchesRecordFilters(record, records, filters),
  );
}

export function policyDashboardUrl(filters: RecordFilterState): string {
  const query = recordFiltersToParams(filters, new URLSearchParams()).toString();
  return '/policies' + (query ? '?' + query : '');
}

export function dailyPolicyIssues(records: InsuranceRecord[], from: string, to: string) {
  const counts = new Map<string, number>();
  records.forEach((record) => {
    if (record.issuingDate)
      counts.set(record.issuingDate, (counts.get(record.issuingDate) ?? 0) + 1);
  });
  const points: { label: string; value: number }[] = [];
  for (let date = from; date <= to; date = offsetDate(date, 1)) {
    points.push({ label: date.slice(5), value: counts.get(date) ?? 0 });
  }
  return points;
}
