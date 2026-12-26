import { describe, expect, it } from 'vitest';
import type { InsuranceRecord } from './model';
import {
  recordFiltersFromParams,
  recordFiltersToParams,
  scopedTableParams,
  withScopedTableParams,
} from './recordFilterParams';
import { matchesRecordFilters } from './recordFilters';

describe('resource filter URLs', () => {
  it('updates one embedded table without changing another table or its search', () => {
    const params = new URLSearchParams(
      'policies.status=Effective&policies.q=cargo&quotes.status=Created',
    );
    const scoped = scopedTableParams(params, 'policies.');
    const filters = recordFiltersFromParams(scoped);
    expect(filters.selections.status).toEqual(['Effective']);
    filters.selections.status = ['Expired'];
    const next = withScopedTableParams(params, 'policies.', recordFiltersToParams(filters, scoped));
    expect(next.get('policies.status')).toBe('Expired');
    expect(next.get('policies.q')).toBe('cargo');
    expect(next.get('quotes.status')).toBe('Created');
  });

  it('applies the unissued and creation cutoff filters from a shared URL', () => {
    const filters = recordFiltersFromParams(
      new URLSearchParams('issued=false&createdBefore=2026-12-02'),
    );
    const policy: InsuranceRecord = {
      id: 'p1',
      kind: 'policies',
      name: 'Cargo',
      reference: 'P1',
      createdDate: '2026-12-01',
    };
    expect(matchesRecordFilters(policy, [policy], filters)).toBe(true);
    expect(matchesRecordFilters({ ...policy, issuingDate: '2026-12-01' }, [policy], filters)).toBe(
      false,
    );
    expect(matchesRecordFilters({ ...policy, createdDate: '2026-12-02' }, [policy], filters)).toBe(
      false,
    );
  });

  it('preserves unrelated parameters and excludes renewed policies from expiry results', () => {
    const params = new URLSearchParams('tab=details&expiryBefore=2027-01-01&excludeRenewed=true');
    const filters = recordFiltersFromParams(params);
    const policy: InsuranceRecord = {
      id: 'p1',
      kind: 'policies',
      name: 'Cargo',
      reference: 'P1',
      effectiveDate: '2026-01-01',
      expiryDate: '2026-12-31',
    };
    const renewal = { ...policy, id: 'p2', rootPolicyId: 'p1', effectiveDate: '2027-01-01' };
    expect(matchesRecordFilters(policy, [policy], filters)).toBe(true);
    expect(matchesRecordFilters(policy, [policy, renewal], filters)).toBe(false);
    expect(recordFiltersToParams(filters, params).get('tab')).toBe('details');
    expect(recordFiltersToParams({ selections: {}, ranges: {} }, params).toString()).toBe(
      'tab=details',
    );
  });

  it('ignores invalid date bounds', () => {
    expect(recordFiltersFromParams(new URLSearchParams('expiryBefore=2026-02-30'))).toEqual({
      selections: {},
      ranges: {},
    });
  });
});
