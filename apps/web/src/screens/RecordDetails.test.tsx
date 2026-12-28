import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { entityKinds, type InsuranceRecord } from '../data/model';
import { RecordDetails } from './RecordDetails';

it('shows discount rates in the modifier column and calculated prices in the invoice table', () => {
  const invoice: InsuranceRecord = {
    id: 'invoice',
    kind: 'invoices',
    name: 'Cargo invoice',
    reference: 'INV-1',
    items: [
      {
        id: 'line',
        type: 'POLICY',
        referenceId: 'policy',
        description: '',
        quantity: 2,
        unitPrice: 100,
      },
      {
        id: 'flat',
        type: 'DISCOUNTS',
        referenceId: '',
        description: 'Flat',
        quantity: 1,
        unitPrice: 0,
        discountType: 'FLAT',
        discountValue: 10,
      },
      {
        id: 'rate',
        type: 'DISCOUNTS',
        referenceId: '',
        description: 'Rate',
        quantity: 1,
        unitPrice: 0,
        discountType: 'PERCENTAGE',
        discountValue: 5,
      },
    ],
  };
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={invoice}
      records={[invoice]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).toContain('5 %');
  expect(markup).toContain('10 MYR');
  expect(markup).toContain('-10.00');
  expect(markup).not.toContain('>Discount</');
});

it('shows a primary invoice icon button for eligible records', () => {
  const record: InsuranceRecord = { id: 'quote', kind: 'quotes', name: 'Cover', reference: 'QT-1' };
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={record}
      records={[record]}
      onEdit={() => {}}
      onCreateInvoice={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );

  expect(markup).toContain('aria-label="Create invoice"');
  expect(markup).toContain('data-tooltip="Create invoice"');
  expect(markup).toContain('class="q-button q-primary record-invoice-button"');
});

it('provides named delete and edit icon buttons with tooltips for each record type', () => {
  const { records } = createSeedData();
  for (const kind of entityKinds) {
    const record = records.find((item) => item.kind === kind)!;
    const markup = renderToStaticMarkup(
      <RecordDetails
        record={record}
        records={records}
        onEdit={() => {}}
        onDelete={() => {}}
        onBack={() => {}}
        onViewRecord={() => {}}
        onRemoveDocument={() => {}}
        onDownloadDocument={() => {}}
      />,
    );
    expect(markup).toContain(`aria-label="Delete ${record.name}"`);
    expect(markup).toContain('data-tooltip="Delete"');
    expect(markup).toContain(`aria-label="Edit ${record.name}"`);
    expect(markup).toContain('data-tooltip="Edit"');
  }
});

it('shows a secondary wrench button for creating policy endorsements', () => {
  const policy: InsuranceRecord = {
    id: 'policy',
    kind: 'policies',
    name: 'Cargo cover',
    reference: 'POL-1',
  };
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={policy}
      records={[policy]}
      onEdit={() => {}}
      onCreateEndorsement={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).toMatch(
    /<button class="q-button record-endorsement-button"[^>]*aria-label="Create endorsement"[^>]*data-tooltip="Create endorsement"><svg/,
  );
});

it('shows the renewable datatable icon in policy details', () => {
  const policy: InsuranceRecord = {
    id: 'policy',
    kind: 'policies',
    name: 'Cargo cover',
    reference: 'POL-1',
    renewable: 'Renewable',
  };
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={policy}
      records={[policy]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).toMatch(
    /<dt>Renewable<\/dt><dd><span class="policy-renewal-indicator"[^>]*aria-label="Renewable"[^>]*><span class="policy-renewal-arrows"/,
  );
});

it('shows Renew only for renewable policies', () => {
  const { records } = createSeedData();
  const policy = records.find((record) => record.kind === 'policies')!;
  const details = (renewable: string) =>
    renderToStaticMarkup(
      <RecordDetails
        record={{ ...policy, renewable }}
        records={records}
        onEdit={() => {}}
        onRenew={() => {}}
        onDelete={() => {}}
        onBack={() => {}}
        onViewRecord={() => {}}
        onRemoveDocument={() => {}}
        onDownloadDocument={() => {}}
      />,
    );

  expect(details('Renewable')).toContain('aria-label="Renew"');
  expect(details('Renewable')).toMatch(
    /<button[^>]*><span class="policy-renewal-arrows" aria-hidden="true"><\/span><span>Renew<\/span><\/button>/,
  );
  expect(details('Non-renewable')).not.toContain('aria-label="Renew"');
});

it('hides Renew when a later policy shares the policy root', () => {
  const policy: InsuranceRecord = {
    id: 'root',
    kind: 'policies',
    name: 'Cargo cover',
    reference: 'POL-1',
    renewable: 'Renewable',
    effectiveDate: '2026-01-01',
  };
  const renewal: InsuranceRecord = {
    ...policy,
    id: 'renewal',
    rootPolicyId: policy.id,
    effectiveDate: '2027-01-01',
  };
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={policy}
      records={[policy, renewal]}
      onEdit={() => {}}
      onRenew={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).not.toContain('aria-label="Renew"');
});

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
        onRemoveDocument={() => {}}
        onDownloadDocument={() => {}}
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

it('shows the old and new policy values on an endorsement', () => {
  const { records } = createSeedData();
  const endorsement = {
    id: 'endorsement',
    kind: 'endorsements',
    name: 'Name correction',
    reference: 'EN-1',
    status: 'Effective',
    change: { name: { old: 'Marine cover', new: 'Cargo cover' } },
  } as unknown as InsuranceRecord;
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={endorsement}
      records={records}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).toContain('Linked policy not found.');
  expect(markup).toContain('<del>Marine cover</del>');
  expect(markup).toContain('<ins>Cargo cover</ins>');
  expect(markup).toContain('Marine cover');
  expect(markup).toContain('Cargo cover');
});
