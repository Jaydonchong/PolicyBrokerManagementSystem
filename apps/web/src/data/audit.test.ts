import { describe, expect, it } from 'vitest';
import { auditRecordUpdate, recordAudit } from './audit';
import type { InsuranceRecord } from './model';

const policy: InsuranceRecord = {
  id: 'policy-1',
  kind: 'policies',
  name: 'Motor',
  reference: 'P-1',
};

it('records changes to the Policy URL list, including legacy URLs', () => {
  const event = recordAudit(
    { ...policy, url1: 'https://example.com/old' },
    { ...policy, urls: ['https://example.com/new', 'https://example.com/terms'] },
    'user-1',
  );
  expect(event?.changes).toEqual([
    {
      field: 'URLs',
      old: 'https://example.com/old',
      new: 'https://example.com/new\nhttps://example.com/terms',
    },
  ]);
});

describe('record audit', () => {
  it('records the previous and new values of edited fields', () => {
    const event = recordAudit(policy, { ...policy, name: 'Fleet' }, 'user-1');
    expect(event).toMatchObject({
      resourceId: 'policy-1',
      userId: 'user-1',
      event: 'Edited',
      changes: [{ field: 'Insured', old: 'Motor', new: 'Fleet' }],
    });
  });
});

it('records cancellation remarks and document changes separately', () => {
  const quote: InsuranceRecord = { ...policy, kind: 'quotes' };
  const events = auditRecordUpdate(
    quote,
    {
      ...quote,
      cancellationDate: '2026-12-26',
      cancellationRemarks: 'Customer requested cancellation',
      documents: [
        {
          id: 'doc-1',
          name: 'Request.pdf',
          kind: 'application/pdf',
          sizeBytes: 10,
          addedAt: '2026-12-26',
        },
      ],
    },
    'user-1',
  );
  expect(events.map(({ event, details }) => ({ event, details }))).toEqual([
    { event: 'Documents uploaded', details: 'Request.pdf' },
    { event: 'Cancelled', details: 'Customer requested cancellation' },
  ]);
});

it('records removed documents and secured quotes', () => {
  const quote: InsuranceRecord = {
    ...policy,
    kind: 'quotes',
    documents: [
      {
        id: 'doc-1',
        name: 'Terms.pdf',
        kind: 'application/pdf',
        sizeBytes: 10,
        addedAt: '2026-12-26',
      },
    ],
  };
  const events = auditRecordUpdate(
    quote,
    { ...quote, documents: [], securedDate: '2026-12-26' },
    'user-1',
  );
  expect(events.map(({ event, details }) => ({ event, details }))).toEqual([
    { event: 'Documents removed', details: 'Terms.pdf' },
    { event: 'Secured', details: undefined },
  ]);
});

it('records a payment on the invoice', () => {
  const invoice: InsuranceRecord = { ...policy, kind: 'invoices' };
  const events = auditRecordUpdate(
    invoice,
    {
      ...invoice,
      payments: [
        {
          id: 'pay-1',
          reference: 'PAY-1',
          remarks: '',
          amount: 10,
          paidBy: 'Customer',
          createdDate: '2026-12-26',
          createdBy: 'user-1',
        },
      ],
    },
    'user-1',
  );
  expect(events).toEqual([
    expect.objectContaining({
      resourceId: 'policy-1',
      event: 'Payment created',
      details: 'PAY-1',
    }),
  ]);
});

it('records the policy values on endorsement creation and edits to the proposal', () => {
  const endorsement: InsuranceRecord = {
    id: 'e',
    kind: 'endorsements',
    name: 'Correction',
    reference: 'E-1',
    change: { policyNumber: { old: 'P-1', new: 'P-2' } },
  };
  expect(auditRecordUpdate(undefined, endorsement, 'user')[0].changes).toEqual([
    { field: 'Policy number', old: 'P-1', new: 'P-2' },
  ]);
  expect(
    recordAudit(
      endorsement,
      {
        ...endorsement,
        change: { policyNumber: { old: 'P-1', new: 'P-3' } },
      },
      'user',
    )?.changes,
  ).toEqual([{ field: 'Policy number', old: 'P-2', new: 'P-3' }]);
});
