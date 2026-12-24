import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordDetails } from './RecordDetails';

describe('Invoice items', () => {
  it('shows the linked record name, reference ID and ID in a table', () => {
    const { records } = createSeedData();
    const invoice = records.find((record) => record.kind === 'invoices')!;
    const quote = records.find((record) => record.id === 'q43')!;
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
    expect(markup).not.toContain('Reference ID:');
    expect(markup).not.toContain('class="cell-sub">ID:');
    expect(markup).toContain(quote.reference);
    expect(markup).toContain(quote.id);
    expect(markup).toContain(quote.name);
  });
});
