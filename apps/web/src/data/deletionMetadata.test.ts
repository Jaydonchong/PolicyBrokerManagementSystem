import { afterEach, expect, it, vi } from 'vitest';
import { createSeedData } from './seed';
import { loadPrototypeData } from './storage';

afterEach(() => vi.unstubAllGlobals());

it('includes deletion metadata for deleted sample resources', () => {
  const data = createSeedData();
  const deleted = data.records.filter((record) => record.status === 'Deleted');
  expect(deleted.length).toBeGreaterThan(0);
  for (const record of deleted) {
    const event = data.auditEvents?.find(
      (item) => item.resourceId === record.id && item.event === 'Deleted',
    );
    expect(record.deletedAt).toBe(event?.date);
    expect(record.deletedDate).toBe('2026-12-16');
  }
});

it('recovers deletion metadata from the recorded deletion event', () => {
  const data = createSeedData();
  const deletedAt = new Date(2026, 11, 26, 23, 30).toISOString();
  const record = data.records.find((item) => item.kind === 'policies')!;
  record.status = 'Deleted';
  data.auditEvents = [
    {
      id: 'deleted-event',
      resourceId: record.id,
      userId: record.createdBy!,
      event: 'Deleted',
      date: deletedAt,
    },
  ];
  vi.stubGlobal('localStorage', {
    getItem: () => JSON.stringify(data),
    setItem: () => {},
  });
  expect(loadPrototypeData().records.find((item) => item.id === record.id)).toMatchObject({
    status: 'Deleted',
    deletedAt,
    deletedDate: '2026-12-26',
  });
});

it('does not invent deletion dates for records without a recorded deletion', () => {
  const data = createSeedData();
  const record = data.records.find((item) => item.kind === 'policies')!;
  record.status = 'Deleted';
  data.auditEvents = [];
  let stored = JSON.stringify(data);
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });
  loadPrototypeData();
  const reloaded = loadPrototypeData().records.find((item) => item.id === record.id)!;
  expect(reloaded.deletedAt).toBeUndefined();
  expect(reloaded.deletedDate).toBeUndefined();
});
