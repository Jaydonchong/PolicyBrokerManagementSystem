import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { RecordDetails } from './RecordDetails';
import { Records } from './Records';

describe('resource status', () => {
  const callbacks = {
    onEdit: () => {},
    onDelete: () => {},
    onBack: () => {},
    onViewRecord: () => {},
    onRemoveDocument: () => {},
    onDownloadDocument: () => {},
  };

  it('omits status from customer details', () => {
    const record: InsuranceRecord = {
      id: 'customer',
      kind: 'customers',
      name: 'Customer',
      reference: 'C1',
      status: 'Active',
    };
    const markup = renderToStaticMarkup(
      <RecordDetails record={record} records={[record]} {...callbacks} />,
    );
    expect(markup).not.toContain('<dt>Status</dt>');
  });

  it('omits the customer status column and filter', () => {
    const markup = renderToStaticMarkup(
      <Records kind="customers" records={[]} onView={() => {}} />,
    );
    expect(markup).not.toContain('<th scope="col">Status</th>');
    expect(markup).not.toContain('>Status</');
  });

  it('shows Paid for a quote linked to a paid invoice', () => {
    const quote: InsuranceRecord = { id: 'q', kind: 'quotes', name: 'Quote', reference: 'Q1' };
    const invoice: InsuranceRecord = {
      id: 'i',
      kind: 'invoices',
      name: 'Invoice',
      reference: 'I1',
      amount: 10,
      payments: [
        {
          id: 'p',
          reference: 'P1',
          remarks: '',
          amount: 10,
          paidBy: 'Customer',
          createdDate: '2026-12-15',
          createdBy: 'user',
        },
      ],
      items: [
        {
          id: 'item',
          type: 'QUOTE',
          referenceId: 'q',
          description: '',
          quantity: 1,
          unitPrice: 10,
        },
      ],
    };
    const markup = renderToStaticMarkup(
      <RecordDetails record={quote} records={[quote, invoice]} {...callbacks} />,
    );
    const backRow = markup.split('<div class="record-back-row">')[1].split('</div>')[0];
    expect(backRow).toContain('<span class="q-status q-status-success">Paid</span>');
  });

  it('shows the calculated policy status beside the back button', () => {
    const record: InsuranceRecord = {
      id: 'policy-1',
      kind: 'policies',
      name: 'Cargo cover',
      reference: 'POL-001',
      status: 'Active',
      issuingDate: '2026-01-01',
      effectiveDate: '2026-01-01',
      expiryDate: '2028-01-01',
    };
    const markup = renderToStaticMarkup(
      <RecordDetails record={record} records={[record]} {...callbacks} />,
    );
    const details = markup.match(/<dl\b[^>]*>(.*?)<\/dl>/)?.[1] ?? '';

    const backRow = markup.split('<div class="record-back-row">')[1].split('</div>')[0];
    expect(backRow).toContain('<span class="q-status q-status-success">Effective</span>');
    expect(details).not.toContain('<dt>Status</dt>');
  });

  it('shows one derived status for invoices', () => {
    const record: InsuranceRecord = {
      id: 'invoice-1',
      kind: 'invoices',
      name: 'Cargo invoice',
      reference: 'INV-001',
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
    };
    const markup = renderToStaticMarkup(
      <RecordDetails record={record} records={[record]} {...callbacks} />,
    );
    const details = markup.match(/<dl\b[^>]*>(.*?)<\/dl>/)?.[1] ?? '';

    const backRow = markup.split('<div class="record-back-row">')[1].split('</div>')[0];
    expect(details).not.toContain('<dt>Status</dt>');
    expect(backRow).toContain('<span class="q-status q-status-success">Paid</span>');
  });
});
