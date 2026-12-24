import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordDetails } from './RecordDetails';

describe('Invoice items', () => {
  it('shows the linked record name, reference ID and ID in a table', () => {
    const { records } = createSeedData();
    const invoice = records.find((record) => record.kind === 'invoices')!;
    const quote = records.find((record) => record.reference === 'QT-2026-043')!;
    const markup = renderToStaticMarkup(
      <RecordDetails
        record={invoice}
        records={records}
        onEdit={() => {}}
        onDelete={() => {}}
        onBack={() => {}}
        onViewRecord={() => {}}
        onAddDocuments={() => {}}
        onRemoveDocument={() => {}}
        onOpenDocument={() => {}}
        onCloseDocument={() => {}}
      />,
    );

    expect(markup).toContain('<table');
    const items = markup.split('<h2>Invoice items</h2>')[1]?.split('</section>')[0] ?? '';
    expect(items).not.toContain('Reference ID:');
    expect(items).not.toContain('class="cell-sub">ID:');
    expect(items).toContain(quote.reference);
    expect(items).toContain(quote.id);
    expect(items).toContain(quote.name);
  });
});
