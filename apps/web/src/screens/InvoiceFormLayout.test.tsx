import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import type { InsuranceRecord } from '../data/model';
import { RecordForm } from './RecordForm';

it('groups invoice creation fields into relationships, details and dates', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="invoices"
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );

  expect(Array.from(markup.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g), (match) => match[1])).toEqual([
    'Relationships',
    'Invoice details',
    'Dates',
    'Invoice items',
  ]);
  expect(Array.from(markup.matchAll(/data-field="([^"]+)"/g), (match) => match[1])).toEqual([
    'companyId',
    'customerId',
    'name',
    'reference',
    'description',
    'issuingDate',
    'cancellationDate',
    'expiryDate',
  ]);
  expect(markup).toContain('Invoice number');
  expect(markup).not.toContain('Created date');
  expect(markup).not.toContain('Paid date');
});

it('fills the invoice name from the customer of a preselected record', () => {
  const customer: InsuranceRecord = {
    id: 'customer',
    kind: 'customers',
    name: 'Selat Marine',
    reference: 'C1',
  };
  const quote: InsuranceRecord = {
    id: 'quote',
    kind: 'quotes',
    name: 'Marine quote',
    reference: 'Q1',
    customerId: customer.id,
  };
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="invoices"
      invoiceFor={quote}
      records={[customer, quote]}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );
  expect(markup).toContain('<input value="Selat Marine"');
});
