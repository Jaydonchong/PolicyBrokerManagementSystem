import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordForm } from './RecordForm';

it('starts policy creation with Renewable checked', () => {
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
  expect(markup).toMatch(/<input type="checkbox" checked=""[^>]*\/>\s*<span>Renewable<\/span>/);
});

it('shows Renewable unchecked when editing a non-renewable policy', () => {
  const data = createSeedData();
  const policy = data.records.find((record) => record.kind === 'policies')!;
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      record={{ ...policy, renewable: 'Non-renewable' }}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );
  expect(markup).toMatch(/<input type="checkbox"\/>\s*<span>Renewable<\/span>/);
});
