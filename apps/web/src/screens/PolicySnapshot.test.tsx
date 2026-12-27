import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { RecordDetails } from './RecordDetails';

const policy: InsuranceRecord = {
  id: 'policy',
  kind: 'policies',
  name: 'Future cover',
  reference: 'POL-1',
  policyNumber: 'POL-NEXT',
};

const endorsements: InsuranceRecord[] = [
  {
    id: 'en-1',
    kind: 'endorsements',
    name: 'Cover update',
    reference: 'EN-1',
    policyId: policy.id,
    effectiveDate: '2026-12-18',
    createdDate: '2026-12-01',
    change: { name: { old: 'Current cover', new: 'Future cover' } },
  },
];

function details(records: InsuranceRecord[]) {
  return renderToStaticMarkup(
    <RecordDetails
      record={policy}
      records={[policy, ...records]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
}

it('shows the current policy name before a future endorsement takes effect', () => {
  expect(details(endorsements)).toContain('<h1>Current cover</h1>');
});

it('marks only fields affected by upcoming uncancelled endorsements', () => {
  const markup = details([
    ...endorsements,
    {
      id: 'cancelled',
      kind: 'endorsements',
      name: 'Cancelled number update',
      reference: 'EN-2',
      policyId: policy.id,
      effectiveDate: '2027-01-01',
      cancellationDate: '2026-12-10',
      change: { policyNumber: { old: 'POL-1', new: 'POL-2' } },
    },
  ]);
  expect(markup).toContain('aria-label="Upcoming endorsements for Name"');
  expect(markup).not.toContain('aria-label="Upcoming endorsements for Policy number"');
});
