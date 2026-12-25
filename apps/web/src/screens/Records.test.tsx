import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { Records } from './Records';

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

    expect(markup).toContain('<th scope="col">Full address</th>');
    expect(markup).toContain('12 Port Klang Road, Selangor, 42000');
    expect(markup).toContain('<th scope="col">Main contact</th>');
    expect(markup).toContain('Aina Rahman');
    expect(markup).toContain('<th scope="col">State</th>');
    expect(markup).toContain('<th scope="col">Primary email</th>');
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

    expect(markup).toContain('<th scope="col">Issuing date</th>');
    expect(markup).toContain('<td>18/12/2025</td>');
    expect(markup).toContain('<th scope="col">Effective date</th>');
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

    expect(markup).toContain('<th scope="col">Created by</th>');
    expect(markup).toContain('<span>Maya Tan</span>');
    expect(markup).toContain('<small>@mayatan</small>');
    expect(markup).not.toContain('<small>EMP-001</small>');
  });
});
