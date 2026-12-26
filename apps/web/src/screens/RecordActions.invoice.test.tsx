import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { InsuranceRecord, InvoiceItem } from '../data/model';
import { RecordActions } from './RecordActions';

const itemTypes = [
  ['quotes', 'QUOTE'],
  ['policies', 'POLICY'],
  ['endorsements', 'ENDORSEMENT'],
] as const;

it.each(itemTypes)(
  'offers Create invoice for %s until an attached invoice is paid',
  (kind, type) => {
    const record: InsuranceRecord = { id: 'source', kind, name: 'Cover', reference: 'REF' };
    const item: InvoiceItem = {
      id: 'item',
      type,
      referenceId: record.id,
      description: '',
      quantity: 1,
      unitPrice: 0,
    };
    const invoice: InsuranceRecord = {
      id: 'invoice',
      kind: 'invoices',
      name: 'Invoice',
      reference: 'INV',
      items: [item],
    };
    const actions = (records: InsuranceRecord[]) =>
      renderToStaticMarkup(
        <RecordActions
          record={record}
          records={records}
          onView={() => {}}
          onCreateInvoice={() => {}}
        />,
      );

    expect(actions([invoice])).toContain('Create invoice');
    expect(
      actions([
        {
          ...invoice,
          amount: 10,
          payments: [
            {
              id: 'p',
              reference: 'P1',
              remarks: '',
              amount: 10,
              paidBy: 'Customer',
              createdDate: '2026-12-17',
              createdBy: 'user',
            },
          ],
        },
      ]),
    ).not.toContain('Create invoice');
  },
);
