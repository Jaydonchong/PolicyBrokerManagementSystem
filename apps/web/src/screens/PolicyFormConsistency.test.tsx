import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { EndorsementForm } from './EndorsementForm';
import { RecordForm } from './RecordForm';

function headings(markup: string) {
  return Array.from(markup.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g), (match) => match[1]);
}

it('uses the create form sections in the policy edit form', () => {
  const data = createSeedData();
  const policy = data.records.find((record) => record.kind === 'policies')!;
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      record={policy}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );
  expect(headings(markup)).toEqual([
    'Insurance',
    'Policy details',
    'Relationships',
    'Description',
    'Dates',
    'Documents',
  ]);
  expect(markup).toContain('policy-description-layout');
});

it('uses the same policy sections in the endorsement form and keeps URLs read-only', () => {
  const data = createSeedData();
  const policy = data.records.find((record) => record.kind === 'policies')!;
  const markup = renderToStaticMarkup(
    <EndorsementForm
      policy={{ ...policy, urls: ['https://example.com/policy'] }}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );
  expect(headings(markup)).toEqual([
    'Endorsement details',
    'Policy fields',
    'Insurance',
    'Policy details',
    'Relationships',
    'Description',
    'Dates',
    'Policy changes',
  ]);
  expect(markup).toContain('policy-description-layout');
  expect(markup).toContain('https://example.com/policy');
  expect(markup).toMatch(/<input[^>]*aria-label="New URL"[^>]*disabled/);
});
