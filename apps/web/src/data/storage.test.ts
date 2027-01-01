import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSeedData } from './seed';
import { currentUser, jaydonUser, mayaUser } from './currentUser';
import { loadPrototypeData, savePrototypeData } from './storage';

afterEach(() => vi.unstubAllGlobals());

it('preserves deleted resource status and data when loading browser storage', () => {
  const data = createSeedData();
  const policy = data.records.find((record) => record.kind === 'policies')!;
  policy.status = 'Deleted';
  let stored = JSON.stringify(data);
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });
  expect(loadPrototypeData().records.find((record) => record.id === policy.id)).toMatchObject({
    status: 'Deleted',
    reference: policy.reference,
  });
});

it('repairs missing creation metadata using existing users without replacing known values', () => {
  const data = createSeedData();
  const customer = data.records.find((record) => record.kind === 'customers')!;
  delete customer.createdDate;
  delete customer.createdBy;
  const policy = data.records.find((record) => record.kind === 'policies')!;
  const knownDate = policy.createdDate;
  const knownCreator = policy.createdBy;
  let stored = JSON.stringify(data);
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });
  const loaded = loadPrototypeData();
  const repaired = loaded.records.find((record) => record.id === customer.id)!;
  expect(repaired.createdDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(
    loaded.records.some((record) => record.kind === 'users' && record.id === repaired.createdBy),
  ).toBe(true);
  expect(loaded.records.find((record) => record.id === policy.id)).toMatchObject({
    createdDate: knownDate,
    createdBy: knownCreator,
  });
  expect(loadPrototypeData().records.find((record) => record.id === customer.id)).toEqual(repaired);
});

describe('option values in browser storage', () => {
  it('uses the requested company and supplier reference IDs in seed data', () => {
    const { records } = createSeedData();
    expect(
      records
        .filter((record) =>
          [
            'Harborline Brokers Sdn. Bhd.',
            'Straits Cover Services Sdn. Bhd.',
            'Meridian General Insurance',
            'Beacon Takaful',
          ].includes(record.name),
        )
        .map(({ name, reference }) => [name, reference]),
    ).toEqual([
      ['Harborline Brokers Sdn. Bhd.', 'Harborline'],
      ['Straits Cover Services Sdn. Bhd.', 'StraitCov'],
      ['Meridian General Insurance', 'MeridianGI'],
      ['Beacon Takaful', 'BeakonTK'],
    ]);
  });

  it('updates legacy seed references without overwriting edited references', () => {
    const data = createSeedData();
    const company = data.records.find((record) => record.name === 'Harborline Brokers Sdn. Bhd.')!;
    const supplier = data.records.find((record) => record.name === 'Beacon Takaful')!;
    const straits = data.records.find(
      (record) => record.name === 'Straits Cover Services Sdn. Bhd.',
    )!;
    company.reference = 'CO-001';
    supplier.reference = 'Custom supplier';
    straits.reference = 'Straits Cover';
    let stored = JSON.stringify(data);
    vi.stubGlobal('localStorage', {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value;
      },
    });
    const loaded = loadPrototypeData();
    expect(loaded.records.find((record) => record.id === company.id)?.reference).toBe('Harborline');
    expect(loaded.records.find((record) => record.id === supplier.id)?.reference).toBe(
      'Custom supplier',
    );
    expect(loaded.records.find((record) => record.id === straits.id)?.reference).toBe('StraitCov');
    expect(
      JSON.parse(stored).records.find((record: { id: string }) => record.id === company.id)
        .reference,
    ).toBe('Harborline');
  });

  it('updates legacy directory references when saved records have different IDs', () => {
    const data = createSeedData();
    const company = data.records.find((record) => record.name === 'Harborline Brokers Sdn. Bhd.')!;
    company.id = '01JGFJJZ04Y9F4A38NBBM0GHA7';
    company.reference = 'CO-001';
    const supplier = data.records.find((record) => record.name === 'Meridian General Insurance')!;
    supplier.id = '01JGFJJZ06RZ9YSDBSA2D7J31Q';
    supplier.reference = 'SUP-001';
    let stored = JSON.stringify(data);
    vi.stubGlobal('localStorage', {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value;
      },
    });
    const loaded = loadPrototypeData();
    expect(loaded.records.find((record) => record.id === company.id)?.reference).toBe('Harborline');
    expect(loaded.records.find((record) => record.id === supplier.id)?.reference).toBe(
      'MeridianGI',
    );
  });

  it('migrates paid dates into invoice payments once', () => {
    const data = createSeedData();
    let stored = JSON.stringify({
      ...data,
      records: [
        {
          id: '01JGFJJZ0GXS8DVMRHT9PQHR7P',
          kind: 'invoices',
          name: 'Invoice',
          reference: 'INV-1',
          amount: 125,
          paidDate: '2026-12-02',
        },
      ],
    });
    vi.stubGlobal('localStorage', {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value;
      },
    });
    const invoice = loadPrototypeData().records[0];
    expect(invoice).not.toHaveProperty('paidDate');
    expect(invoice.payments?.[0]).toMatchObject({
      amount: 125,
      createdDate: '2026-12-02',
      reference: 'PAY-INV-1',
    });
    expect(loadPrototypeData().records[0].payments).toEqual(invoice.payments);
  });

  it('converts legacy statuses into dates and removes derived status fields', () => {
    const data = createSeedData();
    data.records = [
      {
        id: '01JGFJJZ02HX85VCVRG7NNGKYS',
        kind: 'customers',
        name: 'Customer',
        reference: 'C',
        status: 'Active',
      },
      {
        id: '01JGFJJZ08RJCVEQEES4536BWE',
        kind: 'policies',
        name: 'Policy',
        reference: 'P',
        status: 'Cancelled',
        issuingDate: '2026-12-01',
      },
      {
        id: '01JGFJJZ0GXS8DVMRHT9PQHR7P',
        kind: 'invoices',
        name: 'Invoice',
        reference: 'I',
        status: 'Paid',
        issuingDate: '2026-12-02',
      },
    ];
    let stored = JSON.stringify(data);
    vi.stubGlobal('localStorage', {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value;
      },
    });
    const [customer, policy, invoice] = loadPrototypeData().records;
    expect(customer).not.toHaveProperty('status');
    expect(policy).not.toHaveProperty('status');
    expect(policy.cancellationDate).toBe('2026-12-01');
    expect(invoice).not.toHaveProperty('status');
    expect(invoice.payments?.[0]?.createdDate).toBe('2026-12-02');
    expect(invoice).not.toHaveProperty('paidDate');
    expect(loadPrototypeData().records).toEqual([
      customer,
      policy,
      invoice,
      { ...currentUser, createdBy: expect.any(String) },
      { ...mayaUser, createdBy: expect.any(String) },
      { ...jaydonUser, createdBy: expect.any(String) },
    ]);
  });

  it('preserves legacy endorsement text as a description without inventing policy changes', () => {
    const data = createSeedData();
    const legacy = JSON.stringify({
      ...data,
      records: [
        {
          id: '01JGFJJZ0JB8G3441VE71E71XM',
          kind: 'endorsements',
          name: 'Correction',
          reference: 'EN-1',
          status: 'Effective',
          change: 'Correct vessel name',
        },
      ],
    });
    let stored = legacy;
    vi.stubGlobal('localStorage', {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value;
      },
    });
    const record = loadPrototypeData().records[0];
    expect(record.change).toEqual({});
    expect(record.description).toBe('Correct vessel name');
    expect(record.remarks).toBe('Correct vessel name');
    expect(loadPrototypeData().records[0]).toEqual(record);
  });

  it('migrates legacy resource IDs and preserves linked records across reloads', () => {
    const data = createSeedData();
    data.records = [
      { id: 'customer-1', kind: 'customers', name: 'Customer', reference: 'C1', status: 'Active' },
      {
        id: 'policy-1',
        kind: 'policies',
        name: 'Policy',
        reference: 'P1',
        status: 'Issued',
        customerId: 'customer-1',
      },
      {
        id: 'invoice-1',
        kind: 'invoices',
        name: 'Invoice',
        reference: 'I1',
        status: 'Draft',
        items: [
          {
            id: 'item-1',
            type: 'POLICY',
            referenceId: 'policy-1',
            description: '',
            quantity: 1,
            unitPrice: 10,
          },
          {
            id: 'item-2',
            type: 'DISCOUNTS',
            referenceId: '5',
            description: '',
            quantity: 1,
            unitPrice: 0,
          },
        ],
      },
    ];
    let stored = JSON.stringify(data);
    vi.stubGlobal('localStorage', {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value;
      },
    });
    const [customer, policy, invoice] = loadPrototypeData().records;
    expect(customer.id).toMatch(/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/);
    expect(policy.id).toMatch(/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/);
    expect(invoice.id).toMatch(/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/);
    expect(policy.customerId).toBe(customer.id);
    expect(invoice.items?.[0].referenceId).toBe(policy.id);
    expect(invoice.items?.[0].id).toBe('item-1');
    expect(invoice.items?.[1].referenceId).toBe('5');
    expect(loadPrototypeData().records).toEqual([
      customer,
      policy,
      invoice,
      { ...currentUser, createdBy: expect.any(String) },
      { ...mayaUser, createdBy: expect.any(String) },
      { ...jaydonUser, createdBy: expect.any(String) },
    ]);
  });

  it('adds default options to existing data without replacing records', () => {
    const { records, followUpOptions, weeklyIssues } = createSeedData();
    const legacy = { records, followUpOptions, weeklyIssues };
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(legacy) });
    const loaded = loadPrototypeData();
    expect(loaded.records).toEqual(legacy.records);
    expect(loaded.optionValues.insuranceClass).toEqual(['Car', 'Marine', 'Motor']);
  });

  it('restores edited option values after saving', () => {
    let stored = '';
    vi.stubGlobal('localStorage', {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value;
      },
    });
    const data = createSeedData();
    data.optionValues.insuranceClass = ['Marine'];
    expect(savePrototypeData(data)).toBe(true);
    expect(loadPrototypeData().optionValues.insuranceClass).toEqual(['Marine']);
  });

  it('restores configured chip colors with option values and records', () => {
    let stored = '';
    vi.stubGlobal('localStorage', {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value;
      },
    });
    const data = createSeedData();
    data.insuranceClassColors = { Marine: 'green' };
    const company = data.records.find((record) => record.kind === 'companies')!;
    company.chipColor = 'amber';
    expect(savePrototypeData(data)).toBe(true);
    const loaded = loadPrototypeData();
    expect(loaded.insuranceClassColors).toEqual({ Marine: 'green' });
    expect(loaded.records.find((record) => record.id === company.id)?.chipColor).toBe('amber');
  });

  it('ignores previously saved settings for static options', () => {
    const data = createSeedData();
    const stored = JSON.stringify({
      ...data,
      optionValues: { ...data.optionValues, userStatus: ['Custom status'] },
    });
    vi.stubGlobal('localStorage', { getItem: () => stored });
    expect(loadPrototypeData().optionValues).toEqual({
      insuranceClass: ['Car', 'Marine', 'Motor'],
      endorsementType: ['Premium', 'Non-premium'],
      documentCategory: ['Policy schedule', 'Proposal', 'Other'],
    });
  });
});

it('loads default document categories for older data and preserves configured categories', () => {
  const data = createSeedData();
  const olderOptions: Partial<typeof data.optionValues> = { ...data.optionValues };
  delete olderOptions.documentCategory;
  let stored = JSON.stringify({ ...data, optionValues: olderOptions });
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });
  expect(loadPrototypeData().optionValues.documentCategory).toEqual([
    'Policy schedule',
    'Proposal',
    'Other',
  ]);
  expect(
    savePrototypeData({
      ...data,
      optionValues: { ...data.optionValues, documentCategory: ['Certificate'] },
    }),
  ).toBe(true);
  expect(loadPrototypeData().optionValues.documentCategory).toEqual(['Certificate']);
});
