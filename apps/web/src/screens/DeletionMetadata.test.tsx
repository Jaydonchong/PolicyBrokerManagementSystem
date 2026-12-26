import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { RecordDetails } from './RecordDetails';

it('shows deletion metadata on deleted resource details', () => {
  const record = {
    id: 'customer',
    kind: 'customers' as const,
    name: 'Customer',
    reference: 'C1',
    status: 'Deleted',
    deletedAt: '2026-12-26T12:30:00.000Z',
    deletedDate: '2026-12-26',
  };
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={record}
      records={[record]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).toContain('Deleted date');
  expect(markup).toContain('26/12/2026');
  expect(markup).toContain('Deleted at');
  expect(markup).toContain('2026-12-26T12:30:00.000Z');
});
