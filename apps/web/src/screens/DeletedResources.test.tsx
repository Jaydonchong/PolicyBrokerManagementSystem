import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { Records } from './Records';
import { RecordDetails } from './RecordDetails';

const records: InsuranceRecord[] = [
  { id: 'a', kind: 'customers', name: 'Current customer', reference: 'CURRENT' },
  { id: 'b', kind: 'customers', name: 'Deleted customer', reference: 'REMOVED', status: 'Deleted' },
];

function renderTable(query = '') {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={['/customers' + query]}>
      <Records kind="customers" records={records} onView={() => {}} />
    </MemoryRouter>,
  );
}

it('hides deleted resources by default', () => {
  const markup = renderTable();
  expect(markup).toContain('CURRENT');
  expect(markup).not.toContain('REMOVED');
});

it('shows deleted and current resources when the table filter is enabled', () => {
  const markup = renderTable('?showDeleted=true');
  expect(markup).toContain('CURRENT');
  expect(markup).toContain('REMOVED');
  expect(markup).toContain('q-status-danger">Deleted</span>');
});

it('shows deleted details without offering record edits', () => {
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={records[1]}
      records={records}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).toContain('>Deleted</span>');
  expect(markup).not.toContain('aria-label="Edit Deleted customer"');
  expect(markup).not.toContain('aria-label="Delete Deleted customer"');
});
