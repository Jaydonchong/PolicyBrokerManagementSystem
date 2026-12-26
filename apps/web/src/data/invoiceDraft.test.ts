import { describe, expect, it } from 'vitest';
import { linkedPendingRecords } from './invoiceDraft';
import type { InsuranceRecord, InvoiceItem } from './model';

describe('invoice draft records', () => {
  it('includes a customer created in an endorsement policy change', () => {
    const pending: InsuranceRecord[] = [
      { id: 'customer', kind: 'customers', name: 'Customer', reference: 'C1' },
      {
        id: 'endorsement',
        kind: 'endorsements',
        name: 'Endorsement',
        reference: 'E1',
        change: { customerId: { old: 'old-customer', new: 'customer' } },
      },
    ];
    const item: InvoiceItem = {
      id: 'item',
      type: 'ENDORSEMENT',
      referenceId: 'endorsement',
      description: '',
      quantity: 1,
      unitPrice: 100,
    };
    expect(linkedPendingRecords([item], pending).map((record) => record.id)).toEqual([
      'endorsement',
      'customer',
    ]);
  });

  it('includes linked drafts and their dependencies once, and excludes abandoned drafts', () => {
    const pending: InsuranceRecord[] = [
      { id: 'customer', kind: 'customers', name: 'Customer', reference: 'C1' },
      { id: 'policy', kind: 'policies', name: 'Policy', reference: 'P1', customerId: 'customer' },
      {
        id: 'endorsement',
        kind: 'endorsements',
        name: 'Endorsement',
        reference: 'E1',
        policyId: 'policy',
      },
      { id: 'abandoned', kind: 'quotes', name: 'Quote', reference: 'Q1' },
    ];
    const item: InvoiceItem = {
      id: 'item',
      type: 'ENDORSEMENT',
      referenceId: 'endorsement',
      description: '',
      quantity: 1,
      unitPrice: 100,
    };
    expect(
      linkedPendingRecords([item, { ...item, id: 'other' }], pending).map((record) => record.id),
    ).toEqual(['endorsement', 'policy', 'customer']);
    expect(linkedPendingRecords([], pending)).toEqual([]);
  });
});
