import { afterEach, expect, it, vi } from 'vitest';
import { createSeedData } from './seed';
import { loadPrototypeData } from './storage';

afterEach(() => vi.unstubAllGlobals());

it('defaults missing saved policy renewability without changing explicit values', () => {
  const data = createSeedData();
  data.records = [
    {
      id: '01JGFJJZ0BCKN9JRJGCZ9YDSS0',
      kind: 'policies',
      name: 'Motor cover',
      reference: 'WXY-2031',
    },
    {
      id: '01JGFJJZ08RJCVEQEES4536BWE',
      kind: 'policies',
      name: 'Marine cover',
      reference: 'P-2',
      renewable: 'Renewable',
    },
    {
      id: '01JGFJJZ0D45MAYPQVAMVPD4T9',
      kind: 'policies',
      name: 'Car cover',
      reference: 'P-3',
      renewable: 'Non-renewable',
    },
  ];
  let stored = JSON.stringify(data);
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });

  const policies = loadPrototypeData().records.filter((record) => record.kind === 'policies');
  expect(policies.map((policy) => policy.renewable)).toEqual([
    'Non-renewable',
    'Renewable',
    'Non-renewable',
  ]);
  expect(loadPrototypeData().records.filter((record) => record.kind === 'policies')).toEqual(
    policies,
  );
});
