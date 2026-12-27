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
  it('groups only unsecured, unexpired quotes by creation age', () => {
    const quotes: InsuranceRecord[] = [
      { id: 'recent', kind: 'quotes', name: 'Recent', reference: 'Q1', createdDate: '2026-11-18' },
      { id: 'middle', kind: 'quotes', name: 'Middle', reference: 'Q2', createdDate: '2026-11-17' },
      {
        id: 'boundary',
        kind: 'quotes',
        name: 'Boundary',
        reference: 'Q3',
        createdDate: '2026-10-18',
      },
      { id: 'older', kind: 'quotes', name: 'Older', reference: 'Q4', createdDate: '2026-10-17' },
      {
        id: 'secured',
        kind: 'quotes',
        name: 'Secured',
        reference: 'Q5',
        createdDate: '2026-12-01',
        securedDate: '2026-12-02',
      },
      {
        id: 'cancelled',
        kind: 'quotes',
        name: 'Cancelled',
        reference: 'Q6',
        createdDate: '2026-12-01',
        cancellationDate: '2026-12-03',
      },
      {
        id: 'expired',
        kind: 'quotes',
        name: 'Expired',
        reference: 'Q7',
        createdDate: '2026-12-01',
        expiryDate: '2026-12-10',
      },
    ];
    for (const [age, expected] of [
      ['recent', ['recent']],
      ['middle', ['middle', 'boundary']],
      ['older', ['older']],
    ] as const) {
      const filters = quoteWorkloadFilters(age);
      expect(resourceDashboardRows(quotes, 'quotes', filters).map((q) => q.id)).toEqual(expected);
      const query = new URL(resourceDashboardUrl('quotes', filters), 'https://example.test')
        .searchParams;
      expect(
        resourceDashboardRows(quotes, 'quotes', recordFiltersFromParams(query)).map((q) => q.id),
      ).toEqual(expected);
    }
  });

  it('counts expiry dates in the selected range and excludes paid invoices', () => {
    const records: InsuranceRecord[] = [
      { id: 'q1', kind: 'quotes', name: 'Quote', reference: 'Q1', expiryDate: '2026-12-01' },
      { id: 'q2', kind: 'quotes', name: 'Other', reference: 'Q2', expiryDate: '2027-01-01' },
      { id: 'i1', kind: 'invoices', name: 'Unpaid', reference: 'I1', expiryDate: '2026-12-31' },
      {
        id: 'i2',
        kind: 'invoices',
        name: 'Paid',
        reference: 'I2',
        expiryDate: '2026-12-31',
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
    const quote = resourceDashboardMetrics('quotes', '2026-12-01', '2026-12-31').find(
      (m) => m.label === 'Expiring',
    )!;
    const invoice = resourceDashboardMetrics('invoices', '2026-12-01', '2026-12-31').find(
      (m) => m.label === 'Expiring',
    )!;
    expect(resourceDashboardRows(records, 'quotes', quote.filter).map((r) => r.id)).toEqual(['q1']);
    expect(resourceDashboardRows(records, 'invoices', invoice.filter).map((r) => r.id)).toEqual([
      'i1',
    ]);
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
