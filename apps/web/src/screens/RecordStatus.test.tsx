import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { RecordDetails } from './RecordDetails';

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

  it('shows the calculated status as a field inside the detail container', () => {
    const record: InsuranceRecord = {
      id: 'policy-1',
      kind: 'policies',
      name: 'Cargo cover',
      reference: 'POL-001',
      status: 'Active',
      issuingDate: '2026-01-01',
      expiryDate: '2028-01-01',
    };
    const markup = renderToStaticMarkup(
      <RecordDetails record={record} records={[record]} {...callbacks} />,
    );
    const details = markup.match(/<dl\b[^>]*>(.*?)<\/dl>/)?.[1] ?? '';

    expect(details).toContain(
      '<dt>Status</dt><dd><span class="q-status q-status-success">Issued</span></dd>',
    );
  });

  it('shows one status field for resources with a status form field', () => {
    const record: InsuranceRecord = {
      id: 'invoice-1',
      kind: 'invoices',
      name: 'Cargo invoice',
      reference: 'INV-001',
      status: 'Paid',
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
