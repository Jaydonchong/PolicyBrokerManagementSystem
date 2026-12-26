import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordDetails } from './RecordDetails';
import { RecordForm } from './RecordForm';
import { Records } from './Records';

const data = createSeedData();
const user = data.records.find((record) => record.kind === 'users')!;
const policy = {
  id: 'policy',
  kind: 'policies' as const,
  name: 'Marine cover',
  reference: 'P-1',
  createdBy: user.id,
  createdDate: '2026-11-03',
};

it('shows the creator and creation date in policy details', () => {
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={policy}
      records={[policy, user]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).toContain('<dt>Created by</dt>');
  expect(markup).toContain(user.name);
  expect(markup).toContain('<dt>Created date</dt><dd>03/11/2026</dd>');
});

it('hides creation metadata in the default policy table and forms', () => {
  const table = renderToStaticMarkup(
    <Records kind="policies" records={[policy, user]} onView={() => {}} />,
  );
  const header = table.match(/<thead>.*?<\/thead>/)?.[0] ?? '';
  expect(header).not.toContain('Created by');
  expect(header).not.toContain('Created date');
  for (const record of [undefined, policy]) {
    const form = renderToStaticMarkup(
      <RecordForm
        kind="policies"
        record={record}
        records={[policy, user]}
        optionValues={data.optionValues}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(form).not.toContain('Created by');
    expect(form).not.toContain('Created date');
  }
});
