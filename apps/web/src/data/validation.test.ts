import { describe, expect, it } from 'vitest';
import type { InsuranceRecord } from './model';
import { validateQuoteDates } from './validation';

const quote: InsuranceRecord = {
  id: 'q1',
  kind: 'quotes',
  name: 'Motor quote',
  reference: 'QT-1',
  status: 'Open',
  createdDate: '2026-12-01',
  expiryDate: '2026-12-15',
};

describe('quote dates', () => {
  it('rejects securing a quote after expiry', () => {
    expect(validateQuoteDates({ ...quote, securedDate: '2026-12-16' })).toBe(
      'A quote cannot be secured after expiry.',
    );
  });
  it('allows securing a quote on its expiry date', () => {
    expect(validateQuoteDates({ ...quote, securedDate: '2026-12-15' })).toBeUndefined();
  });
});
