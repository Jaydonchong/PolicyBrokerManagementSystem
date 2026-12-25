import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { defaultOptionValues } from '../data/optionValues';
import { createSeedData } from '../data/seed';
import { RecordForm } from './RecordForm';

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

  expect(markup).toContain('<span>Marine</span>');
  expect(markup).toContain(
    'value="Selat Marine Logistics Sdn. Bhd. · 01JGFJJZ02HX85VCVRG7NNGKYS · CUST-001"',
  );
  expect(markup).toContain('value="Harborline Brokers Sdn. Bhd. · CO-001"');
  expect(markup).toContain('value="Meridian General Insurance · SUP-001"');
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

  expect(markup).toContain('<span>Marine</span>');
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
    expect(markup).toContain(`value="${company.name} · ${company.reference}"`);
    expect(markup).toContain(`value="${supplier.name} · ${supplier.reference}"`);
    expect(markup).toContain(`value="${user.name} · @${user.alias}"`);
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
    expect(markup).toContain('<strong>policy-42</strong>');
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
