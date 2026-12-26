import { DEMO_DATE, type InsuranceRecord } from './model';
import { offsetDate } from './policyDashboard';
import { recordFiltersToParams } from './recordFilterParams';
import { matchesRecordFilters, type DateFilterKey, type RecordFilterState } from './recordFilters';

export type DashboardResource = 'quotes' | 'invoices';

function dateFilter(key: DateFilterKey, from: string, to: string): RecordFilterState {
  return { selections: {}, ranges: { [key]: { from, to } } };
}

export function resourceDashboardMetrics(kind: DashboardResource, from: string, to: string) {
  const created = { label: 'Created', filter: dateFilter('createdDate', from, to) };
  return kind === 'quotes'
    ? [
        created,
        { label: 'Cancelled', filter: dateFilter('cancellationDate', from, to) },
        { label: 'Secured', filter: dateFilter('securedDate', from, to) },
      ]
    : [created, { label: 'Paid', filter: dateFilter('paidDate', from, to) }];
}

export function quoteWorkloadFilters(days: number, statuses: string[]): RecordFilterState {
  return {
    selections: { status: statuses.length ? statuses : ['__none__'] },
    ranges: { activityDate: { from: offsetDate(DEMO_DATE, 1 - days), to: DEMO_DATE } },
  };
}

export function unpaidInvoiceFilters(days: number): RecordFilterState {
  return {
    selections: { status: ['Issued', 'Expired'] },
    ranges: { issuingDate: { from: null, to: offsetDate(DEMO_DATE, -days - 1) } },
  };
}

export function resourceDashboardRows(
  records: InsuranceRecord[],
  kind: DashboardResource,
  filters: RecordFilterState,
) {
  return records.filter(
    (record) => record.kind === kind && matchesRecordFilters(record, records, filters),
  );
}

export function resourceDashboardUrl(kind: DashboardResource, filters: RecordFilterState) {
  const query = recordFiltersToParams(filters, new URLSearchParams()).toString();
  return '/' + kind + (query ? '?' + query : '');
}
