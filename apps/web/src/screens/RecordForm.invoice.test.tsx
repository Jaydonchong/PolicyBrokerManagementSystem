import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { defaultOptionValues } from '../data/optionValues';
import { RecordForm } from './RecordForm';

it.each([
  ['quotes', 'QUOTE'],
  ['policies', 'POLICY'],
  ['endorsements', 'ENDORSEMENT'],
] as const)('includes the selected %s in the new invoice form', (kind, type) => {
  const source: InsuranceRecord = { id: 'source', kind, name: 'Selected cover', reference: 'REF' };
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="invoices"
      invoiceFor={source}
      records={[source]}
      optionValues={defaultOptionValues()}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );
  expect(markup).toContain(`<option selected="">${type}</option>`);
  expect(markup).toContain('Selected cover');
});
