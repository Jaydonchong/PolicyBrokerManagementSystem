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

it('shows the total of all payments in the invoice table', () => {
  const invoice: InsuranceRecord = {
    id: 'invoice',
    kind: 'invoices',
    name: 'Cargo invoice',
    reference: 'INV-1',
    amount: 100,
    payments: [
      {
        id: 'p1',
        reference: 'PAY-1',
        amount: 25.1,
        paidBy: 'Customer',
        remarks: '',
        createdDate: '2026-12-01',
        createdBy: 'user',
      },
      {
        id: 'p2',
        reference: 'PAY-2',
        amount: 14.9,
        paidBy: 'Customer',
        remarks: '',
        createdDate: '2026-12-02',
        createdBy: 'user',
      },
    ],
  };
  const markup = renderToStaticMarkup(
    <Records kind="invoices" records={[invoice]} onView={() => {}} />,
  );
  expect(markup).toContain('>Paid (MYR)</button>');
  expect(markup).toContain('>40.00</td>');
});

it('names the Renewable icon for renewable policies, including expired policies', () => {
  const rows = policyRows([{ ...policy, expiryDate: '2026-12-16' }]);
  expect(rows[1]).toContain('aria-label="Renewable" tabindex="0"');
  expect(rows[1]).toMatch(/<td style="text-align:center"><span class="policy-renewal-indicator"/);
  expect(rows[1]).toContain('class="policy-renewal-arrows"');
});

it('names the Non-Renewable icon for non-renewable policies', () => {
  const rows = policyRows([{ ...policy, renewable: 'Non-renewable' }]);
  expect(rows[1]).toContain('aria-label="Non-Renewable" tabindex="0"');
  expect(rows[1]).toContain('M6 6l12 12M18 6 6 18');
});

it('shows Renewed when another policy in the same root has a later effective date', () => {
  const rows = policyRows([
    { ...policy, effectiveDate: '2026-12-01', expiryDate: '2026-12-31' },
    { ...policy, id: 'child', rootPolicyId: policy.id, effectiveDate: '2026-12-15' },
  ]);
  expect(rows[1]).toContain('aria-label="Renewed" tabindex="0"');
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
  it.each([
    'users',
    'customers',
    'companies',
    'suppliers',
    'policies',
    'quotes',
    'invoices',
    'endorsements',
  ] as const)('shows creation date and creator for %s', (kind) => {
    const user: InsuranceRecord = {
      id: 'user-1',
      kind: 'users',
      name: 'Maya Tan',
      alias: 'mayatan',
      reference: 'EMP-001',
    };
    const record: InsuranceRecord = {
      id: 'record-1',
      kind,
      name: 'Example',
      reference: 'REF-001',
      createdDate: '2026-12-01',
      createdBy: user.id,
    };
    const markup = renderToStaticMarkup(
      <Records kind={kind} records={[record, user]} onView={() => {}} />,
    );
    const header = markup.match(/<thead>.*?<\/thead>/)?.[0] ?? '';
    expect(header).toContain('>Created</button>');
    expect(header).not.toContain('>Created date</button>');
    expect(header).not.toContain('>Created by</button>');
    const cell = markup.match(/<td[^>]*><span class="linked-user">.*?<\/td>/)?.[0] ?? '';
    expect(cell).toContain('<span class="q-value-chip-label">@mayatan</span>');
    expect(cell).toContain('<small>01/12/2026</small>');
  });

  it.each(['customers', 'companies', 'suppliers'] as const)(
    'separates name and reference ID columns for %s',
    (kind) => {
      const markup = renderToStaticMarkup(
        <Records
          kind={kind}
          records={[{ id: 'record-1', kind, name: 'Harborline', reference: 'REF-001' }]}
          onView={() => {}}
        />,
      );
      const header = markup.match(/<thead>.*?<\/thead>/)?.[0] ?? '';
      expect(
        [...header.matchAll(/class="q-table-sort">([^<]+)/g)].slice(0, 2).map((match) => match[1]),
      ).toEqual(['Name', 'Reference ID']);
      expect(markup).toContain('>Harborline</strong>');
      expect(markup).toContain('REF-001');
    },
  );

  it.each(['customers', 'companies', 'suppliers'] as const)(
    'reserves width for the %s reference ID column',
    (kind) => {
      const markup = renderToStaticMarkup(
        <Records
          kind={kind}
          records={[{ id: 'record-1', kind, name: 'Example', reference: 'ABCDEFGHIJKL' }]}
          onView={() => {}}
        />,
      );
      expect(markup).toContain('class="q-table-sort">Reference ID');
      if (kind === 'customers') {
        expect(markup).toContain('style="min-width:12rem"');
      } else {
        expect(markup).toContain('<col style="width:calc(12ch + 3.5rem)"/>');
        expect(markup).toContain('class="q-table q-table-fixed"');
      }
    },
  );

  it('fixes company and supplier relationship widths while retaining the customer width', () => {
    const markup = renderToStaticMarkup(
      <Records kind="policies" records={[policy]} onView={() => {}} />,
    );
    expect(markup).toContain(
      'style="min-width:max(28ch, 12rem)"><button type="button" class="q-table-sort">Customer',
    );
    for (const label of ['Company', 'Supplier']) {
      expect(markup).toContain(`class="q-table-sort">${label}`);
    }
    expect(markup.match(/<col style="width:calc\(12ch \+ 3.5rem\)"\/>/g)).toHaveLength(2);
  });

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
      'Issued date',
      'Effective date',
      'Expiry',
      'Created',
      'Cancelled',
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

    expect(markup).toContain('>Issued date</button>');
    expect(markup).toContain('<td data-tone="warning" style="text-align:right">18/12/2025</td>');
    expect(markup).toContain('>Effective date</button>');
    expect(markup).toContain('<td data-tone="success" style="text-align:right">23/12/2025</td>');
    expect(markup).toContain('<td data-tone="danger" style="text-align:right">22/12/2026</td>');
  });

  it('shows the alias of the user who created a quote', () => {
    const markup = renderToStaticMarkup(
      <Records
        kind="quotes"
        records={createSeedData().records}
        onNew={() => {}}
        onView={() => {}}
      />,
    );

    expect(markup).toContain('>Created</button>');
    expect(markup).toContain('<span class="q-value-chip-label">@mayatan</span>');
    expect(markup).not.toContain('<small>EMP-001</small>');
  });

  it('pairs the securing user and date in the quote table', () => {
    const user: InsuranceRecord = {
      id: 'user-1',
      kind: 'users',
      name: 'Maya Tan',
      reference: 'EMP-001',
      alias: 'mayatan',
    };
    const quote: InsuranceRecord = {
      id: 'quote-1',
      kind: 'quotes',
      name: 'Example',
      reference: 'QT-001',
      securedBy: user.id,
      securedDate: '2026-12-02',
      createdDate: '2026-12-01',
    };
    const markup = renderToStaticMarkup(
      <Records kind="quotes" records={[quote, user]} onView={() => {}} />,
    );
    const header = markup.match(/<thead>.*?<\/thead>/)?.[0] ?? '';
    const cells = [...markup.matchAll(/<td[^>]*><span class="linked-user">.*?<\/td>/g)].map(
      (match) => match[0],
    );
    expect(header).toContain('>Secured</button>');
    expect(header).not.toContain('>Secured by</button>');
    expect(
      cells.some((cell) => cell.includes('@mayatan') && cell.includes('<small>02/12/2026</small>')),
    ).toBe(true);
    expect(
      cells.some((cell) => cell.includes('—') && cell.includes('<small>01/12/2026</small>')),
    ).toBe(true);
  });

  it.each(['policies', 'quotes', 'invoices'] as const)(
    'pairs the cancelling user and date in the %s table',
    (kind) => {
      const user = {
        id: 'user-1',
        kind: 'users' as const,
        name: 'Maya Tan',
        reference: 'EMP-001',
        alias: 'mayatan',
      };
      const record = {
        id: 'record-1',
        kind,
        name: 'Example',
        reference: 'REF-001',
        cancelledBy: user.id,
        cancellationDate: '2026-12-02',
      };
      const markup = renderToStaticMarkup(
        <Records kind={kind} records={[record, user]} onView={() => {}} />,
      );
      const header = markup.match(/<thead>.*?<\/thead>/)?.[0] ?? '';
      const cells = [...markup.matchAll(/<td[^>]*><span class="linked-user">.*?<\/td>/g)].map(
        (match) => match[0],
      );
      expect(header).toContain('>Cancelled</button>');
      expect(
        cells.some(
          (cell) => cell.includes('@mayatan') && cell.includes('<small>02/12/2026</small>'),
        ),
      ).toBe(true);
    },
  );
});
