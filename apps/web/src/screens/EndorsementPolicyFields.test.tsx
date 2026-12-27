import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { EndorsementForm } from './EndorsementForm';
import { PolicyChangeDiff } from './PolicyChangeDiff';

it('allows editing expiry and displays descriptions as text without a status field', () => {
  const data = createSeedData();
  const policy = data.records.find((record) => record.kind === 'policies')!;
  const markup = renderToStaticMarkup(
    <EndorsementForm
      policy={{ ...policy, description: 'Cargo cover', description2: 'Transit cover' }}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );

  expect(markup).toContain('Open calendar for Expiry date');
  expect(markup).not.toContain('>Status<');
  expect(markup).toMatch(/data-field="description"[^>]*>.*?<p[^>]*>Cargo cover<\/p>/);
  expect(markup).toMatch(/data-field="description2"[^>]*>.*?<p[^>]*>Transit cover<\/p>/);
});

it('shows expiry changes in the policy change summary', () => {
  const markup = renderToStaticMarkup(
    <PolicyChangeDiff changes={{ expiryDate: { old: '2026-12-01', new: '2027-12-01' } }} />,
  );
  expect(markup).toContain('Expiry date');
  expect(markup).toContain('01/12/2026');
  expect(markup).toContain('01/12/2027');
});
