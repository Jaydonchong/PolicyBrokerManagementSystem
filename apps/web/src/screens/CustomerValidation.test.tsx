import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { fieldsByKind } from '../data/fields';
import { createSeedData } from '../data/seed';
import { RecordForm } from './RecordForm';

it('renders the customer state as a searchable select', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="customers"
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );
  expect(markup).toMatch(
    /<label[^>]*>State \*<\/label>.*?role="combobox".*?aria-autocomplete="list"/,
  );
});

it('offers all Malaysian states and federal territories for customers', () => {
  const state = fieldsByKind.customers.find((field) => field.key === 'state');
  expect(state?.options).toEqual([
    'Johor',
    'Kedah',
    'Kelantan',
    'Melaka',
    'Negeri Sembilan',
    'Pahang',
    'Perak',
    'Perlis',
    'Pulau Pinang',
    'Sabah',
    'Sarawak',
    'Selangor',
    'Terengganu',
    'Kuala Lumpur',
    'Labuan',
    'Putrajaya',
  ]);
});
