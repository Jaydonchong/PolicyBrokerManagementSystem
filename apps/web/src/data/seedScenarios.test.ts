import { describe, expect, it, vi } from 'vitest';
import { createSeedData } from './seed';
import { invoiceTotal } from './invoiceAmounts';
import { invoiceItemKinds, policyRenewalStatus, recordStatus, type InsuranceRecord } from './model';
import { loadPrototypeData } from './storage';

describe('insurance sample lifecycles', () => {
  it('shows a policy with successive endorsements and direct edits', () => {
    const { records, auditEvents = [] } = createSeedData();
    const policy = records.find((record) => record.policyNumber === 'QBE-MAR-26018');
    expect(policy).toBeDefined();
    const endorsements = records
      .filter((record) => record.kind === 'endorsements' && record.policyId === policy?.id)
      .sort((a, b) => (a.effectiveDate ?? '').localeCompare(b.effectiveDate ?? ''));
    expect(endorsements.map((record) => record.change?.name).filter(Boolean)).toEqual([
      { old: 'Coastal cargo cover', new: 'Coastal cargo and transit cover' },
      { old: 'Coastal cargo and transit cover', new: 'Coastal cargo and transit cover 2026' },
    ]);
    expect(policy?.name).toBe('Coastal cargo and transit cover 2026');
    expect(
      auditEvents.filter((event) => event.resourceId === policy?.id && event.event === 'Edited'),
    ).toHaveLength(2);
    expect(
      auditEvents.filter((event) => event.resourceId === policy?.id && event.event === 'Edited'),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          changes: [
            {
              field: 'Description',
              old: 'Initial cargo declaration',
              new: 'Updated cargo declaration',
            },
          ],
        }),
      ]),
    );
  });
});

it('adds expanded samples to an existing workspace once without replacing edits', () => {
  const data = createSeedData();
  data.records = data.records.filter((record) => !record.id.startsWith('01K000'));
  data.auditEvents = data.auditEvents?.filter((event) => !event.resourceId.startsWith('01K000'));
  delete data.expandedSamplesSeeded;
  const original = data.records.find((record) => record.reference === 'CUST-001')!;
  original.name = 'Edited customer';
  let stored = JSON.stringify(data);
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });
  const loaded = loadPrototypeData();
  expect(loaded.records.find((record) => record.id === original.id)?.name).toBe('Edited customer');
  const sample = loaded.records.find((record) => record.policyNumber === 'QBE-MAR-26018')!;
  expect(sample).toBeDefined();
  sample.status = 'Deleted';
  stored = JSON.stringify(loaded);
  expect(loadPrototypeData().records.filter((record) => record.id === sample.id)).toEqual([sample]);
  vi.unstubAllGlobals();
});

it('covers policy, quote and invoice lifecycles with linked and balanced records', () => {
  const { records } = createSeedData();
  const samples = records.filter((record) => record.id.startsWith('01K000'));
  const byId = new Map(records.map((record) => [record.id, record]));
  const statuses = (kind: InsuranceRecord['kind']) =>
    new Set(
      samples
        .filter((record) => record.kind === kind)
        .map((record) => recordStatus(record, records)),
    );

  expect(statuses('policies')).toEqual(
    new Set(['Effective', 'Created', 'Expired', 'Cancelled', 'Deleted']),
  );
  expect(statuses('quotes')).toEqual(
    new Set(['Created', 'Secured', 'Paid', 'Expired', 'Cancelled', 'Deleted']),
  );
  expect(statuses('invoices')).toEqual(
    new Set(['Issued', 'Paid', 'Expired', 'Cancelled', 'Deleted']),
  );
  expect(
    samples.some(
      (record) => record.kind === 'policies' && policyRenewalStatus(record, records) === 'Renewed',
    ),
  ).toBe(true);
  for (const record of samples) {
    for (const [field, kind] of [
      ['customerId', 'customers'],
      ['companyId', 'companies'],
      ['supplierId', 'suppliers'],
      ['policyId', 'policies'],
      ['rootPolicyId', 'policies'],
      ['createdBy', 'users'],
      ['securedBy', 'users'],
    ] as const) {
      if (record[field])
        expect(byId.get(record[field])?.kind, record.reference + ' ' + field).toBe(kind);
    }
    if (record.kind !== 'invoices') continue;
    expect(record.amount, record.reference).toBe(invoiceTotal(record.items ?? []));
    for (const item of record.items ?? []) {
      const kind = invoiceItemKinds[item.type];
      if (kind) expect(byId.get(item.referenceId)?.kind, record.reference).toBe(kind);
    }
  }
});
