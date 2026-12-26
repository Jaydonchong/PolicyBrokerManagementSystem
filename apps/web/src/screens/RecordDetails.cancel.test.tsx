import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { RecordDetails } from './RecordDetails';

const invoice: InsuranceRecord = {
  id: 'invoice',
  kind: 'invoices',
  name: 'Marine invoice',
  reference: 'INV-1',
};

function renderDetails(record: InsuranceRecord) {
  return renderToStaticMarkup(
    <RecordDetails
      record={record}
      records={[record]}
      onEdit={() => {}}
      onCancelInvoice={() => true}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
}

it('offers the cancellation dialog action on invoice details only', () => {
  expect(renderDetails(invoice)).toContain('aria-label="Cancel invoice"');
  expect(renderDetails(invoice)).toContain('data-tooltip="Cancel invoice"');
  expect(renderDetails({ ...invoice, kind: 'quotes' })).not.toContain(
    'aria-label="Cancel invoice"',
  );
});
