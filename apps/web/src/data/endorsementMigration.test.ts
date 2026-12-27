import { afterEach, expect, it, vi } from 'vitest';
import { createSeedData } from './seed';
import { loadPrototypeData } from './storage';
import type { InsuranceRecord } from './model';
import { policySnapshot } from './policyEndorsements';

afterEach(() => vi.unstubAllGlobals());

it('materializes a legacy future endorsement once while preserving its current snapshot', () => {
  const data = createSeedData();
  const policy = data.records.find((record) => record.kind === 'policies')!;
  policy.name = 'Original cover';
  data.records = data.records.filter((record) => record.policyId !== policy.id);
  const future: InsuranceRecord = {
    id: '01JGFJJZ0JB8G3441VE71E71XM',
    kind: 'endorsements',
    name: 'Cover update',
    reference: 'EN-LEGACY',
    policyId: policy.id,
    effectiveDate: '2027-01-10',
    change: { name: { old: 'Original cover', new: 'New cover' } },
  };
  data.records.push(future);
  let stored = JSON.stringify(data);
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });
  const loaded = loadPrototypeData();
  const latest = loaded.records.find((record) => record.id === policy.id)!;
  expect(latest.name).toBe('New cover');
  expect(policySnapshot(latest, loaded.records).policy.name).toBe('Original cover');
  expect(JSON.parse(stored).endorsementStateMaterialized).toBe(true);
});
