import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import type { InsuranceRecord } from '../data/model';
import { RecordDetails } from './RecordDetails';
import { PolicyEndorsements } from './PolicyEndorsements';

describe('Policy endorsements', () => {
  it('lists only linked endorsements in descending effective date order', () => {
    const { records } = createSeedData();
    const policy = records.find((record) => record.reference === 'VESSEL-055')!;
    const endorsements: InsuranceRecord[] = [
      {
        id: 'old',
        kind: 'endorsements',
        name: 'Older change',
        reference: 'EN-OLD',
        status: 'Effective',
        policyId: policy.id,
        effectiveDate: '2026-02-01',
      },
      {
        id: 'other',
        kind: 'endorsements',
        name: 'Unrelated change',
        reference: 'EN-OTHER',
        status: 'Effective',
        policyId: records.find((record) => record.reference === 'VESSEL-021')!.id,
        effectiveDate: '2026-12-20',
      },
      {
        id: 'new',
        kind: 'endorsements',
        name: 'Newer change',
        reference: 'EN-NEW',
        status: 'Effective',
        policyId: policy.id,
        effectiveDate: '2026-11-01',
      },
    ];
    const markup = renderToStaticMarkup(
      <RecordDetails
        record={policy}
        records={[policy, ...endorsements]}
        onEdit={() => {}}
        onCreateEndorsement={() => {}}
        onDelete={() => {}}
        onBack={() => {}}
        onViewRecord={() => {}}
        onRemoveDocument={() => {}}
        onDownloadDocument={() => {}}
      />,
    );

    expect(markup).toContain('Endorsements');
    expect(markup).toContain('Create endorsement');
    expect(markup).toContain('<table');
    expect(markup).not.toContain('Unrelated change');
    expect(markup).toContain('Newer change');
    expect(markup).toContain('Older change');
    expect(markup.indexOf('Newer change')).toBeLessThan(markup.indexOf('Older change'));
    expect(markup).toContain('01/11/2026');
  });
});

it('starts endorsement changes collapsed behind a named control in the first column', () => {
  const endorsement: InsuranceRecord = {
    id: 'endorsement',
    kind: 'endorsements',
    name: 'Cargo limit update',
    reference: 'END-1',
    policyId: 'policy',
    change: { policyNumber: { old: 'POL-1', new: 'POL-2' } },
  };
  const markup = renderToStaticMarkup(
    <PolicyEndorsements policyId="policy" records={[endorsement]} onViewRecord={() => {}} />,
  );

  expect(markup).toMatch(/<thead><tr><th[^>]*aria-label="Endorsement changes"/);
  expect(markup).toContain('aria-label="Show changes for Cargo limit update"');
  expect(markup).toContain('aria-expanded="false"');
  expect(markup).toContain('class="q-table-detail-caret"');
  expect(markup).toContain('https://www.flaticon.com/free-icon/arrow-down_9053032');
});
