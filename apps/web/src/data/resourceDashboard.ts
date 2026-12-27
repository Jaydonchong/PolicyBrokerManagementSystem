import { DEMO_DATE, recordStatus, type InsuranceRecord } from './model';
import { offsetDate } from './policyDashboard';
import { recordFiltersToParams } from './recordFilterParams';
import { matchesRecordFilters, type DateFilterKey, type RecordFilterState } from './recordFilters';

export type DashboardResource = 'quotes' | 'invoices';
export type QuoteAge = 'recent' | 'middle' | 'older';

export function unpaidInvoiceTotals(records: InsuranceRecord[]) {
  return records.reduce(
    (totals, record) => {
      if (record.kind !== 'invoices' || recordStatus(record, records) !== 'Issued') return totals;
      const paidCents = (record.payments ?? []).reduce(
        (sum, payment) => sum + Math.round(payment.amount * 100),
        0,
      );
      const balanceCents = Math.round((record.amount ?? 0) * 100) - paidCents;
      if (balanceCents <= 0) return totals;
      return { count: totals.count + 1, balanceCents: totals.balanceCents + balanceCents };
    },
    { count: 0, balanceCents: 0 },
  );
}

function dateFilter(key: DateFilterKey, from: string, to: string): RecordFilterState {
  return { selections: {}, ranges: { [key]: { from, to } } };
}

export function resourceDashboardMetrics(kind: DashboardResource, from: string, to: string) {
  const created = { label: 'Created', filter: dateFilter('createdDate', from, to) };
  const expiring = { label: 'Expiring', filter: dateFilter('expiryDate', from, to) };
  const invoiceExpiring = {
    ...expiring,
    filter: { ...expiring.filter, selections: { status: ['Issued'] } },
  };
  return kind === 'quotes'
    ? [
        created,
        { label: 'Cancelled', filter: dateFilter('cancellationDate', from, to) },
        { label: 'Secured', filter: dateFilter('securedDate', from, to) },
        expiring,
      ]
    : [created, { label: 'Paid', filter: dateFilter('paidDate', from, to) }, invoiceExpiring];
}

export function quoteWorkloadFilters(age: QuoteAge): RecordFilterState {
  const range =
    age === 'recent'
      ? { from: offsetDate(DEMO_DATE, -29), to: DEMO_DATE }
      : age === 'middle'
        ? { from: offsetDate(DEMO_DATE, -60), to: offsetDate(DEMO_DATE, -30) }
        : { from: null, to: offsetDate(DEMO_DATE, -61) };
  return {
    selections: { status: ['Created'] },
    ranges: { createdDate: range },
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
