import { afterEach, expect, it, vi } from 'vitest';
import { ulid } from 'ulid';
import { createSeedData } from './seed';
import { loadPrototypeData } from './storage';

afterEach(() => vi.unstubAllGlobals());

it('includes creation and payment history in the sample data', () => {
  const data = createSeedData();
  const invoice = data.records.find((record) => record.payments?.length)!;
  const events = data.auditEvents?.filter((event) => event.resourceId === invoice.id);
  expect(events).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ event: 'Created', userId: invoice.createdBy }),
      expect.objectContaining({
        event: 'Payment created',
        details: invoice.payments![0].reference,
      }),
    ]),
  );
});

it('backfills old storage without changing recorded events or duplicating history on reload', () => {
  const data = createSeedData();
  const record = data.records.find((item) => item.kind === 'policies')!;
  const existing = {
    id: 'recorded',
    resourceId: record.id,
    userId: record.createdBy!,
    date: '2026-12-20T00:00:00Z',
    event: 'Edited' as const,
    changes: [{ field: 'Name', old: 'Old', new: record.name }],
  };
  let stored = JSON.stringify({ ...data, auditEvents: [existing] });
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });
  const first = loadPrototypeData();
  expect(first.auditEvents).toContainEqual(existing);
  expect(first.auditEvents?.filter((event) => event.resourceId === record.id)).toEqual([existing]);
  expect(first.auditEvents?.length).toBeGreaterThan(1);
  expect(loadPrototypeData().auditEvents).toEqual(first.auditEvents);
});

it('does not invent history for a customer-created policy without audit events', () => {
  const data = createSeedData();
  const policy = {
    id: ulid(),
    kind: 'policies' as const,
    name: 'New policy',
    reference: 'CUSTOM-1',
    createdDate: '2026-12-10',
    createdBy: 'user',
  };
  data.records.push(policy);
  let stored = JSON.stringify(data);
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });
  expect(
    loadPrototypeData().auditEvents?.filter((event) => event.resourceId === policy.id),
  ).toEqual([]);
});
