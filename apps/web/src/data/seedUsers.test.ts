import { afterEach, expect, it, vi } from 'vitest';
import { createSeedData } from './seed';
import { loadPrototypeData } from './storage';

afterEach(() => vi.unstubAllGlobals());

it('includes the four additional users in sample data', () => {
  const users = createSeedData().records.filter((record) => record.kind === 'users');
  expect(
    users.filter((user) => ['John Smith', 'Karthik', 'Ali', 'Alexander'].includes(user.name)),
  ).toHaveLength(4);
});

it('adds the users to existing data once without replacing existing records', () => {
  const data = createSeedData();
  const names = ['John Smith', 'Karthik', 'Ali', 'Alexander'];
  data.records = data.records.filter((record) => !names.includes(record.name));
  delete data.additionalUsersSeeded;
  let stored = JSON.stringify(data);
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });

  const migrated = loadPrototypeData();
  expect(migrated.records.filter((record) => names.includes(record.name))).toHaveLength(4);
  expect(migrated.records.slice(0, data.records.length)).toEqual(data.records);

  migrated.records = migrated.records.filter((record) => record.name !== 'Ali');
  stored = JSON.stringify(migrated);
  expect(loadPrototypeData().records.some((record) => record.name === 'Ali')).toBe(false);
});
