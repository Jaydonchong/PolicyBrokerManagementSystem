import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { RecordDetails } from './RecordDetails';

const customer: InsuranceRecord = {
  id: 'customer-internal-id',
  kind: 'customers',
  name: 'Selat Marine',
  reference: 'CUST-001',
};

const user: InsuranceRecord = {
  id: 'user-internal-id',
  kind: 'users',
  name: 'Maya Tan',
  reference: 'EMP-001',
  alias: 'mayatan',
};

const quote: InsuranceRecord = {
  id: 'quote-internal-id',
  kind: 'quotes',
  name: 'Cargo cover',
  reference: 'QT-001',
  customerId: customer.id,
  createdDate: '2026-12-10',
  createdBy: user.id,
  securedDate: '2026-12-15',
  securedBy: user.id,
};

function renderQuote(record = quote) {
  return renderToStaticMarkup(
    <RecordDetails
      record={record}
      records={[quote, customer, user]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
}

it('shows the quote name and reference only in the heading', () => {
  const markup = renderQuote();
  const details = markup.split('<dl class="q-surface detail-grid">')[1].split('</dl>')[0];
  expect(markup).toContain('<span class="eyebrow">QT-001</span>');
  expect(markup).toContain('<h1>Cargo cover</h1>');
  expect(details).not.toContain('<dt>Name</dt>');
  expect(details).not.toContain('<dt>Quote number</dt>');
});

it('offers a copy button beside the quote reference', () => {
  const heading = renderQuote().split('<div class="screen-heading">')[1].split('<h1>')[0];
  expect(heading).toContain('aria-label="Copy reference ID"');
});

it('shows the quote status beside the back button and removes it from the details', () => {
  const markup = renderQuote();
  const backRow = markup.split('<div class="record-back-row">')[1].split('</div>')[0];
  const details = markup.split('<dl class="q-surface detail-grid">')[1].split('</dl>')[0];
  expect(backRow).toContain('← Quotes</button>');
  expect(backRow).toContain('<span class="q-status q-status-success">Secured</span>');
  expect(details).not.toContain('<dt>Status</dt>');
});

it('shows the customer name and reference without the internal ID', () => {
  const details = renderQuote().split('<dl class="q-surface detail-grid">')[1].split('</dl>')[0];
  expect(details).toContain('<span>Selat Marine</span><small>CUST-001</small>');
  expect(details).not.toContain('customer-internal-id');
});

it('shows each event under one heading with the user alias and date', () => {
  const details = renderQuote().split('<dl class="q-surface detail-grid">')[1].split('</dl>')[0];
  const boxes = details.split('</div>');
  const created = boxes.find((box) => box.includes('<dt>Created</dt>'));
  const secured = boxes.find((box) => box.includes('<dt>Secured</dt>'));
  expect(created).toContain('<span class="q-value-chip-label">@mayatan</span>');
  expect(created).toContain('<small>10/12/2026</small>');
  expect(secured).toContain('<span class="q-value-chip-label">@mayatan</span>');
  expect(secured).toContain('<small>15/12/2026</small>');
  expect(details).not.toContain('<dt>Created by</dt>');
  expect(details).not.toContain('<dt>Secured by</dt>');
});

it('shows the date when the responsible user is unavailable', () => {
  const details = renderQuote({ ...quote, securedBy: 'missing-user' })
    .split('<dl class="q-surface detail-grid">')[1]
    .split('</dl>')[0];
  expect(details).toContain('<dt>Secured</dt><dd>15/12/2026</dd>');
});
