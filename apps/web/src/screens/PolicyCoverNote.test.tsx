import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordForm } from './RecordForm';
import { RecordDetails } from './RecordDetails';

it.each([false, true])(
  'shows Insured and an optional cover note in the policy form (edit: %s)',
  (edit) => {
    const data = createSeedData();
    const policy = data.records.find((record) => record.kind === 'policies')!;
    const markup = renderToStaticMarkup(
      <RecordForm
        kind="policies"
        record={edit ? { ...policy, coverNoteNumber: 'CN-001' } : undefined}
        records={data.records}
        optionValues={data.optionValues}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(markup).toContain('Insured *');
    expect(markup).toMatch(/<span>Cover Note no\.<\/span><input[^>]*\/>/);
    if (edit) expect(markup).toContain('value="CN-001"');
  },
);

it('shows the cover note number in policy details', () => {
  const data = createSeedData();
  const policy = data.records.find((record) => record.kind === 'policies')!;
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={{ ...policy, coverNoteNumber: 'CN-001' }}
      records={data.records}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).toContain('<dt>Cover Note no.</dt><dd>CN-001</dd>');
});
