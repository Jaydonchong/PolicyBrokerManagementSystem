import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordForm } from './RecordForm';
import { RecordDetails } from './RecordDetails';

it('offers two descriptions and an editable URL list in the Policy form', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );
  expect(markup).toContain('Description 1');
  expect(markup).toContain('Description 2');
  expect(markup).toContain('URLs');
  expect(markup).toContain('Add URL');
  expect(markup).toContain('Remove selected URL');
});

it('shows Policy descriptions, links and dates in the detail layout', () => {
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={{
        id: 'policy-1',
        kind: 'policies',
        name: 'Cargo cover',
        reference: 'POL-001',
        description: 'Marine cargo',
        description2: 'Transit cover',
        urls: ['https://example.com/schedule', 'https://example.com/terms'],
        createdDate: '2026-12-01',
        issuingDate: '2026-12-02',
        effectiveDate: '2026-12-03',
        expiryDate: '2026-12-05',
        cancellationDate: '2026-12-04',
      }}
      records={[]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).toContain('Description 1');
  expect(markup).toContain('Description 2');
  expect(markup).toContain('href="https://example.com/schedule"');
  expect(markup).toContain('href="https://example.com/terms"');
  expect(markup).toContain('<th scope="row">Created</th><td>01/12/2026</td>');
  expect(markup).toContain('<th scope="row">Issuing</th><td>02/12/2026</td>');
  expect(markup).toContain('<th scope="row">Effective</th><td>03/12/2026</td>');
  expect(markup).toContain('<th scope="row">Expiry</th><td>05/12/2026</td>');
  expect(markup).toMatch(/Effective<\/th>.*Expiry<\/th>.*Cancellation<\/th>/);
  expect(markup).toContain('<dt>URLs</dt><dd><ol class="policy-url-list">');
  expect(markup).toContain('<th scope="row">Cancellation</th><td>04/12/2026</td>');
});

it('shows the latest Policy update and places associated user chips after dates', () => {
  const creator = {
    id: 'creator',
    kind: 'users' as const,
    name: 'Maya',
    reference: 'U-1',
    alias: 'maya',
  };
  const editor = {
    id: 'editor',
    kind: 'users' as const,
    name: 'Jaydon',
    reference: 'U-2',
    alias: 'jaydon',
  };
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={{
        id: 'policy-1',
        kind: 'policies',
        name: 'Cargo cover',
        reference: 'POL-001',
        createdDate: '2026-12-01',
        createdBy: creator.id,
        cancellationDate: '2026-12-20',
        cancelledBy: editor.id,
      }}
      records={[creator, editor]}
      auditEvents={[
        {
          id: 'a',
          resourceId: 'policy-1',
          userId: creator.id,
          event: 'Edited',
          date: '2026-12-10T01:00:00Z',
        },
        {
          id: 'b',
          resourceId: 'policy-1',
          userId: editor.id,
          event: 'Edited',
          date: '2026-12-26T17:00:00Z',
        },
      ]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  const row = (label: string) =>
    markup.match(new RegExp(`<tr><th scope="row">${label}</th>.*?</tr>`))?.[0] ?? '';
  expect(row('Created')).toMatch(/01\/12\/2026.*@maya/);
  expect(row('Last Updated')).toMatch(/27\/12\/2026.*@jaydon/);
  expect(row('Cancellation')).toMatch(/20\/12\/2026.*@jaydon/);
  expect(markup).toMatch(/Created<\/th>.*Last Updated<\/th>.*Issuing<\/th>/);
  expect(markup).not.toContain('<dt>Created by</dt>');
});

it('groups Policy linked resources and appendix in expandable sections', () => {
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={{ id: 'policy-1', kind: 'policies', name: 'Cargo cover', reference: 'POL-001' }}
      records={[]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).toMatch(
    /<details[^>]*open=""[^>]*><summary><h2>Linked Resource<\/h2><\/summary>.*Endorsements.*Invoices.*<\/details>/,
  );
  expect(markup).toMatch(
    /<details[^>]*open=""[^>]*><summary><h2>Appendix<\/h2><\/summary>.*Documents.*Audit trail.*<\/details>/,
  );
});
