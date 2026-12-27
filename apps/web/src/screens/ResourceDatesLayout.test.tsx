import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { entityKinds, type InsuranceRecord } from '../data/model';
import { RecordDetails } from './RecordDetails';

const user: InsuranceRecord = {
  id: 'user-1',
  kind: 'users',
  name: 'Maya Tan',
  reference: 'EMP-001',
  alias: 'mayatan',
};

it.each(entityKinds)('shows update and deletion dates for %s', (kind) => {
  const record: InsuranceRecord = {
    id: 'record-1',
    kind,
    name: 'Example',
    reference: 'REF-001',
    createdDate: '2026-12-01',
    createdBy: user.id,
    deletedAt: '2026-12-26T12:30:00.000Z',
    deletedDate: '2026-12-26',
    status: 'Deleted',
  };
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={record}
      records={[record, user]}
      auditEvents={[
        {
          id: 'event-1',
          resourceId: record.id,
          userId: user.id,
          date: '2026-12-20T12:00:00.000Z',
          event: 'Edited',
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
  const table = markup.match(/<table aria-label="[^"]*dates">(.*?)<\/table>/)?.[1] ?? '';
  expect(table).toContain('Last Updated');
  expect(table).toMatch(/Last Updated<\/th>.*@mayatan/);
  expect(table.lastIndexOf('Deleted at')).toBeGreaterThan(table.lastIndexOf('Last Updated'));
  expect(table).toContain('dateTime="2026-12-26T12:30:00.000Z"');
});

it('places the cancellation user after the date and keeps expiry before cancellation', () => {
  const record: InsuranceRecord = {
    id: 'policy-1',
    kind: 'policies',
    name: 'Cargo cover',
    reference: 'POL-001',
    effectiveDate: '2026-12-01',
    expiryDate: '2027-12-01',
    cancellationDate: '2026-12-20',
    cancelledBy: user.id,
  };
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={record}
      records={[record, user]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).toMatch(/Effective<\/th>.*Expiry<\/th>.*Cancellation<\/th>/);
  expect(markup).toMatch(/Cancellation<\/th>.*20\/12\/2026.*@mayatan/);
});
