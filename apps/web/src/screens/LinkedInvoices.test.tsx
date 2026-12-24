import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { InsuranceRecord, InvoiceItem } from '../data/model';
import { createSeedData } from '../data/seed';
import { RecordDetails } from './RecordDetails';

describe('Linked invoices', () => {
  it('lists invoices containing each resource as an item once', () => {
    const { records } = createSeedData();
    const policy = records.find((record) => record.reference === 'VESSEL-055')!;
    const quote = records.find((record) => record.reference === 'QT-2026-043')!;
    const endorsement = records.find((record) => record.reference === 'EN-008')!;
    const item = (type: InvoiceItem['type'], referenceId: string, id: string): InvoiceItem => ({
      id,
      type,
      referenceId,
      description: 'Premium',
      quantity: 1,
      unitPrice: 100,
    });
    const invoice: InsuranceRecord = {
      id: 'linked-invoice',
      kind: 'invoices',
      name: 'Linked premium invoice',
      reference: 'INV-LINKED',
      status: 'Paid',
      items: [
        item('POLICY', policy.id, '1'),
        item('RENEWAL', policy.id, '2'),
        item('QUOTE', quote.id, '3'),
        item('ENDORSEMENT', endorsement.id, '4'),
      ],
    };
    const discount: InsuranceRecord = {
      ...invoice,
      id: 'discount-invoice',
      name: 'Discount only invoice',
      reference: 'INV-DISCOUNT',
      items: [item('DISCOUNTS', policy.id, '5')],
    };

    for (const resource of [policy, quote, endorsement]) {
      const markup = renderToStaticMarkup(
        <RecordDetails
          record={resource}
          records={[...records.filter((record) => record.kind !== 'invoices'), invoice, discount]}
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
      expect(markup).toContain('<h2>Invoices</h2>');
      expect(markup.match(/Linked premium invoice/g)).toHaveLength(1);
      expect(markup).toContain('INV-LINKED');
      expect(markup).not.toContain('Discount only invoice');
    }
  });
});
