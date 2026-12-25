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
    onAddDocuments: () => {},
    onRemoveDocument: () => {},
    onOpenDocument: () => {},
    onCloseDocument: () => {},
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
      paidDate: '2026-12-15',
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
    expect(markup).toContain(
      '<dt>Status</dt><dd><span class="q-status q-status-success">Paid</span></dd>',
    );
  });

  it('shows the calculated status as a field inside the detail container', () => {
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

    expect(details).toContain(
      '<dt>Status</dt><dd><span class="q-status q-status-success">Effective</span></dd>',
    );
  });

  it('shows one derived status for invoices', () => {
    const record: InsuranceRecord = {
      id: 'invoice-1',
      kind: 'invoices',
      name: 'Cargo invoice',
      reference: 'INV-001',
      paidDate: '2026-12-10',
    };
    const markup = renderToStaticMarkup(
      <RecordDetails record={record} records={[record]} {...callbacks} />,
    );
    const details = markup.match(/<dl\b[^>]*>(.*?)<\/dl>/)?.[1] ?? '';

    expect(details.match(/<dt>Status<\/dt>/g)).toHaveLength(1);
    expect(details).toContain(
      '<dt>Status</dt><dd><span class="q-status q-status-success">Paid</span></dd>',
    );
  });
});
