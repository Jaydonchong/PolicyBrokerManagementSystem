import { expect, it } from 'vitest';
import type { InsuranceRecord } from './model';
import { referenceExists } from './referenceValidation';

const policy: InsuranceRecord = {
  id: 'policy-1',
  kind: 'policies',
  name: 'Marine',
  reference: 'POL-001',
  companyId: 'company-1',
};

it('rejects a policy reference used by another company', () => {
  const draft = { ...policy, id: 'policy-2', companyId: 'company-2', reference: ' pol-001 ' };
  expect(referenceExists([policy], draft)).toBe(true);
});

it('rejects a quote number used by another quote', () => {
  const quote: InsuranceRecord = { ...policy, id: 'quote-1', kind: 'quotes', reference: 'QT-001' };
  const draft = { ...quote, id: 'quote-2', companyId: 'company-2', reference: 'qt-001' };
  expect(referenceExists([quote], draft)).toBe(true);
});

it('allows an unchanged reference when editing a record', () => {
  expect(referenceExists([policy], { ...policy, name: 'Updated' })).toBe(false);
});

it('allows the same reference on a different record type', () => {
  expect(referenceExists([policy], { ...policy, id: 'quote-1', kind: 'quotes' })).toBe(false);
});
