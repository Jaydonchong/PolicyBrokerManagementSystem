import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { RecordDetails } from './RecordDetails';

const quote: InsuranceRecord = { id: 'quote', kind: 'quotes', name: 'Cover', reference: 'QT-1' };

function renderDetails(record: InsuranceRecord) {
  return renderToStaticMarkup(
    <RecordDetails
      record={record}
      records={[record]}
      onEdit={() => {}}
      onSecure={() => true}
      onCancelQuote={() => true}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
}

it('offers a secure dialog action on quote details only', () => {
  expect(renderDetails(quote)).toContain('aria-label="Secure quote"');
  expect(renderDetails({ ...quote, kind: 'policies' })).not.toContain('aria-label="Secure quote"');
});

it('offers unsecuring and cancellation for a secured quote', () => {
  const markup = renderDetails({ ...quote, securedDate: '2026-12-15' });
  expect(markup).toContain('aria-label="Unsecure quote"');
  expect(markup).toContain('aria-label="Cancel quote"');
  expect(markup).not.toMatch(
    /<button(?=[^>]*aria-label="(?:Unsecure|Cancel) quote")(?=[^>]*disabled="")[^>]*>/,
  );
});

it('disables security and cancellation for a cancelled quote', () => {
  const markup = renderDetails({
    ...quote,
    securedDate: '2026-12-15',
    cancellationDate: '2026-12-26',
  });
  for (const label of ['Secure quote', 'Cancel quote']) {
    expect(markup).toMatch(
      new RegExp(`<button(?=[^>]*aria-label="${label}")(?=[^>]*disabled="")[^>]*>`),
    );
  }
});
