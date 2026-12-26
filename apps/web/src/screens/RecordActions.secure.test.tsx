import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { RecordActions } from './RecordActions';

it('offers Secure for quotes only', () => {
  const record: InsuranceRecord = { id: 'source', kind: 'quotes', name: 'Cover', reference: 'REF' };
  const actions = (kind: InsuranceRecord['kind']) =>
    renderToStaticMarkup(
      <RecordActions record={{ ...record, kind }} onView={() => {}} onSecure={() => {}} />,
    );

  expect(actions('quotes')).toContain('Secure');
  expect(actions('policies')).not.toContain('Secure');
});

it('disables Secure for cancelled or already secured quotes', () => {
  const quote: InsuranceRecord = { id: 'quote', kind: 'quotes', name: 'Cover', reference: 'QT-1' };
  for (const fields of [{ cancellationDate: '2026-12-26' }, { securedDate: '2026-12-26' }]) {
    const markup = renderToStaticMarkup(
      <RecordActions record={{ ...quote, ...fields }} onView={() => {}} onSecure={() => {}} />,
    );
    expect(markup).toMatch(/<button(?=[^>]*disabled="")[^>]*>Secure<\/button>/);
  }
});
