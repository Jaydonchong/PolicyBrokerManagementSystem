import { describe, expect, it } from 'vitest';
import { recordStatus, type InsuranceRecord } from './model';

const invoice: InsuranceRecord = {
  id: 'invoice',
  kind: 'invoices',
  name: 'Invoice',
  reference: 'INV-1',
  amount: 100,
};

describe('invoice payments', () => {
  it('marks an invoice paid when its payments reach the invoice amount', () => {
    const paidInvoice = {
      ...invoice,
      payments: [
        {
          id: '1',
          reference: 'PAY-1',
          remarks: '',
          amount: 40,
          paidBy: 'Customer',
          createdDate: '2026-12-01',
          createdBy: 'user',
        },
        {
          id: '2',
          reference: 'PAY-2',
          remarks: '',
          amount: 60,
          paidBy: 'Customer',
          createdDate: '2026-12-02',
          createdBy: 'user',
        },
      ],
    };
    expect(recordStatus(paidInvoice)).toBe('Paid');
  });

  it('uses currency cents for partial and excess payments', () => {
    const payment = {
      id: '1',
      reference: 'PAY-1',
      remarks: '',
      amount: 0.1,
      paidBy: 'Customer',
      createdDate: '2026-12-01',
      createdBy: 'user',
    };
    const partial = {
      ...invoice,
      amount: 0.3,
      payments: [payment, { ...payment, id: '2', amount: 0.19 }],
    };
    expect(recordStatus(partial)).toBe('Issued');
    expect(recordStatus({ ...partial, expiryDate: '2026-12-16' })).toBe('Expired');
    expect(
      recordStatus({ ...partial, payments: [payment, { ...payment, id: '2', amount: 0.2 }] }),
    ).toBe('Paid');
    expect(
      recordStatus({ ...partial, payments: [payment, { ...payment, id: '2', amount: 0.25 }] }),
    ).toBe('Paid');
  });
});
