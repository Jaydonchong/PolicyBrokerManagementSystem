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
  return markup.match(/<tr(?:\s[^>]*)?>.*?<\/tr>/g) ?? [];
}

it('shows the Renewable icon and tooltip for renewable policies, including expired policies', () => {
  const rows = policyRows([{ ...policy, expiryDate: '2026-12-16' }]);
  expect(rows[1]).toContain('aria-label="Renewable" title="Renewable"');
  expect(rows[1]).toMatch(/<td style="text-align:center"><span class="policy-renewal-indicator"/);
  expect(rows[1]).toContain('class="policy-renewal-arrows"');
});

it('shows the Non-Renewable icon and tooltip for non-renewable policies', () => {
  const rows = policyRows([{ ...policy, renewable: 'Non-renewable' }]);
  expect(rows[1]).toContain('aria-label="Non-Renewable" title="Non-Renewable"');
  expect(rows[1]).toContain('M6 6l12 12M18 6 6 18');
});

it('shows Renewed when another policy in the same root has a later effective date', () => {
  const rows = policyRows([
    { ...policy, effectiveDate: '2026-12-01', expiryDate: '2026-12-31' },
    { ...policy, id: 'child', rootPolicyId: policy.id, effectiveDate: '2026-12-15' },
  ]);
  expect(rows[1]).toContain('aria-label="Renewed" title="Renewed"');
  expect(rows[1]).toContain('M5 12l5 5L19 7');
  expect(rows[2]).toContain('aria-label="Renewable"');
});

it('shows Renewed for a child when a later sibling shares the root', () => {
  const child = {
    ...policy,
    id: 'child',
    rootPolicyId: policy.id,
    effectiveDate: '2026-12-10',
  };
  const sibling = {
    ...policy,
    id: 'sibling',
    rootPolicyId: policy.id,
    effectiveDate: '2026-12-17',
  };
  const rows = policyRows([child, sibling, policy]);
  expect(rows[1]).toContain('aria-label="Renewed"');
});

it('ignores unrelated policies and policies with equal or earlier effective dates', () => {
  const rows = policyRows([
    { ...policy, effectiveDate: '2026-12-16' },
    { ...policy, id: 'unrelated', effectiveDate: '2026-12-17' },
    { ...policy, id: 'same-day', rootPolicyId: policy.id, effectiveDate: '2026-12-16' },
    { ...policy, id: 'earlier', rootPolicyId: policy.id, effectiveDate: '2026-12-15' },
  ]);
  expect(rows[1]).toContain('aria-label="Renewable"');
});

it('shows a dash when the renewable value is missing', () => {
  const rows = policyRows([{ ...policy, renewable: undefined }]);
  expect(rows[1]).toContain('<td style="text-align:center">-</td>');
});

describe('Records list', () => {
  it('marks resource rows as clickable', () => {
    const markup = renderToStaticMarkup(
      <Records kind="policies" records={[policy]} onView={() => {}} />,
    );

    expect(markup).toContain('<tr class="q-table-clickable-row">');
  });

  it('shows policy columns in lifecycle order without the root policy column', () => {
    const markup = renderToStaticMarkup(
      <Records kind="policies" records={[policy]} onView={() => {}} />,
    );
    const header = markup.match(/<thead>.*?<\/thead>/)?.[0] ?? '';
    expect(header).not.toContain('Root policy');
    expect([...header.matchAll(/class="q-table-sort">([^<]+)/g)].map((match) => match[1])).toEqual([
      'Name / reference',
      'Customer',
      'Company',
      'Supplier',
      'Class',
      'Renewable',
      'Issuing date',
      'Effective date',
      'Expiry',
      'Status',
    ]);
  });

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
    expect(markup).not.toContain('>Primary key');
    expect(markup).toContain(
      'style="min-width:28ch"><button type="button" class="q-table-sort">Name / reference',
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

    expect(markup).toContain('>Full address</button>');
    expect(markup).toContain('12 Port Klang Road, Selangor, 42000');
    expect(markup).toContain('>Main contact</button>');
    expect(markup).toContain('Aina Rahman');
    expect(markup).toContain('>State</button>');
    expect(markup).toContain('>Primary email</button>');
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

    expect(markup).toContain('>Issuing date</button>');
    expect(markup).toContain('<td data-tone="warning" style="text-align:right">18/12/2025</td>');
    expect(markup).toContain('>Effective date</button>');
    expect(markup).toContain('<td data-tone="success" style="text-align:right">23/12/2025</td>');
    expect(markup).toContain('<td data-tone="danger" style="text-align:right">22/12/2026</td>');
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

    expect(markup).toContain('>Created by</button>');
    expect(markup).toContain('<span>Maya Tan</span>');
    expect(markup).toContain('<small>@mayatan</small>');
    expect(markup).not.toContain('<small>EMP-001</small>');
  });
});
