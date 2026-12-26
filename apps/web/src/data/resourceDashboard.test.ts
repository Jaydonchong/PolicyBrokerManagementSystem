import { describe, expect, it } from 'vitest';
import type { InsuranceRecord } from './model';
import { recordFiltersFromParams } from './recordFilterParams';
import {
  quoteWorkloadFilters,
  resourceDashboardMetrics,
  resourceDashboardRows,
  resourceDashboardUrl,
  unpaidInvoiceFilters,
} from './resourceDashboard';

describe('resource dashboard filters', () => {
  it('uses the status activity date for quote workloads', () => {
    const quotes: InsuranceRecord[] = [
      { id: 'q1', kind: 'quotes', name: 'New', reference: 'Q1', createdDate: '2026-12-16' },
      {
        id: 'q2',
        kind: 'quotes',
        name: 'Secured',
        reference: 'Q2',
        createdDate: '2026-10-01',
        securedDate: '2026-12-15',
      },
      { id: 'q3', kind: 'quotes', name: 'Older', reference: 'Q3', createdDate: '2026-11-01' },
    ];
    const filters = quoteWorkloadFilters(7, ['Created', 'Secured']);
    expect(resourceDashboardRows(quotes, 'quotes', filters).map((q) => q.id)).toEqual(['q1', 'q2']);
    const query = new URL(resourceDashboardUrl('quotes', filters), 'https://example.test')
      .searchParams;
    expect(
      resourceDashboardRows(quotes, 'quotes', recordFiltersFromParams(query)).map((q) => q.id),
    ).toEqual(['q1', 'q2']);
  });

  it('includes unpaid invoices older than the selected period and excludes paid invoices', () => {
    const invoices: InsuranceRecord[] = [
      {
        id: 'i1',
        kind: 'invoices',
        name: 'Old',
        reference: 'I1',
        issuingDate: '2026-11-16',
        amount: 100,
      },
      {
        id: 'i2',
        kind: 'invoices',
        name: 'Boundary',
        reference: 'I2',
        issuingDate: '2026-11-17',
        amount: 100,
      },
      {
        id: 'i3',
        kind: 'invoices',
        name: 'Paid',
        reference: 'I3',
        issuingDate: '2026-11-01',
        amount: 100,
        payments: [
          {
            id: 'pay',
            reference: 'PAY',
            remarks: '',
            amount: 100,
            paidBy: 'Customer',
            createdDate: '2026-12-02',
            createdBy: 'u1',
          },
        ],
      },
    ];
    expect(
      resourceDashboardRows(invoices, 'invoices', unpaidInvoiceFilters(30)).map((i) => i.id),
    ).toEqual(['i1']);
    const paid = resourceDashboardMetrics('invoices', '2026-12-01', '2026-12-31')[1];
    expect(resourceDashboardRows(invoices, 'invoices', paid.filter).map((i) => i.id)).toEqual([
      'i3',
    ]);
  });
});
