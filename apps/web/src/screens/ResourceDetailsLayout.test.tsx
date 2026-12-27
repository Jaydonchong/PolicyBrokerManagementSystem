import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { entityKinds, type InsuranceRecord } from '../data/model';
import { RecordDetails } from './RecordDetails';

const policy: InsuranceRecord = {
  id: 'policy-1',
  kind: 'policies',
  name: 'Cargo cover',
  reference: 'POL-001',
  issuingDate: '2026-12-01',
  effectiveDate: '2026-12-02',
  createdDate: '2026-12-01',
  createdBy: 'user-1',
};

const user: InsuranceRecord = {
  id: 'user-1',
  kind: 'users',
  name: 'Maya Tan',
  reference: 'EMP-001',
  alias: 'mayatan',
};

function renderDetails(record: InsuranceRecord) {
  return renderToStaticMarkup(
    <RecordDetails
      record={record}
      records={[policy, user]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
}

it('uses the shared reference and status header for policy details', () => {
  const markup = renderDetails(policy);
  const backRow = markup.split('<div class="record-back-row">')[1].split('</div>')[0];
  const heading = markup
    .split('<div class="screen-heading">')[1]
    .split('record-details-actions')[0];
  const details = markup.split('<dl class="q-surface detail-grid">')[1].split('</dl>')[0];
  expect(backRow).toContain('>Effective</span>');
  expect(heading).toContain('<span class="eyebrow">POL-001</span>');
  expect(heading).toContain('aria-label="Copy reference ID"');
  expect(details).not.toContain('<dt>Name</dt>');
  expect(details).not.toContain('<dt>Reference ID</dt>');
  expect(details).not.toContain('<dt>Status</dt>');
  expect(details).not.toContain('<dt>Created by</dt>');
  const created = markup.match(/<tr><th scope="row">Created<\/th>.*?<\/tr>/)?.[0] ?? '';
  expect(created).toMatch(/01\/12\/2026.*@mayatan/);
});

it.each(entityKinds)('uses the shared heading for %s details', (kind) => {
  const record: InsuranceRecord = {
    id: 'record-1',
    kind,
    name: 'Example record',
    reference: 'REF-001',
    status: 'Active',
  };
  const markup = renderDetails(record);
  const heading = markup
    .split('<div class="screen-heading">')[1]
    .split('record-details-actions')[0];
  const backRow = markup.split('<div class="record-back-row">')[1].split('</div>')[0];
  const details = markup.split('<dl class="q-surface detail-grid">')[1].split('</dl>')[0];
  expect(heading).toContain('<span class="eyebrow">REF-001</span>');
  expect(heading).toContain('aria-label="Copy reference ID"');
  expect(heading).toContain('<h1>Example record</h1>');
  expect(details).not.toContain('<dt>Name</dt>');
  expect(details).not.toContain('<dt>Status</dt>');
  if (kind !== 'customers') expect(backRow).toContain('class="q-status ');
});

it.each(entityKinds)('shows the creator chip and date in %s details', (kind) => {
  const markup = renderDetails({ ...policy, kind });
  const details = markup.split('<dl class="q-surface detail-grid">')[1].split('</dl>')[0];
  const created = markup.match(/<tr><th scope="row">Created<\/th>.*?<\/tr>/)?.[0] ?? '';
  expect(created).toMatch(/01\/12\/2026.*@mayatan/);
  expect(details).not.toContain('<dt>Created by</dt>');
});

it.each([
  ['customers', ['Description']],
  ['companies', ['Description']],
  ['suppliers', ['Description']],
  ['quotes', ['Description']],
  ['invoices', ['Description 1', 'Description 2']],
] as const)('keeps the existing descriptions full width for %s', (kind, labels) => {
  const markup = renderDetails({ ...policy, kind });
  const details = markup.split('<dl class="q-surface detail-grid">')[1].split('</dl>')[0];
  const descriptions = [
    ...details.matchAll(/<div class="resource-detail-description"><dt>(.*?)<\/dt>/g),
  ];
  expect(descriptions.map((match) => match[1])).toEqual(labels);
  expect(details).not.toContain('>URLs</dt>');
});

it('groups linked resources and appendix under expandable text headings', () => {
  const markup = renderDetails({ ...policy, kind: 'quotes' });
  expect(markup).toContain(
    '<details class="resource-section" open=""><summary><h2>Linked Resource</h2></summary>',
  );
  expect(markup).toContain(
    '<details class="resource-section" open=""><summary><h2>Appendix</h2></summary>',
  );
  expect(markup).toContain('class="resource-section-content resource-appendix"');
});
