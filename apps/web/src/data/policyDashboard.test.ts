import { describe, expect, it } from 'vitest';
import type { InsuranceRecord } from './model';
import {
  currentMonthRange,
  dailyPolicyIssues,
  dashboardPolicyFilters,
  policyDashboardRows,
  policyDashboardUrl,
} from './policyDashboard';
import { recordFiltersFromParams } from './recordFilterParams';

describe('Policy dashboard workloads', () => {
  const policies: InsuranceRecord[] = [
    {
      id: 'p1',
      kind: 'policies',
      name: 'Cargo',
      reference: 'P1',
      renewable: 'Renewable',
      issuingDate: '2026-12-01',
      effectiveDate: '2026-12-02',
      expiryDate: '2026-12-24',
    },
    {
      id: 'p2',
      kind: 'policies',
      name: 'Renewal',
      reference: 'P2',
      rootPolicyId: 'p1',
      renewable: 'Renewable',
      issuingDate: '2026-12-10',
      effectiveDate: '2026-12-25',
      expiryDate: '2027-12-24',
    },
    { id: 'p3', kind: 'policies', name: 'Pending', reference: 'P3', createdDate: '2026-12-02' },
    { id: 'p4', kind: 'policies', name: 'Recent', reference: 'P4', createdDate: '2026-12-03' },
    {
      id: 'p5',
      kind: 'policies',
      name: 'Motor',
      reference: 'P5',
      renewable: 'Non-renewable',
      issuingDate: '2026-12-03',
      effectiveDate: '2026-12-04',
      expiryDate: '2027-01-10',
    },
  ];

  it('counts issued policies as effective only after their effective date', () => {
    const filters = dashboardPolicyFilters('2026-12-01', '2026-12-31', 30, ['Renewable']);
    expect(policyDashboardRows(policies, filters.effective).map((policy) => policy.id)).toEqual([
      'p1',
      'p5',
    ]);
    expect(policyDashboardRows(policies, filters.issued).map((policy) => policy.id)).toEqual([
      'p1',
      'p2',
      'p5',
    ]);
  });

  it('excludes renewed policies and includes the 15-day creation boundary', () => {
    const filters = dashboardPolicyFilters('2026-12-01', '2026-12-31', 60, [
      'Renewable',
      'Non-renewable',
    ]);
    expect(policyDashboardRows(policies, filters.workload).map((p) => p.id)).toEqual(['p5']);
    expect(policyDashboardRows(policies, filters.pending).map((p) => p.id)).toEqual(['p3']);
    const query = new URL(policyDashboardUrl(filters.pending), 'https://example.test').searchParams;
    expect(query.get('issued')).toBe('false');
    expect(query.get('createdDateFrom')).toBe('2025-12-17');
    expect(query.get('createdDateTo')).toBe('2026-12-02');
    expect(policyDashboardRows(policies, recordFiltersFromParams(query)).map((p) => p.id)).toEqual([
      'p3',
    ]);
    const older = { ...policies[2], id: 'older', createdDate: '2025-12-16' };
    const boundary = { ...policies[2], id: 'boundary', createdDate: '2025-12-17' };
    const scheduled = { ...policies[2], id: 'scheduled', issuingDate: '2027-01-01' };
    expect(
      policyDashboardRows([older, boundary, scheduled], filters.pending).map((p) => p.id),
    ).toEqual(['boundary']);
  });

  it('finds unissued policies fully paid at least the selected number of days ago', () => {
    const records: InsuranceRecord[] = [
      { id: 'pending', kind: 'policies', name: 'Pending', reference: 'P1' },
      { id: 'recent', kind: 'policies', name: 'Recent', reference: 'P2' },
      { id: 'partial', kind: 'policies', name: 'Partial', reference: 'P3' },
      {
        id: 'issued',
        kind: 'policies',
        name: 'Issued',
        reference: 'P4',
        issuingDate: '2026-12-05',
      },
      ...['pending', 'recent', 'partial', 'issued'].map((id, index): InsuranceRecord => ({
        id: 'invoice-' + id,
        kind: 'invoices',
        name: 'Invoice',
        reference: 'I' + index,
        amount: 100,
        items: [
          {
            id: 'item-' + id,
            type: 'POLICY',
            referenceId: id,
            description: '',
            quantity: 1,
            unitPrice: 100,
          },
        ],
        payments: [
          {
            id: 'payment-' + id,
            reference: 'PAY',
            remarks: '',
            amount: id === 'partial' ? 50 : 100,
            paidBy: 'Customer',
            createdDate: id === 'recent' ? '2026-12-03' : '2026-12-02',
            createdBy: 'user',
          },
        ],
      })),
    ];
    const filters = dashboardPolicyFilters('2026-12-01', '2026-12-31', 30, ['Renewable'], 15);
    expect(policyDashboardRows(records, filters.paidPending).map((record) => record.id)).toEqual([
      'pending',
    ]);
    const query = new URL(policyDashboardUrl(filters.paidPending), 'https://example.test')
      .searchParams;
    expect(
      policyDashboardRows(records, recordFiltersFromParams(query)).map((record) => record.id),
    ).toEqual(['pending']);
  });

  it('uses the selected month and counts issues on each day', () => {
    expect(currentMonthRange()).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(dailyPolicyIssues(policies, '2026-12-01', '2026-12-03')).toEqual([
      { label: '12-01', value: 1 },
      { label: '12-02', value: 0 },
      { label: '12-03', value: 1 },
    ]);
  });
});
