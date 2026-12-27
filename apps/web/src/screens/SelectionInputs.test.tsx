import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordForm } from './RecordForm';
import { EndorsementForm } from './EndorsementForm';

it('shows directory chips with names and an insurance class chip for selected policy values', () => {
  const data = createSeedData();
  const company = data.records.find((item) => item.kind === 'companies')!;
  const supplier = data.records.find((item) => item.kind === 'suppliers')!;
  const policy = data.records.find((item) => item.kind === 'policies')!;
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      record={{
        ...policy,
        companyId: company.id,
        supplierId: supplier.id,
        insuranceClass: 'Marine',
      }}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );
  expect(markup).toContain('q-value-chip-solid');
  expect(markup).toContain('q-value-chip-outline');
  expect(markup).toContain('q-value-chip-blue');
  expect(markup).toContain(`>${company.name}</span>`);
  expect(markup).toContain(`>${supplier.name}</span>`);
});

it.each([false, true])(
  'places supplier and company together before customer in policy forms (editing: %s)',
  (editing) => {
    const data = createSeedData();
    const record = editing ? data.records.find((item) => item.kind === 'policies') : undefined;
    const markup = renderToStaticMarkup(
      <RecordForm
        kind="policies"
        record={record}
        records={data.records}
        optionValues={data.optionValues}
        onSave={() => {}}
        onCancel={() => {}}
        embedded
      />,
    );
    const fields = Array.from(markup.matchAll(/data-field="([^"]+)"/g), (match) => match[1]);
    const supplier = fields.indexOf('supplierId');
    expect(supplier).toBeGreaterThanOrEqual(0);
    expect(fields.slice(supplier, supplier + 3)).toEqual(['supplierId', 'companyId', 'customerId']);
  },
);

it('keeps company and supplier together on the endorsement policy fields', () => {
  const data = createSeedData();
  const policy = data.records.find((item) => item.kind === 'policies')!;
  const markup = renderToStaticMarkup(
    <EndorsementForm
      policy={policy}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );
  const fields = Array.from(markup.matchAll(/data-field="([^"]+)"/g), (match) => match[1]);
  const supplier = fields.indexOf('supplierId');
  expect(supplier).toBeGreaterThanOrEqual(0);
  expect(fields.slice(supplier, supplier + 3)).toEqual(['supplierId', 'companyId', 'customerId']);
});
