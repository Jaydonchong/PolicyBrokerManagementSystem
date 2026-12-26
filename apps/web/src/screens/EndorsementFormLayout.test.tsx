import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { EndorsementForm } from './EndorsementForm';

it('groups the endorsement number and type in the first section', () => {
  const data = createSeedData();
  const policy = data.records.find((record) => record.kind === 'policies')!;
  const markup = renderToStaticMarkup(
    <EndorsementForm
      policy={policy}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );

  const firstSection = markup.match(/<section[^>]*>([\s\S]*?)<\/section>/)?.[1];
  expect(firstSection).toContain('Endorsement details');
  expect(firstSection).toContain('Endorsement number *');
  expect(firstSection).toContain('Type *');
});
