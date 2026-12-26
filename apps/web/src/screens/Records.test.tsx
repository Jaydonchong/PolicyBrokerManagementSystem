import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { Records } from './Records';
import type { InsuranceRecord } from '../data/model';

const policy: InsuranceRecord = {
  id: 'root',
  kind: 'policies',
  name: 'Cargo cover',
  reference: 'POL-001',
  renewable: 'Renewable',
  expiryDate: '2026-12-18',
};

function policyRows(records: InsuranceRecord[]): string[] {
  const markup = renderToStaticMarkup(
    <Records kind="policies" records={records} onView={() => {}} />,
  );
  return markup.match(/<tr>.*?<\/tr>/g) ?? [];
}

it('shows a Renewable column for policies that have not expired', () => {
  const rows = policyRows([{ ...policy, expiryDate: '2026-12-17' }]);
  expect(rows[0]).toContain('>Renewable<span aria-hidden="true">');
  expect(rows[1]).toContain('>Renewable</span>');
});

it('shows Due for an expired renewable policy without a renewal', () => {
  const rows = policyRows([{ ...policy, expiryDate: '2026-12-16' }]);
  expect(rows[1]).toContain('>Due</span>');
});

it('shows Renewed when a policy in the same root starts after expiry', () => {
  const rows = policyRows([
    { ...policy, expiryDate: '2026-12-16' },
    {
      ...policy,
      id: 'child',
      reference: 'POL-001-01',
      rootPolicyId: policy.id,
      effectiveDate: '2026-12-17',
      expiryDate: '2027-12-16',
    },
  ]);
  expect(rows[1]).toContain('>Renewed</span>');
});

it('shows Renewed for a child when a later sibling shares the root', () => {
  const child = {
    ...policy,
    id: 'child',
    rootPolicyId: policy.id,
    expiryDate: '2026-12-16',
  };
  const sibling = {
    ...policy,
    id: 'sibling',
    rootPolicyId: policy.id,
    effectiveDate: '2026-12-17',
  };
  const rows = policyRows([child, sibling, policy]);
  expect(rows[1]).toContain('>Renewed</span>');
});

it('ignores unrelated policies and policies starting on or before expiry', () => {
  const expired = { ...policy, expiryDate: '2026-12-16' };
  const rows = policyRows([
    expired,
    { ...policy, id: 'unrelated', effectiveDate: '2026-12-17' },
    { ...policy, id: 'same-day', rootPolicyId: policy.id, effectiveDate: '2026-12-16' },
    { ...policy, id: 'earlier', rootPolicyId: policy.id, effectiveDate: '2026-12-15' },
  ]);
  expect(rows[1]).toContain('>Due</span>');
});

it('shows a dash for non-renewable policies even when a later policy shares the root', () => {
  const rows = policyRows([
    { ...policy, renewable: 'Non-renewable' },
    { ...policy, id: 'child', rootPolicyId: policy.id, effectiveDate: '2026-12-19' },
  ]);
  expect(rows[1]).toContain('<td>-</td>');
});

describe('Records list', () => {
  it('links policy names to their details pages', () => {
    const markup = renderToStaticMarkup(
      <Records
        kind="policies"
        records={[
          { id: 'policy-123', kind: 'policies', name: 'Marine policy', reference: 'REF-1' },
        ]}
        onView={() => {}}
      />,
    );

    expect(markup).toContain(
      '<a class="record-link" href="/policies/policy-123"><strong>Policy pending</strong><small class="cell-sub">REF-1</small></a>',
    );
  });
  it('shows customer address and contact details', () => {
    const markup = renderToStaticMarkup(
      <Records
        kind="customers"
        records={createSeedData().records}
        onNew={() => {}}
        onView={() => {}}
      />,
    );

    expect(markup).toContain('>Full address<span aria-hidden="true">');
    expect(markup).toContain('12 Port Klang Road, Selangor, 42000');
    expect(markup).toContain('>Main contact<span aria-hidden="true">');
    expect(markup).toContain('Aina Rahman');
    expect(markup).toContain('>State<span aria-hidden="true">');
    expect(markup).toContain('>Primary email<span aria-hidden="true">');
    expect(markup).toContain('aina@example.com');
  });

  it('shows policy issuing and effective dates', () => {
    const markup = renderToStaticMarkup(
      <Records
        kind="policies"
        records={createSeedData().records}
        onNew={() => {}}
        onView={() => {}}
      />,
    );

    expect(markup).toContain('>Issuing date<span aria-hidden="true">');
    expect(markup).toContain('<td>18/12/2025</td>');
    expect(markup).toContain('>Effective date<span aria-hidden="true">');
    expect(markup).toContain('<td>23/12/2025</td>');
  });

  it('shows the name of the user who created a quote', () => {
    const markup = renderToStaticMarkup(
      <Records
        kind="quotes"
        records={createSeedData().records}
        onNew={() => {}}
        onView={() => {}}
      />,
    );

    expect(markup).toContain('>Created by<span aria-hidden="true">');
    expect(markup).toContain('<span>Maya Tan</span>');
    expect(markup).toContain('<small>@mayatan</small>');
    expect(markup).not.toContain('<small>EMP-001</small>');
  });
});
