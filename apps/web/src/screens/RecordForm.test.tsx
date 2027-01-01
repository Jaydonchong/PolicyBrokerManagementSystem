import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { defaultOptionValues } from '../data/optionValues';
import { createSeedData } from '../data/seed';
import { RecordForm } from './RecordForm';

it.each(['customers', 'companies', 'suppliers'] as const)(
  'limits the %s reference ID input to 12 characters',
  (kind) => {
    const data = createSeedData();
    const markup = renderToStaticMarkup(
      <RecordForm
        kind={kind}
        records={data.records}
        optionValues={data.optionValues}
        onSave={() => {}}
        onCancel={() => {}}
        embedded
      />,
    );
    expect(markup).toMatch(/<input[^>]*maxLength="12"/i);
  },
);

it('offers a preset chip color when creating a company', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="companies"
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );
  expect(markup).toContain('aria-label="Chip color"');
  expect(markup).toContain('q-value-chip-blue q-color-solid');
  expect(markup).toMatch(
    /class="directory-name-field"><button[^>]*aria-label="Chip color"[^>]*>.*?<\/button><input/,
  );
});

it('groups related fields and uses three description rows when creating a policy', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );
  const labels = Array.from(markup.matchAll(/<label[^>]*>([^<]+)<\/label>/g), (match) => match[1]);
  expect(
    labels.filter((label) =>
      /^(Customer|Agency|Insurance class|Effective date|Expiry date) \*$/.test(label),
    ),
  ).toEqual(['Insurance class *', 'Agency *', 'Customer *', 'Effective date *', 'Expiry date *']);
  expect(markup).toContain('<textarea rows="3"');
  expect(markup).toContain('Issued date');
  expect(markup).not.toContain('Cancellation date');
});

it('places Insurer and Agency together when creating a policy', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );
  const labels = Array.from(markup.matchAll(/<label[^>]*>([^<]+)<\/label>/g), (match) => match[1]);
  const supplierIndex = labels.indexOf('Insurer *');
  expect(supplierIndex).toBeGreaterThanOrEqual(0);
  expect(labels[supplierIndex + 1]).toBe('Agency *');
});

it('offers inline customer creation on a policy form', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );
  expect(markup).toContain('aria-label="Create customer"');
});

describe('record form options', () => {
  it('does not show a follow-up field on quotes', () => {
    const data = createSeedData();
    const markup = renderToStaticMarkup(
      createElement(RecordForm, {
        kind: 'quotes',
        records: data.records,
        optionValues: data.optionValues,
        onSave: () => {},
        onCancel: () => {},
      }),
    );
    expect(markup).not.toContain('Follow-up');
  });

  it('displays an existing insurance class after the option is removed', () => {
    const data = createSeedData();
    const record = data.records.find((item) => item.kind === 'policies')!;
    data.optionValues.insuranceClass = ['Motor'];
    const markup = renderToStaticMarkup(
      createElement(RecordForm, {
        kind: 'policies',
        record: { ...record, insuranceClass: 'Marine' },
        records: data.records,
        optionValues: data.optionValues,
        onSave: () => {},
        onCancel: () => {},
      }),
    );
    expect(markup).toContain('>Marine<');
  });
});

it('renders an embedded record form without a second heading or surface', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    createElement(RecordForm, {
      kind: 'policies',
      records: data.records,
      optionValues: data.optionValues,
      onSave: () => {},
      onCancel: () => {},
      embedded: true,
    }),
  );

  expect(markup).not.toContain('New policy');
  expect(markup).not.toContain('q-surface');
  expect(markup).toContain('type="submit"');
});

const policy: InsuranceRecord = {
  id: 'policy-42',
  kind: 'policies',
  name: 'Marine Cargo',
  reference: 'POL-042',
  status: 'Active',
};

it('starts a renewal with the parent as root and the next reference', () => {
  const parent = { ...policy, reference: 'MARINE', expiryDate: '2026-12-31' };
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      renewalOf={parent}
      records={[parent]}
      optionValues={defaultOptionValues()}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );

  expect(markup).toContain('value="MARINE-01"');
  expect(markup).toContain('value="Marine Cargo · policy-42 · MARINE"');
});

it('keeps the root and increments a two-digit renewal suffix', () => {
  const parent = { ...policy, id: 'policy-43', reference: 'MARINE-09', rootPolicyId: policy.id };
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      renewalOf={parent}
      records={[policy, parent]}
      optionValues={defaultOptionValues()}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );

  expect(markup).toContain('value="MARINE-10"');
  expect(markup).toContain('value="Marine Cargo · policy-42 · POL-042"');
});

it('appends a renewal suffix when a child reference has no two-digit suffix', () => {
  const parent = { ...policy, id: 'policy-43', reference: 'VESSEL-021', rootPolicyId: policy.id };
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      renewalOf={parent}
      records={[policy, parent]}
      optionValues={defaultOptionValues()}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );

  expect(markup).toContain('value="VESSEL-021-01"');
});

it('sets the renewal effective date to the day after expiry', () => {
  const parent = { ...policy, expiryDate: '2026-12-31' };
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      renewalOf={parent}
      records={[parent]}
      optionValues={defaultOptionValues()}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );

  expect(markup).toContain('value="01/01/2027"');
});

it('inherits the insurance class, customer, company and supplier for a renewal', () => {
  const data = createSeedData();
  const parent = data.records.find((record) => record.reference === 'VESSEL-014')!;
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      renewalOf={parent}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );

  expect(markup).toContain('<span class="q-value-chip-label">Marine</span>');
  expect(markup).toContain(
    'value="Selat Marine Logistics Sdn. Bhd. · 01JGFJJZ02HX85VCVRG7NNGKYS · CUST-001"',
  );
  expect(markup).toContain(
    '<span class="q-value-chip-label">Harborline</span></span><span class="directory-selection-name">Harborline Brokers Sdn. Bhd.</span>',
  );
  expect(markup).toContain(
    '<span class="q-value-chip-label">MeridianGI</span></span><span class="directory-selection-name">Meridian General Insurance</span>',
  );
});

it('shows the inherited insurance class after its option is removed', () => {
  const data = createSeedData();
  const parent = data.records.find((record) => record.reference === 'VESSEL-014')!;
  data.optionValues.insuranceClass = ['Car'];
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      renewalOf={parent}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );

  expect(markup).toContain('<span class="q-value-chip-label">Marine</span>');
});

describe('invoice items', () => {
  it('disables a second percentage discount while allowing flat discounts', () => {
    const data = createSeedData();
    const markup = renderToStaticMarkup(
      <RecordForm
        kind="invoices"
        record={{
          id: 'invoice-1',
          kind: 'invoices',
          name: 'Cargo invoice',
          reference: 'INV-001',
          items: [
            {
              id: 'one',
              type: 'DISCOUNTS',
              referenceId: '',
              description: '',
              quantity: 1,
              unitPrice: 0,
              discountType: 'PERCENTAGE',
              discountValue: 5,
            },
            {
              id: 'two',
              type: 'DISCOUNTS',
              referenceId: '',
              description: '',
              quantity: 1,
              unitPrice: 0,
              discountType: 'FLAT',
              discountValue: 10,
            },
          ],
        }}
        records={[policy]}
        optionValues={data.optionValues}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(markup).toContain(
      '<select aria-label="Discount type for item 2"><option selected="">FLAT</option><option disabled="">PERCENTAGE</option></select>',
    );
    expect(markup).toContain('aria-label="Discount rules"');
  });

  it('applies percentage modifiers and discounts to invoice totals', () => {
    const data = createSeedData();
    const markup = renderToStaticMarkup(
      <RecordForm
        kind="invoices"
        record={{
          id: 'invoice-1',
          kind: 'invoices',
          name: 'Cargo invoice',
          reference: 'INV-001',
          items: [
            {
              id: 'one',
              type: 'POLICY',
              referenceId: policy.id,
              description: '',
              quantity: 2,
              unitPrice: 100,
              modifierType: 'PERCENTAGE',
              modifierValue: 10,
            },
            {
              id: 'two',
              type: 'DISCOUNTS',
              referenceId: '',
              description: '',
              quantity: 1,
              unitPrice: 0,
              discountType: 'PERCENTAGE',
              discountValue: 5,
            },
          ],
        }}
        records={[policy]}
        optionValues={data.optionValues}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(markup).toContain('<strong>MYR 209.00</strong>');
  });

  it('shows a modifier value type and nominal value below remarks', () => {
    const data = createSeedData();
    const markup = renderToStaticMarkup(
      <RecordForm
        kind="invoices"
        record={{
          id: 'invoice-1',
          kind: 'invoices',
          name: 'Cargo invoice',
          reference: 'INV-001',
          items: [
            {
              id: 'one',
              type: 'POLICY',
              referenceId: policy.id,
              description: '',
              quantity: 1,
              unitPrice: 0,
            },
          ],
        }}
        records={[policy]}
        optionValues={data.optionValues}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(markup).toContain('aria-label="Modifier type for item 1"');
    expect(markup).toContain('aria-label="Modifier value for item 1"');
    expect(markup).toContain('>PERCENTAGE</option>');
  });

  it('does not offer Renewal as an invoice item type', () => {
    const data = createSeedData();
    const markup = renderToStaticMarkup(
      <RecordForm
        kind="invoices"
        record={{
          id: 'invoice-1',
          kind: 'invoices',
          name: 'Cargo invoice',
          reference: 'INV-001',
          items: [
            {
              id: 'one',
              type: 'POLICY',
              referenceId: policy.id,
              description: '',
              quantity: 1,
              unitPrice: 0,
            },
          ],
        }}
        records={[policy]}
        optionValues={data.optionValues}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(markup).not.toContain('>RENEWAL</option>');
  });

  it('shows the existing item description as remarks', () => {
    const data = createSeedData();
    const markup = renderToStaticMarkup(
      <RecordForm
        kind="invoices"
        record={{
          id: 'invoice-1',
          kind: 'invoices',
          name: 'Cargo invoice',
          reference: 'INV-001',
          items: [
            {
              id: 'one',
              type: 'POLICY',
              referenceId: policy.id,
              description: 'Annual renewal premium',
              quantity: 1,
              unitPrice: 1800,
            },
          ],
        }}
        records={[policy]}
        optionValues={data.optionValues}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );

    expect(markup).toContain(
      'aria-label="Remarks for item 1" placeholder="Remarks" value="Annual renewal premium"',
    );
  });

  it('totals completed invoice items and excludes an unlinked ghost row', () => {
    const data = createSeedData();
    const markup = renderToStaticMarkup(
      <RecordForm
        kind="invoices"
        record={{
          id: 'invoice-1',
          kind: 'invoices',
          name: 'Cargo invoice',
          reference: 'INV-001',
          items: [
            {
              id: 'one',
              type: 'POLICY',
              referenceId: policy.id,
              description: '',
              quantity: 2,
              unitPrice: 1800,
            },
            {
              id: 'two',
              type: 'QUOTE',
              referenceId: '',
              description: '',
              quantity: 1,
              unitPrice: 500,
            },
          ],
        }}
        records={[policy]}
        optionValues={data.optionValues}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );

    expect(markup).toContain('<strong>MYR 3,600.00</strong>');
    expect(markup).toContain('class="invoice-item invoice-ghost"');
  });

  it('shows invoice items in the approved column order', () => {
    const data = createSeedData();
    const markup = renderToStaticMarkup(
      <RecordForm
        kind="invoices"
        records={data.records}
        optionValues={data.optionValues}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );

    const headings = Array.from(
      markup.matchAll(/<th scope="col"[^>]*>(.*?)<\/th>/g),
      (match) => match[1],
    );
    expect(headings).toEqual(['No.', 'Type', 'Item', 'Quantity', 'Unit (MYR)']);
  });

  it('shows the linked record name, ID and reference in separate invoice rows', () => {
    const data = createSeedData();
    const markup = renderToStaticMarkup(
      <RecordForm
        kind="invoices"
        record={{
          id: 'invoice-1',
          kind: 'invoices',
          name: 'Cargo invoice',
          reference: 'INV-001',
          items: [
            {
              id: 'item-1',
              type: 'POLICY',
              referenceId: policy.id,
              description: '',
              quantity: 1,
              unitPrice: 0,
            },
          ],
        }}
        records={[policy]}
        optionValues={data.optionValues}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );

    expect(markup).toContain(
      '<strong>Marine Cargo</strong><small class="q-resource-id">policy-42</small><small>POL-042</small>',
    );
  });
});

describe('record relationship selectors', () => {
  it('shows company and supplier references and user aliases in selected relationships', () => {
    const data = createSeedData();
    const quote = data.records.find((record) => record.kind === 'quotes')!;
    const company = data.records.find((record) => record.kind === 'companies')!;
    const supplier = data.records.find((record) => record.kind === 'suppliers')!;
    const user = data.records.find((record) => record.kind === 'users')!;
    const markup = renderToStaticMarkup(
      createElement(RecordForm, {
        kind: 'quotes',
        record: { ...quote, companyId: company.id, supplierId: supplier.id, createdBy: user.id },
        records: data.records,
        optionValues: data.optionValues,
        onSave: () => {},
        onCancel: () => {},
      }),
    );
    for (const record of [company, supplier]) {
      expect(markup).toContain(
        `<span class="q-value-chip-label">${record.reference}</span></span><span class="directory-selection-name">${record.name}</span>`,
      );
    }
    expect(markup).toContain(`<strong>${user.name}</strong><small>@${user.alias}</small>`);
    expect(markup).not.toContain(
      `<strong>${user.name}</strong><small class="q-resource-id">${user.id}</small>`,
    );
  });

  it('shows the selected root policy name, ID and reference ID in a searchable input', () => {
    const record: InsuranceRecord = {
      ...policy,
      id: 'policy-43',
      rootPolicyId: policy.id,
    };
    const markup = renderToStaticMarkup(
      <RecordForm
        kind="policies"
        record={record}
        records={[policy, record]}
        optionValues={defaultOptionValues()}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );

    expect(markup).toContain('value="Marine Cargo · policy-42 · POL-042"');
    expect(markup).toContain(
      '<strong>Marine Cargo</strong><small class="q-resource-id">policy-42</small><small>POL-042</small>',
    );
  });

  it('shows the selected endorsement policy without an empty reference ID', () => {
    const record: InsuranceRecord = {
      id: 'endorsement-1',
      kind: 'endorsements',
      name: 'Cargo endorsement',
      reference: 'END-001',
      status: 'Effective',
      policyId: policy.id,
    };
    const markup = renderToStaticMarkup(
      <RecordForm
        kind="endorsements"
        record={record}
        records={[{ ...policy, reference: '' }]}
        optionValues={defaultOptionValues()}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );

    expect(markup).toContain('value="Marine Cargo · policy-42"');
  });

  it('shows the selected invoice linked record name, ID and reference ID', () => {
    const record: InsuranceRecord = {
      id: 'invoice-1',
      kind: 'invoices',
      name: 'Cargo invoice',
      reference: 'INV-001',
      status: 'Draft',
      items: [
        {
          id: 'item-1',
          type: 'POLICY',
          referenceId: policy.id,
          description: '',
          quantity: 1,
          unitPrice: 0,
        },
      ],
    };
    const markup = renderToStaticMarkup(
      <RecordForm
        kind="invoices"
        record={record}
        records={[policy]}
        optionValues={defaultOptionValues()}
        onSave={() => {}}
        onCancel={() => {}}
      />,
    );

    expect(markup).toContain('value="Marine Cargo · policy-42 · POL-042"');
  });
});

it('shows Agency and Insurer on the policy edit form', () => {
  const data = createSeedData();
  const record = data.records.find((item) => item.kind === 'policies')!;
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
  expect(markup).toContain('>Agency *</label>');
  expect(markup).toContain('>Insurer *</label>');
});
