import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { CustomerField } from './CustomerField';
import { RecordForm } from './RecordForm';

it('shows three description rows when creating a customer', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="customers"
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );
  expect(markup).toContain('<textarea rows="3"');
});

it('shows three description rows when editing a customer', () => {
  const data = createSeedData();
  const record = data.records.find((record) => record.kind === 'customers')!;
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="customers"
      record={record}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );
  expect(markup).toContain('<textarea rows="3"');
});

it('shows three description rows when creating an inline customer', () => {
  const markup = renderToStaticMarkup(
    <CustomerField
      records={[]}
      state={{ draft: null, editing: true, setDraft: () => {}, setEditing: () => {} }}
      onChange={() => {}}
    />,
  );
  expect(markup).toContain('<textarea rows="3"');
});
