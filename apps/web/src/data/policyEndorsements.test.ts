import { describe, expect, it } from 'vitest';
import type { InsuranceRecord } from './model';
import { policySnapshot, reconcileEndorsement } from './policyEndorsements';

const policy: InsuranceRecord = {
  id: 'policy',
  kind: 'policies',
  name: 'Original cover',
  reference: 'POL-1',
  policyNumber: 'P-1',
};

function endorsement(
  id: string,
  effectiveDate: string,
  old: string,
  next: string,
): InsuranceRecord {
  return {
    id,
    kind: 'endorsements',
    name: id,
    reference: id,
    policyId: policy.id,
    effectiveDate,
    createdDate: '2026-12-01',
    change: { name: { old, new: next } },
  };
}

describe('policy endorsement state', () => {
  it('stores the latest value immediately and shows the current value before the effective date', () => {
    const future = endorsement('EN-1', '2027-01-10', 'Original cover', 'New cover');
    const stored = reconcileEndorsement([policy], [policy, future], future.id);
    const latest = stored.find((record) => record.id === policy.id)!;
    expect(latest.name).toBe('New cover');
    expect(policySnapshot(latest, stored, '2026-12-17').policy.name).toBe('Original cover');
    expect(policySnapshot(latest, stored, '2027-01-10').policy.name).toBe('New cover');
  });

  it('orders upcoming endorsements and restores the correct value when one is cancelled', () => {
    const first = endorsement('EN-1', '2027-01-10', 'Original cover', 'First cover');
    const second = endorsement('EN-2', '2027-02-10', 'First cover', 'Second cover');
    const initial = [{ ...policy, name: 'Second cover' }, second, first];
    const snapshot = policySnapshot(initial[0], initial, '2026-12-17');
    expect(snapshot.policy.name).toBe('Original cover');
    expect(snapshot.upcomingByField.name?.map((record) => record.id)).toEqual(['EN-1', 'EN-2']);
    const cancelled = initial.map((record) =>
      record.id === first.id ? { ...record, cancellationDate: '2026-12-17' } : record,
    );
    const stored = reconcileEndorsement(initial, cancelled, first.id);
    const latest = stored.find((record) => record.id === policy.id)!;
    expect(latest.name).toBe('Second cover');
    expect(stored.find((record) => record.id === second.id)?.change?.name?.old).toBe(
      'Original cover',
    );
    expect(policySnapshot(latest, stored, '2026-12-17').policy.name).toBe('Original cover');
  });

  it('inserts an earlier endorsement without replacing a later endorsement value', () => {
    const later = endorsement('EN-2', '2027-02-10', 'Original cover', 'Later cover');
    const earlier = endorsement('EN-1', '2027-01-10', 'Later cover', 'Earlier cover');
    const initial = [{ ...policy, name: 'Later cover' }, later];
    const stored = reconcileEndorsement(initial, [...initial, earlier], earlier.id);
    const latest = stored.find((record) => record.id === policy.id)!;
    expect(latest.name).toBe('Later cover');
    expect(stored.find((record) => record.id === later.id)?.change?.name?.old).toBe(
      'Earlier cover',
    );
    expect(policySnapshot(latest, stored, '2027-01-15').policy.name).toBe('Earlier cover');
  });
});
