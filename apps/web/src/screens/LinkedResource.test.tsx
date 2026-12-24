import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { RecordDetails } from './RecordDetails';
import { Records } from './Records';

const customer: InsuranceRecord = {
  id: 'customer-1',
  kind: 'customers',
  name: 'Selat Marine',
  reference: 'CUST-001',
  status: 'Active',
};

const policy: InsuranceRecord = {
  id: 'policy-1',
  kind: 'policies',
  name: 'Cargo cover',
  reference: 'POL-001',
  status: 'Active',
  customerId: customer.id,
};

describe('linked resources', () => {
  it('shows a clickable customer name, ID and reference ID in policy details', () => {
    const markup = renderToStaticMarkup(
      <RecordDetails
        record={policy}
        records={[policy, customer]}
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

    expect(markup).toContain('<dt>Customer</dt><dd><button');
    expect(markup).toContain('Selat Marine');
    expect(markup).toContain('<strong>customer-1</strong>');
    expect(markup).toContain('<small>CUST-001</small>');
    expect(markup).not.toContain('Reference ID:');
  });

  it('shows clickable resource identifiers in list relationship cells', () => {
    const markup = renderToStaticMarkup(
      <Records kind="policies" records={[policy, customer]} onNew={() => {}} onView={() => {}} />,
    );

    expect(markup).toContain(
      '<td><button class="linked-resource" type="button"><span>Selat Marine</span>',
    );
    expect(markup).toContain('<strong>customer-1</strong>');
    expect(markup).toContain('<small>CUST-001</small>');
    expect(markup).toContain('<th scope="col">Root policy</th>');
  });
});
