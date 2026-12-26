import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { Records } from './Records';

describe('resource table URLs', () => {
  it.each([
    ['quotes', 'Created'],
    ['invoices', 'Issued'],
    ['endorsements', 'Effective'],
  ] as const)('restores the %s status filter from the URL', (kind, status) => {
    const records: InsuranceRecord[] = [
      { id: 'a', kind, name: 'Matching record', reference: 'MATCH', status },
      {
        id: 'b',
        kind,
        name: 'Cancelled record',
        reference: 'OTHER',
        status: 'Cancelled',
        cancellationDate: '2026-12-01',
      },
    ];
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/' + kind + '?status=' + status]}>
        <Records kind={kind} records={records} onView={() => {}} />
      </MemoryRouter>,
    );
    expect(markup).toContain('MATCH');
    expect(markup).not.toContain('OTHER');
  });

  const records: InsuranceRecord[] = [
    { id: 'p1', kind: 'policies', name: 'Cargo', reference: 'P1', customerId: 'c1' },
    { id: 'p2', kind: 'policies', name: 'Motor', reference: 'P2', customerId: 'c1' },
  ];

  it('restores search for a customer policy table from its own query', () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/customers/c1?policies.q=Cargo&quotes.q=Motor']}>
        <Records kind="policies" customerId="c1" records={records} onView={() => {}} />
      </MemoryRouter>,
    );
    expect(markup).toContain('value="Cargo"');
    expect(markup).toContain('P1');
    expect(markup).not.toContain('P2');
  });

  it('restores search for a standalone resource table', () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/policies?q=Motor']}>
        <Records kind="policies" records={records} onView={() => {}} />
      </MemoryRouter>,
    );
    expect(markup).toContain('value="Motor"');
    expect(markup).toContain('P2');
    expect(markup).not.toContain('P1');
  });
});
