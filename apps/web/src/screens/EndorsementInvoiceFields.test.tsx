import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import type { InsuranceRecord } from '../data/model';
import { EndorsementForm } from './EndorsementForm';
import { RecordDetails } from './RecordDetails';
import { RecordForm } from './RecordForm';

it('uses a description-style textarea for endorsement remarks', () => {
  const data = createSeedData();
  const policy = data.records.find((record) => record.kind === 'policies')!;
  const markup = renderToStaticMarkup(
    <EndorsementForm
      policy={policy}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );
  expect(markup).toMatch(/<span>Remarks<\/span><textarea rows="3"/);
});

function cancellationButton(record: InsuranceRecord) {
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={record}
      records={[record]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
      onCancelInvoice={() => true}
      onCancelResource={() => true}
    />,
  );
  return markup.match(/<button[^>]*aria-label="Cancel (?:endorsement|invoice)"[^>]*>/)?.[0];
}

it('disables cancellation for effective endorsements and permits future endorsements', () => {
  const endorsement: InsuranceRecord = {
    id: 'en-1',
    kind: 'endorsements',
    name: 'Cargo change',
    reference: 'EN-1',
    effectiveDate: '2026-12-17',
  };
  expect(cancellationButton(endorsement)).toContain('disabled');
  expect(cancellationButton({ ...endorsement, effectiveDate: '2026-12-18' })).not.toContain(
    'disabled',
  );
});

it('uses two description textareas and no cancellation date on the invoice form', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="invoices"
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );
  expect(markup).toMatch(/<span>Description 1<\/span><textarea rows="3"/);
  expect(markup).toMatch(/<span>Description 2<\/span><textarea rows="3"/);
  expect(markup).not.toContain('Cancellation date');
});

it('disables cancellation for created invoices and permits issued invoices', () => {
  const invoice: InsuranceRecord = {
    id: 'inv-1',
    kind: 'invoices',
    name: 'Cargo invoice',
    reference: 'INV-1',
    issuingDate: '2026-12-18',
  };
  expect(cancellationButton(invoice)).toContain('disabled');
  expect(cancellationButton({ ...invoice, issuingDate: '2026-12-17' })).not.toContain('disabled');
});
