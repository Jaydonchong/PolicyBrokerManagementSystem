import { describe, expect, it } from 'vitest';
import { defaultOptionValues } from './optionValues';
import { matchesRecordFilters, recordFilterOptions, recordFiltersByKind } from './recordFilters';
import type { InsuranceRecord } from './model';

describe('record filter options', () => {
  it('provides all requested filters for each table', () => {
    expect(recordFiltersByKind.policies?.map((filter) => filter.key)).toEqual([
      'issuingDate',
      'renewable',
      'insuranceClass',
      'supplierId',
      'companyId',
      'customerId',
      'status',
      'effectiveDate',
      'expiryDate',
      'createdDate',
      'paidDate',
    ]);
    expect(recordFiltersByKind.quotes?.map((filter) => filter.key)).toEqual([
      'securedBy',
      'status',
      'expiryDate',
      'companyId',
      'customerId',
      'createdDate',
      'cancellationDate',
      'securedDate',
    ]);
    expect(recordFiltersByKind.invoices?.map((filter) => filter.key)).toEqual([
      'customerId',
      'companyId',
      'status',
      'createdDate',
      'paidDate',
      'expiryDate',
      'issuingDate',
    ]);
  });

  it('includes configured classes even when no records use them', () => {
    const options = defaultOptionValues();
    options.insuranceClass = ['Marine', 'Cyber'];
    expect(recordFilterOptions('insuranceClass', [], options)).toEqual([
      { value: 'Marine', label: 'Marine' },
      { value: 'Cyber', label: 'Cyber' },
    ]);
  });

  it('includes all policy statuses without requiring matching policies', () => {
    expect(
      recordFilterOptions('status', [], defaultOptionValues(), 'policies').map((o) => o.value),
    ).toEqual(['Created', 'Issued', 'Expired', 'Cancelled']);
  });

  it('lists relationship records even when no table rows reference them', () => {
    const records: InsuranceRecord[] = [
      { id: 'c1', kind: 'customers', name: 'Alpha', reference: 'C1' },
      { id: 'c2', kind: 'customers', name: 'Beta', reference: 'C2' },
    ];
    expect(recordFilterOptions('customerId', records, defaultOptionValues())).toEqual([
      { value: 'c1', label: 'Alpha' },
      { value: 'c2', label: 'Beta' },
    ]);
  });

  it('includes quote and invoice statuses without matching records', () => {
    expect(
      recordFilterOptions('status', [], defaultOptionValues(), 'quotes').map((o) => o.value),
    ).toEqual(['Created', 'Secured', 'Paid', 'Expired', 'Cancelled']);
    expect(
      recordFilterOptions('status', [], defaultOptionValues(), 'invoices').map((o) => o.value),
    ).toEqual(['Issued', 'Paid', 'Expired', 'Cancelled']);
  });
});

describe('record filters', () => {
  const policy: InsuranceRecord = {
    id: 'p1',
    kind: 'policies',
    name: 'Cargo',
    reference: 'P1',
    customerId: 'c1',
    issuingDate: '2026-12-01',
    effectiveDate: '2026-12-10',
    renewable: 'Renewable',
  };

  it('filters policies by their renewable value', () => {
    const filters = { selections: { renewable: ['Renewable'] }, ranges: {} };
    expect(matchesRecordFilters(policy, [policy], filters)).toBe(true);
    expect(matchesRecordFilters({ ...policy, renewable: 'Non-renewable' }, [policy], filters)).toBe(
      false,
    );
  });

  it('combines selections with inclusive date ranges and derived status', () => {
    const filters = {
      selections: { customerId: ['c1', 'c2'], status: ['Issued'] },
      ranges: { issuingDate: { from: '2026-12-01', to: '2026-12-01' } },
    };
    expect(matchesRecordFilters(policy, [policy], filters)).toBe(true);
    expect(matchesRecordFilters({ ...policy, customerId: 'c3' }, [policy], filters)).toBe(false);
    expect(matchesRecordFilters({ ...policy, issuingDate: '2026-12-02' }, [policy], filters)).toBe(
      false,
    );
    expect(matchesRecordFilters({ ...policy, issuingDate: undefined }, [policy], filters)).toBe(
      false,
    );
  });

  it('applies effective and expiry ranges to their own dates', () => {
    expect(
      matchesRecordFilters(policy, [policy], {
        selections: {},
        ranges: { effectiveDate: { from: '2026-12-10', to: null } },
      }),
    ).toBe(true);
    const quote: InsuranceRecord = {
      id: 'q1',
      kind: 'quotes',
      name: 'Quote',
      reference: 'Q1',
      expiryDate: '2027-01-01',
    };
    expect(
      matchesRecordFilters(quote, [quote], {
        selections: {},
        ranges: { expiryDate: { from: null, to: '2026-12-31' } },
      }),
    ).toBe(false);
    expect(
      matchesRecordFilters(quote, [quote], {
        selections: {},
        ranges: { expiryDate: { from: null, to: '2027-01-01' } },
      }),
    ).toBe(true);
  });
});
