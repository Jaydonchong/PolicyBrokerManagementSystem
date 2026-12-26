import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordForm } from './RecordForm';

it('groups policy creation fields under the requested section headings', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );
  const headings = Array.from(markup.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g), (match) => match[1]);
  expect(headings).toEqual([
    'Insurance',
    'Policy details',
    'Relationships',
    'Description',
    'Dates',
    'Documents',
  ]);
});
