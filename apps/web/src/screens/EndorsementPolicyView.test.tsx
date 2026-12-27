import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { RecordDetails } from './RecordDetails';
import { PolicyEndorsementView } from './PolicyEndorsementView';

it('shows the full policy with removed and added values on endorsement details', () => {
  const policy: InsuranceRecord = {
    id: 'p',
    kind: 'policies',
    name: 'Cargo cover',
    reference: 'P-1',
    policyNumber: 'NEW-1',
    insuranceClass: 'Marine',
    expiryDate: '2027-01-01',
  };
  const endorsement: InsuranceRecord = {
    id: 'e',
    kind: 'endorsements',
    name: 'Number correction',
    reference: 'E-1',
    policyId: 'p',
    effectiveDate: '2026-12-01',
    change: { policyNumber: { old: 'OLD-1', new: 'NEW-1' } },
  };
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={endorsement}
      records={[policy, endorsement]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).toContain('Policy information');
  expect(markup).toContain('Marine');
  expect(markup).toContain('<del>OLD-1</del>');
  expect(markup).toContain('<ins>NEW-1</ins>');
});

it('renders the policy view used in linked endorsement details', () => {
  const policy: InsuranceRecord = {
    id: 'p',
    kind: 'policies',
    name: 'Cargo cover',
    reference: 'P-1',
    insuranceClass: 'Marine',
  };
  const endorsement: InsuranceRecord = {
    id: 'e',
    kind: 'endorsements',
    name: 'Correction',
    reference: 'E-1',
    policyId: 'p',
    change: { policyNumber: { old: 'OLD-1', new: 'NEW-1' } },
  };
  const markup = renderToStaticMarkup(
    <PolicyEndorsementView
      policy={policy}
      endorsement={endorsement}
      records={[policy, endorsement]}
    />,
  );
  expect(markup).toContain('Marine');
  expect(markup).toContain('<del>OLD-1</del>');
  expect(markup).toContain('<ins>NEW-1</ins>');
});
