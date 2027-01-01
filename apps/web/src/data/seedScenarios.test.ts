import { describe, expect, it, vi } from 'vitest';
import { createSeedData } from './seed';
import { invoiceTotal } from './invoiceAmounts';
import { invoiceItemKinds, policyRenewalStatus, recordStatus, type InsuranceRecord } from './model';
import { loadPrototypeData } from './storage';
import { policySnapshot } from './policyEndorsements';
import { dashboardPolicyFilters, policyDashboardRows } from './policyDashboard';

it('shows the requested paid policies awaiting issue at each dashboard threshold', () => {
  const { records } = createSeedData();
  const counts = [15, 30, 60].map((days) => {
    const filters = dashboardPolicyFilters('2026-12-01', '2026-12-31', 30, [], days);
    return policyDashboardRows(records, filters.paidPending).length;
  });
  expect(counts).toEqual([5, 3, 1]);
});

it('adds paid policy samples to an existing workspace once without replacing edits', () => {
  const data = createSeedData();
  const removedIds = new Set(
    data.records
      .filter((record) => /^(POL-12[9]|POL-13[0-3]|INV-2026-20[0-4])$/.test(record.reference))
      .map((record) => record.id),
  );
  data.records = data.records.filter((record) => !removedIds.has(record.id));
  data.auditEvents = data.auditEvents?.filter((event) => !removedIds.has(event.resourceId));
  delete data.paidPolicySamplesSeeded;
  const original = data.records.find((record) => record.reference === 'CUST-001')!;
  original.name = 'Edited customer';
  let stored = JSON.stringify(data);
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });
  try {
    const loaded = loadPrototypeData();
    expect(loaded.records.find((record) => record.id === original.id)?.name).toBe(
      'Edited customer',
    );
    expect(loaded.records.filter((record) => removedIds.has(record.id))).toHaveLength(10);
    const counts = [15, 30, 60].map((days) => {
      const filters = dashboardPolicyFilters('2026-12-01', '2026-12-31', 30, [], days);
      return policyDashboardRows(loaded.records, filters.paidPending).length;
    });
    expect(counts).toEqual([5, 3, 1]);
    const sample = loaded.records.find((record) => record.reference === 'POL-129')!;
    sample.status = 'Deleted';
    stored = JSON.stringify(loaded);
    expect(loadPrototypeData().records.filter((record) => record.id === sample.id)).toEqual([
      sample,
    ]);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('includes policies with one and multiple upcoming endorsements', () => {
  const { records } = createSeedData();
  const single = records.find((record) => record.reference === 'POL-127')!;
  const multiple = records.find((record) => record.reference === 'POL-128')!;
  expect(single).toBeDefined();
  expect(multiple).toBeDefined();
  expect(
    policySnapshot(single, records).upcomingByField.name?.map((record) => record.reference),
  ).toEqual(['EN-151']);
  const upcoming = policySnapshot(multiple, records).upcomingByField;
  expect(upcoming.name?.map((record) => record.reference)).toEqual(['EN-152', 'EN-153']);
  expect(upcoming.policyNumber?.map((record) => record.reference)).toEqual(['EN-153']);
  expect(policySnapshot(single, records).policy.name).toBe('Peninsula warehouse cover');
  expect(policySnapshot(multiple, records).policy.name).toBe('Eastport fleet cover');
  expect(policySnapshot(multiple, records).policy.policyNumber).toBe('QBE-MOT-26045');
});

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

it('adds policy lifecycle samples to an already seeded workspace once', () => {
  const data = createSeedData();
  data.records = data.records.filter(
    (record) =>
      ![
        'POL-123',
        'POL-124',
        'POL-125',
        'POL-126',
        'QT-2026-123',
        'QT-2026-124',
        'QT-2026-125',
        'QT-2026-126',
        'INV-2026-123',
        'INV-2026-124',
        'INV-2026-125',
        'INV-2026-126',
      ].includes(record.reference),
  );
  delete data.policyLifecycleSamplesSeeded;
  let stored = JSON.stringify(data);
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });
  const loaded = loadPrototypeData();
  expect(
    ['QBE-MAR-26040', 'QBE-CAR-26041', 'QBE-MOT-26042'].map((number) =>
      recordStatus(loaded.records.find((record) => record.policyNumber === number)!),
    ),
  ).toEqual(['Issued', 'Expired', 'Cancelled']);
  const pending = loaded.records.find((record) => record.reference === 'POL-126')!;
  expect(recordStatus(pending)).toBe('Created');
  pending.name = 'Edited pending policy';
  stored = JSON.stringify(loaded);
  expect(loadPrototypeData().records.find((record) => record.id === pending.id)?.name).toBe(
    pending.name,
  );
  vi.unstubAllGlobals();
});

it('adds upcoming endorsement samples to existing workspaces without replacing edits', () => {
  const data = createSeedData();
  data.records = data.records.filter(
    (record) => !['POL-127', 'POL-128', 'EN-151', 'EN-152', 'EN-153'].includes(record.reference),
  );
  delete data.upcomingEndorsementSamplesSeeded;
  let stored = JSON.stringify(data);
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });
  const loaded = loadPrototypeData();
  const policy = loaded.records.find((record) => record.reference === 'POL-128')!;
  expect(policySnapshot(policy, loaded.records).upcomingByField.name).toHaveLength(2);
  policy.name = 'Edited fleet cover';
  stored = JSON.stringify(loaded);
  expect(loadPrototypeData().records.find((record) => record.id === policy.id)?.name).toBe(
    'Edited fleet cover',
  );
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
    new Set(['Issued', 'Created', 'Expired', 'Cancelled', 'Deleted']),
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
