import { describe, expect, it } from 'vitest';
import { recordStatus, type InsuranceRecord } from './model';

const policy: InsuranceRecord = {
  id: 'policy',
  kind: 'policies',
  name: 'Policy',
  reference: 'P1',
  status: 'Issued',
  issuingDate: '2026-12-01',
  effectiveDate: '2026-12-20',
  expiryDate: '2027-01-01',
};

it('reports Deleted for every resource kind before deriving other statuses', () => {
  for (const kind of [
    'users',
    'customers',
    'companies',
    'suppliers',
    'policies',
    'quotes',
    'invoices',
    'endorsements',
  ] as const) {
    expect(
      recordStatus({ ...policy, kind, status: 'Deleted', cancellationDate: '2026-12-01' }),
    ).toBe('Deleted');
  }
});

describe('derived policy status', () => {
  it('is Created before the effective date even when issued', () => {
    expect(recordStatus(policy)).toBe('Created');
  });

  it('uses cancellation, expiry and effective dates in that order', () => {
    expect(recordStatus({ ...policy, effectiveDate: '2026-12-17' })).toBe('Effective');
    expect(recordStatus({ ...policy, expiryDate: '2026-12-16' })).toBe('Expired');
    expect(
      recordStatus({ ...policy, expiryDate: '2026-12-16', cancellationDate: '2026-12-17' }),
    ).toBe('Cancelled');
    expect(recordStatus({ ...policy, effectiveDate: '2026-12-17', expiryDate: '2026-12-17' })).toBe(
      'Effective',
    );
    expect(recordStatus({ ...policy, issuingDate: undefined, effectiveDate: '2026-12-01' })).toBe(
      'Created',
    );
  });
});

const invoice: InsuranceRecord = {
  id: 'invoice',
  kind: 'invoices',
  name: 'Invoice',
  reference: 'I1',
  issuingDate: '2026-12-01',
  amount: 10,
  payments: [
    {
      id: 'p',
      reference: 'P1',
      remarks: '',
      amount: 10,
      paidBy: 'Customer',
      createdDate: '2026-12-10',
      createdBy: 'user',
    },
  ],
  items: [
    {
      id: 'item',
      type: 'QUOTE',
      referenceId: 'quote',
      description: '',
      quantity: 1,
      unitPrice: 10,
    },
  ],
};

const quote: InsuranceRecord = {
  id: 'quote',
  kind: 'quotes',
  name: 'Quote',
  reference: 'Q1',
  createdDate: '2026-12-01',
  securedDate: '2026-12-05',
  expiryDate: '2026-12-10',
};

describe('derived quote status', () => {
  it('marks a manually cancelled secured quote as cancelled', () => {
    expect(recordStatus({ ...quote, cancellationDate: '2026-12-26' })).toBe('Cancelled');
  });

  it('recognizes manual security using today’s date', () => {
    expect(recordStatus({ ...quote, securedDate: '2026-12-26' })).toBe('Secured');
  });

  it('is Paid when a linked invoice is fully paid', () => {
    expect(recordStatus(quote, [invoice])).toBe('Paid');
  });

  it('respects cancellation, security and expiry without treating unrelated invoices as payment', () => {
    expect(recordStatus({ ...quote, cancellationDate: '2026-12-17' }, [invoice])).toBe('Cancelled');
    expect(recordStatus(quote, [{ ...invoice, items: [] }])).toBe('Secured');
    expect(recordStatus({ ...quote, securedDate: undefined })).toBe('Expired');
    expect(recordStatus({ ...quote, securedDate: undefined, expiryDate: '2026-12-17' })).toBe(
      'Created',
    );
  });
});

describe('derived invoice status', () => {
  it('uses cancellation, payment totals and expiry in that order', () => {
    expect(recordStatus({ ...invoice, cancellationDate: '2026-12-17' })).toBe('Cancelled');
    expect(recordStatus({ ...invoice, expiryDate: '2026-12-16' })).toBe('Paid');
    expect(recordStatus({ ...invoice, payments: [], expiryDate: '2026-12-16' })).toBe('Expired');
    expect(recordStatus({ ...invoice, payments: [], expiryDate: '2026-12-17' })).toBe('Issued');
    expect(recordStatus({ ...invoice, amount: 11 })).toBe('Issued');
  });
});
