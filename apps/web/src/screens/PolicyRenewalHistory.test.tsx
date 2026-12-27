import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { PolicyRenewalHistory } from './PolicyRenewalHistory';
import { RecordDetails } from './RecordDetails';

it('shows an empty table when the root policy has no renewals', () => {
  const policy: InsuranceRecord = {
    id: 'root',
    kind: 'policies',
    name: 'Original cover',
    reference: 'P-1',
  };
  const markup = renderToStaticMarkup(
    <PolicyRenewalHistory policy={policy} records={[policy]} onViewRecord={() => {}} />,
  );

  expect(markup).toContain('<table');
  expect(markup).toContain('no renewal history');
  expect(markup).not.toContain('Original cover');
});

it('shows the root and its renewals in descending effective date order', () => {
  const root: InsuranceRecord = {
    id: 'root',
    kind: 'policies',
    name: 'Original cover',
    reference: 'P-1',
    createdDate: '2024-01-01',
    effectiveDate: '2024-02-01',
    expiryDate: '2025-01-31',
  };
  const renewal: InsuranceRecord = {
    ...root,
    id: 'renewal',
    name: 'First renewal',
    reference: 'P-2',
    rootPolicyId: root.id,
    effectiveDate: '2025-02-01',
  };
  const latest: InsuranceRecord = {
    ...renewal,
    id: 'latest',
    name: 'Latest renewal',
    reference: 'P-3',
    effectiveDate: '2026-02-01',
  };
  const unrelated: InsuranceRecord = { ...root, id: 'other', name: 'Unrelated cover' };
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={renewal}
      records={[root, unrelated, latest, renewal]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  const details = markup.split('<dl class="q-surface detail-grid">')[1].split('</dl>')[0];
  expect(details).not.toContain('Root policy');
  expect(markup).toContain('<h3>Renewal History</h3>');
  const history = markup.split('<h3>Renewal History</h3>')[1].split('</section>')[0];
  expect([...history.matchAll(/<th scope="col">(.*?)<\/th>/g)].map((match) => match[1])).toEqual([
    'Name / reference',
    'Created',
    'Effective',
    'Expiry',
    'Status',
  ]);
  expect(history).toContain('Latest renewal');
  expect(history).toContain('First renewal');
  expect(history).toContain('Original cover');
  expect(history.indexOf('Latest renewal')).toBeLessThan(history.indexOf('First renewal'));
  expect(history.indexOf('First renewal')).toBeLessThan(history.indexOf('Original cover'));
  expect(history).not.toContain('Unrelated cover');
});
