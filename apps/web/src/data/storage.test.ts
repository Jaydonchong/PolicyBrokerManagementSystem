import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSeedData } from './seed';
import { loadPrototypeData, savePrototypeData } from './storage';

afterEach(() => vi.unstubAllGlobals());

describe('option values in browser storage', () => {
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
    expect(invoice.paidDate).toBe('2026-12-02');
    expect(loadPrototypeData().records).toEqual([customer, policy, invoice]);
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
    expect(loadPrototypeData().records).toEqual([customer, policy, invoice]);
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
    });
  });
});
