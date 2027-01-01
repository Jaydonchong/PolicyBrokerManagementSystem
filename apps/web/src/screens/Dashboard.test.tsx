import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { Dashboard } from './Dashboard';

describe('Policy dashboard', () => {
  it('shows dashboard navigation links without a collapse toggle', () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <Dashboard data={createSeedData()} />
      </MemoryRouter>,
    );
    const navigation = markup.match(/<nav[^>]*aria-label="Dashboard sections"[\s\S]*?<\/nav>/)?.[0];
    expect(navigation).toContain('href="/dashboard"');
    expect(navigation).toContain('href="/dashboard?section=quotes"');
    expect(navigation).not.toContain('<button');
  });

  it('shows daily issues and linked workload tables in the Policy view', () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <Dashboard data={createSeedData()} />
      </MemoryRouter>,
    );
    expect(markup).toContain('Policies issued by day');
    expect(markup).toContain('Expiry workload');
    expect(markup).toContain('Not issued 15 days after creation');
    expect(markup).toContain('Not issued 15 days after paid');
    expect(markup).toContain('type="number"');
    expect(markup).toContain('paidDateTo=');
    expect(markup).toContain('issued=false');
    expect(markup).toContain('createdDateFrom=2025-12-17');
    expect(markup).toContain('expiryDateFrom=');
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
    expect(markup).toContain('Unsecured Quote');
    expect(markup).toContain('/quotes?');
    expect(markup).toContain('Within the last 30 days');
    expect(markup).toContain('30 -60 days ago');
    expect(markup).toContain('More than 60 days');
    expect(markup).not.toContain('Quote status');
    expect(markup).not.toContain('>Status</th>');
    expect(markup).toContain('expiryDateFrom=');
  });
});

describe('Invoice dashboard', () => {
  it('shows 5,000-unit ticks and the collected amount above each bar', () => {
    const data = createSeedData();
    data.records = [
      {
        id: 'invoice',
        kind: 'invoices',
        name: 'Invoice',
        reference: 'INV-1',
        amount: 7500,
        payments: [
          {
            id: 'payment',
            reference: 'PAY-1',
            remarks: '',
            amount: 7500,
            paidBy: 'Customer',
            createdDate: '2026-12-15',
            createdBy: 'user',
          },
        ],
      },
    ];
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/dashboard?section=invoices']}>
        <Dashboard data={data} />
      </MemoryRouter>,
    );
    expect(markup).toContain('>5,000</text>');
    expect(markup).toContain('>10,000</text>');
    expect(markup).toContain('>RM 7,500</text>');
  });

  it('shows collection and invoice status charts with period controls', () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/dashboard?section=invoices']}>
        <Dashboard data={createSeedData()} />
      </MemoryRouter>,
    );
    expect(markup).toContain('Amount collected');
    expect(markup).toContain('Invoice status');
    expect(markup.match(/This quarter/g)).toHaveLength(2);
    expect(markup).toContain('Invoice expired');
    expect(markup).toContain('Invoice collected');
    expect(markup).toContain('Invoice outstanding');
  });

  it('shows the count and outstanding amount of issued unpaid invoices', () => {
    const data = createSeedData();
    const payment = {
      id: 'payment',
      reference: 'PAY-1',
      remarks: '',
      amount: 25,
      paidBy: 'Customer',
      createdDate: '2026-12-10',
      createdBy: 'user',
    };
    const invoice = {
      id: 'i1',
      kind: 'invoices' as const,
      name: 'Invoice',
      reference: 'I1',
      amount: 100,
    };
    data.records = [
      { ...invoice, payments: [payment] },
      { ...invoice, id: 'i2', amount: 50 },
      { ...invoice, id: 'expired', expiryDate: '2026-12-16' },
      { ...invoice, id: 'paid', payments: [{ ...payment, amount: 100 }] },
      { ...invoice, id: 'created', status: 'Created' },
      { ...invoice, id: 'cancelled', cancellationDate: '2026-12-10' },
    ];
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/dashboard?section=invoices']}>
        <Dashboard data={data} />
      </MemoryRouter>,
    );
    expect(markup).toContain(
      '<span>Unpaid invoices</span><strong>RM 125.00</strong><small>2 invoice outstanding</small>',
    );
    expect(markup).toContain(
      '<span>Payments made</span><strong>RM 125.00</strong><small>2 payments made</small>',
    );
  });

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
    expect(markup).toContain('expiryDateFrom=');
    expect(markup).toContain('More than 90 days');
  });
});
