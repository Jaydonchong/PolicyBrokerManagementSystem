import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordForm } from './RecordForm';

it('groups quote creation fields and documents into sections', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="quotes"
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );
  const headings = Array.from(markup.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g), (match) => match[1]);
  expect(headings).toEqual(['Quote details', 'Relationships', 'Dates', 'Documents']);
  const fields = Array.from(markup.matchAll(/data-field="([^"]+)"/g), (match) => match[1]);
  expect(fields).toEqual([
    'name',
    'reference',
    'description',
    'customerId',
    'companyId',
    'supplierId',
    'expiryDate',
  ]);
  expect(markup).not.toContain('Secured by');
  expect(markup).not.toContain('Cancellation date');
  expect(markup).toContain('>Company *<');
  expect(markup).toContain('policy-form-grid');
  expect(markup).toContain('<textarea rows="3"');
  expect(markup).not.toContain('Insurance class');
  expect(markup).not.toContain('Insured');
});

it('keeps manual quote actions out of the edit form', () => {
  const data = createSeedData();
  const record = data.records.find((item) => item.kind === 'quotes')!;
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="quotes"
      record={{
        ...record,
        securedDate: '2026-12-26',
        securedBy: 'user',
        cancellationDate: '2026-12-26',
      }}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );
  for (const field of ['securedDate', 'securedBy', 'cancellationDate']) {
    expect(markup).not.toContain(`data-field="${field}"`);
  }
});
