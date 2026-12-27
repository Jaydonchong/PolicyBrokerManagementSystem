import { expect, it } from 'vitest';
import { endorsementPolicySnapshot } from './endorsementPolicySnapshot';
import type { InsuranceRecord } from './model';

it('shows policy values as of the selected endorsement before later endorsements', () => {
  const policy: InsuranceRecord = {
    id: 'p',
    kind: 'policies',
    name: 'Later cover',
    reference: 'P-1',
  };
  const first: InsuranceRecord = {
    id: 'e1',
    kind: 'endorsements',
    name: 'First',
    reference: 'E-1',
    policyId: 'p',
    effectiveDate: '2026-12-01',
    change: { name: { old: 'Original cover', new: 'First cover' } },
  };
  const later: InsuranceRecord = {
    id: 'e2',
    kind: 'endorsements',
    name: 'Later',
    reference: 'E-2',
    policyId: 'p',
    effectiveDate: '2026-12-20',
    change: { name: { old: 'First cover', new: 'Later cover' } },
  };
  expect(endorsementPolicySnapshot(policy, first, [policy, first, later]).name).toBe('First cover');
  expect(endorsementPolicySnapshot(policy, first, [policy, first, later], 'before').name).toBe(
    'Original cover',
  );
});
