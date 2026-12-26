import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { LinkedResource, UserProfile } from './LinkedResource';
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
  it.each(['companies', 'suppliers'] as const)(
    'renders the reference ID on the %s chip',
    (kind) => {
      const record: InsuranceRecord = {
        id: 'resource-id',
        kind,
        name: 'Harborline',
        reference: 'REF-001',
      };
      const markup = renderToStaticMarkup(
        <LinkedResource id={record.id} kind={kind} records={[record]} onView={() => {}} />,
      );
      expect(markup).toContain(
        kind === 'companies' ? 'q-value-chip-solid' : 'q-value-chip-outline',
      );
      expect(markup).toContain('q-value-chip-dot');
      expect(markup).toContain('<span class="q-value-chip-label">REF-001</span>');
      expect(markup).not.toContain('>Harborline<');
    },
  );

  it('uses the company chip in the company records list', () => {
    const company: InsuranceRecord = {
      id: 'company-1',
      kind: 'companies',
      name: 'Harborline',
      reference: 'CO-001',
    };
    const markup = renderToStaticMarkup(
      <Records kind="companies" records={[company]} onView={() => {}} />,
    );
    expect(markup).toContain('q-value-chip-solid');
    expect(markup).not.toContain('<small class="cell-sub">CO-001</small>');
  });

  it('shows the reference, status, name and alias in the user profile without actions', () => {
    const markup = renderToStaticMarkup(
      <UserProfile
        record={{
          id: 'user-id',
          kind: 'users',
          name: 'Jaydon Chong',
          reference: 'EMP-002',
          alias: 'jaydonchong',
          status: 'Active',
        }}
      />,
    );
    expect(markup).toContain('EMP-002');
    expect(markup).toContain('q-status-success">Active');
    expect(markup).toContain('Jaydon Chong');
    expect(markup).toContain('@jaydonchong');
    expect(markup).not.toContain('View record');
    expect(markup).not.toContain('<button');
  });
  it('shows the user alias in a soft chip', () => {
    const user: InsuranceRecord = {
      id: 'user-id',
      kind: 'users',
      name: 'Maya Tan',
      reference: 'EMP-001',
      alias: 'mayatan',
      status: 'Active',
    };
    const markup = renderToStaticMarkup(
      <LinkedResource id={user.id} kind="users" records={[user]} onView={() => {}} />,
    );
    expect(markup).toContain('q-value-chip-soft');
    expect(markup).toContain('<span class="q-value-chip-label">@mayatan</span>');
    expect(markup).not.toContain('Maya Tan');
    expect(markup).not.toContain('user-id');
    expect(markup).not.toContain('EMP-001');
  });

  it('shows a clickable customer name and reference ID in policy details', () => {
    const markup = renderToStaticMarkup(
      <RecordDetails
        record={policy}
        records={[policy, customer]}
        onEdit={() => {}}
        onDelete={() => {}}
        onBack={() => {}}
        onViewRecord={() => {}}
        onRemoveDocument={() => {}}
        onDownloadDocument={() => {}}
      />,
    );

    expect(markup).toContain('<dt>Customer</dt><dd><button');
    expect(markup).toContain('Selat Marine');
    expect(markup).not.toContain('<strong>customer-1</strong>');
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
    expect(markup).not.toContain('>Root policy</button>');
  });
});
