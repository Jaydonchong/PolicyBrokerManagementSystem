import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordForm } from './RecordForm';

it('offers document uploads while creating a policy', () => {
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

  expect(markup).toContain('>Documents</h3>');
  expect(markup).toContain('type="file"');
  expect(markup).toContain('>Upload</button>');
});
