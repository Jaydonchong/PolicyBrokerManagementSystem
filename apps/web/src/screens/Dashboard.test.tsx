import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { Dashboard } from './Dashboard';

describe('Policy dashboard', () => {
  it('shows daily issues and linked workload tables in the Policy view', () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <Dashboard data={createSeedData()} />
      </MemoryRouter>,
    );
    expect(markup).toContain('Policies issued by day');
    expect(markup).toContain('Expiry workload');
    expect(markup).toContain('Not issued 15 days after creation');
    expect(markup).toContain('issued=false');
    expect(markup).toContain('createdBefore=');
    expect(markup).toContain('expiryBefore=');
    expect(markup).not.toContain('q-banner-warning');
  });
});

describe('Quotes dashboard', () => {
  it('shows quote metrics and a linked workload in the Quotes section', () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/dashboard?section=quotes']}>
        <Dashboard data={createSeedData()} />
      </MemoryRouter>,
    );
    expect(markup).toContain('Quote workload');
    expect(markup).toContain('/quotes?');
    expect(markup).toContain('activityDateFrom=');
  });
});

describe('Invoice dashboard', () => {
  it('shows paid and created metrics with a linked unpaid workload', () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/dashboard?section=invoices']}>
        <Dashboard data={createSeedData()} />
      </MemoryRouter>,
    );
    expect(markup).toContain('Unpaid invoices');
    expect(markup).toContain('/invoices?');
    expect(markup).toContain('paidDateFrom=');
    expect(markup).toContain('issuingDateTo=');
    expect(markup).toContain('More than 90 days');
  });
});
