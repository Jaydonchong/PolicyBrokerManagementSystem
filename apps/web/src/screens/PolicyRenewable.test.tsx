import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordForm } from './RecordForm';

it('sets WXY-2031 to Non-Renewable in sample data', () => {
  const policy = createSeedData().records.find(
    (record) => record.kind === 'policies' && record.reference === 'WXY-2031',
  );
  expect(policy?.renewable).toBe('Non-renewable');
});

it('starts policy creation as Non-Renewable', () => {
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
  expect(markup).toMatch(/<input type="checkbox"\/>\s*<span>Renewable<\/span>/);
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
