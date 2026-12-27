import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { EndorsementForm } from './EndorsementForm';

it('prefills the selected policy and disables fields outside the endorsement scope', () => {
  const data = createSeedData();
  const policy = data.records.find((record) => record.reference === 'VESSEL-055')!;
  const markup = renderToStaticMarkup(
    <EndorsementForm
      policy={policy}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );

  expect(markup).toContain('value="Marine hull cover"');
  expect(markup).toContain('value="MG-MAR-7001"');
  expect(markup).toMatch(
    /<input[^>]*value="VESSEL-055"[^>]*disabled|<input[^>]*disabled[^>]*value="VESSEL-055"/,
  );
  expect(markup).toMatch(
    /<button[^>]*disabled=""[^>]*><span class="q-value-chip [^"]*"><span class="q-value-chip-label">Marine<\/span>/,
  );
  expect(markup).toContain('Open calendar for Issued date');
  expect(markup).toContain('Open calendar for Effective date');
  expect(markup).toContain('Open calendar for Endorsement effective date');
  expect(markup).not.toContain('Open calendar for Cancellation date');
  expect(markup).toContain('Open calendar for Expiry date');
  expect(markup).toContain('No policy changes recorded.');
});

it('prefills an existing endorsement with its recorded previous and proposed values', () => {
  const data = createSeedData();
  const policy = {
    ...data.records.find((record) => record.kind === 'policies')!,
    name: 'New cover',
  };
  const endorsement = {
    id: 'e',
    kind: 'endorsements' as const,
    name: 'Name correction',
    reference: 'EN-1',
    policyId: policy.id,
    effectiveDate: '2026-12-20',
    change: { name: { old: 'Old cover', new: 'New cover' } },
  };
  const markup = renderToStaticMarkup(
    <EndorsementForm
      policy={policy}
      endorsement={endorsement}
      records={[policy, endorsement]}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );
  expect(markup).toContain('<del>Old cover</del>');
  expect(markup).toContain('value="New cover"');
  expect(markup).toContain('value="EN-1"');
});

it('starts a new endorsement with the current policy before upcoming changes', () => {
  const data = createSeedData();
  const policy = {
    id: 'p',
    kind: 'policies' as const,
    name: 'Future cover',
    reference: 'P-1',
  };
  const future = {
    id: 'e',
    kind: 'endorsements' as const,
    name: 'Future change',
    reference: 'E-1',
    policyId: 'p',
    effectiveDate: '2027-01-01',
    change: { name: { old: 'Current cover', new: 'Future cover' } },
  };
  const markup = renderToStaticMarkup(
    <EndorsementForm
      policy={policy}
      records={[policy, future]}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );
  expect(markup).toContain('value="Current cover"');
});
