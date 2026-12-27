import { DEMO_DATE, recordStatus, type InsuranceRecord } from './model';
import { offsetDate } from './policyDashboard';

export type InvoicePeriod = 'week' | 'month' | 'quarter';

export function invoicePeriodStart(period: InvoicePeriod) {
  const date = new Date(DEMO_DATE + 'T00:00:00Z');
  if (period === 'week') return offsetDate(DEMO_DATE, -((date.getUTCDay() + 6) % 7));
  const month = date.getUTCMonth();
  if (period === 'quarter') date.setUTCMonth(Math.floor(month / 3) * 3, 1);
  else date.setUTCDate(1);
  return date.toISOString().slice(0, 10);
}

function invoicePayments(records: InsuranceRecord[]) {
  return records
    .filter((record) => record.kind === 'invoices' && recordStatus(record) !== 'Deleted')
    .flatMap((record) => record.payments ?? [])
    .filter((payment) => payment.createdDate <= DEMO_DATE);
}

export function collectedPaymentTotals(records: InsuranceRecord[]) {
  const payments = invoicePayments(records);
  return {
    count: payments.length,
    amountCents: payments.reduce((sum, payment) => sum + Math.round(payment.amount * 100), 0),
  };
}

export function collectedPaymentPoints(records: InsuranceRecord[], period: InvoicePeriod) {
  const start = invoicePeriodStart(period);
  const buckets: { label: string; value: number }[] = [];
  const bucketFor = (date: string) => {
    if (period === 'quarter') return date.slice(0, 7);
    if (period === 'week') return date.slice(5);
    const day = Number(date.slice(8));
    return date.slice(5, 7) + '-' + String(Math.floor((day - 1) / 7) * 7 + 1).padStart(2, '0');
  };
  const values = new Map<string, number>();
  for (let date = start; date <= DEMO_DATE; date = offsetDate(date, 1)) {
    const label = bucketFor(date);
    if (!values.has(label)) {
      values.set(label, 0);
      buckets.push({ label, value: 0 });
    }
  }
  for (const payment of invoicePayments(records)) {
    if (payment.createdDate < start) continue;
    const label = bucketFor(payment.createdDate);
    values.set(label, (values.get(label) ?? 0) + Math.round(payment.amount * 100));
  }
  return buckets.map(({ label }) => ({ label, value: (values.get(label) ?? 0) / 100 }));
}

export function invoiceStatusPoints(records: InsuranceRecord[], period: InvoicePeriod) {
  const start = invoicePeriodStart(period);
  const counts = { expired: 0, collected: 0, outstanding: 0 };
  for (const record of records) {
    if (record.kind !== 'invoices' || !record.issuingDate) continue;
    if (record.issuingDate < start || record.issuingDate > DEMO_DATE) continue;
    const status = recordStatus(record);
    if (status === 'Expired') counts.expired++;
    if (status === 'Paid') counts.collected++;
    if (status === 'Issued') counts.outstanding++;
  }
  return [
    { label: 'Invoice expired', value: counts.expired },
    { label: 'Invoice collected', value: counts.collected },
    { label: 'Invoice outstanding', value: counts.outstanding },
  ];
}
