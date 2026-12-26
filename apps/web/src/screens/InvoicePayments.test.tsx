import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { RecordActions } from './RecordActions';
import { RecordDetails } from './RecordDetails';

const invoice: InsuranceRecord = {
  id: 'invoice-1',
  kind: 'invoices',
  name: 'Marine invoice',
  reference: 'INV-1',
  amount: 100,
  payments: [
    {
      id: 'payment-1',
      reference: 'PAY-1',
      remarks: 'Deposit',
      amount: 40,
      paidBy: 'Customer',
      createdDate: '2026-12-01',
      createdBy: 'user-1',
    },
  ],
};

it('offers Create payment in the invoice row action menu', () => {
  const markup = renderToStaticMarkup(
    <RecordActions record={invoice} onView={() => {}} onCreatePayment={() => {}} />,
  );
  expect(markup).toContain('Create payment');
});

it('shows the invoice payment table and its create action', () => {
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={invoice}
      records={[invoice]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
      onCreatePayment={() => {}}
    />,
  );
  expect(markup).toContain('Payments');
  expect(markup).toContain('PAY-1');
  expect(markup).toContain('Deposit');
  expect(markup).toContain('Create payment');
});
