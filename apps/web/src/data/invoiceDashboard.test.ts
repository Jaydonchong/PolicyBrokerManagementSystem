import { describe, expect, it } from 'vitest';
import {
  collectedPaymentPoints,
  collectedPaymentTotals,
  invoicePeriodStart,
  invoiceStatusPoints,
} from './invoiceDashboard';
import type { InsuranceRecord, Payment } from './model';

function payment(id: string, amount: number, createdDate: string): Payment {
  return {
    id,
    amount,
    createdDate,
    reference: id,
    remarks: '',
    paidBy: 'Customer',
    createdBy: 'u1',
  };
}

const invoice: InsuranceRecord = {
  id: 'i1',
  kind: 'invoices',
  name: 'Invoice',
  reference: 'INV-1',
  amount: 100,
  issuingDate: '2026-12-14',
};

describe('invoice dashboard reporting', () => {
  it('groups collected payments by their payment date within each period', () => {
    const records = [
      { ...invoice, payments: [payment('p1', 20, '2026-12-14'), payment('p2', 30, '2026-12-17')] },
      { ...invoice, id: 'i2', payments: [payment('p3', 10, '2026-11-01')] },
      { ...invoice, id: 'i3', status: 'Deleted', payments: [payment('p4', 99, '2026-12-15')] },
    ];
    expect(invoicePeriodStart('week')).toBe('2026-12-14');
    expect(invoicePeriodStart('month')).toBe('2026-12-01');
    expect(invoicePeriodStart('quarter')).toBe('2026-10-01');
    expect(collectedPaymentTotals(records)).toEqual({ count: 3, amountCents: 6000 });
    expect(collectedPaymentPoints(records, 'week')).toEqual([
      { label: '12-14', value: 20 },
      { label: '12-15', value: 0 },
      { label: '12-16', value: 0 },
      { label: '12-17', value: 30 },
    ]);
    expect(collectedPaymentPoints(records, 'quarter')).toEqual([
      { label: '2026-10', value: 0 },
      { label: '2026-11', value: 10 },
      { label: '2026-12', value: 50 },
    ]);
  });

  it('counts mutually exclusive statuses for invoices issued in the period', () => {
    const records = [
      invoice,
      { ...invoice, id: 'expired', expiryDate: '2026-12-16' },
      { ...invoice, id: 'paid', payments: [payment('p1', 100, '2026-12-16')] },
      { ...invoice, id: 'older', issuingDate: '2026-11-30' },
      { ...invoice, id: 'cancelled', cancellationDate: '2026-12-16' },
    ];
    expect(invoiceStatusPoints(records, 'month')).toEqual([
      { label: 'Invoice expired', value: 1 },
      { label: 'Invoice collected', value: 1 },
      { label: 'Invoice outstanding', value: 1 },
    ]);
  });
});
