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
    /<input[^>]*value="Marine"[^>]*disabled|<input[^>]*disabled[^>]*value="Marine"/,
  );
  expect(markup).toContain('Open calendar for Issuing date');
  expect(markup).toContain('Open calendar for Effective date');
  expect(markup).not.toContain('Open calendar for Cancellation date');
  expect(markup).toMatch(/<input[^>]*disabled[^>]*value="Effective"/);
  expect(markup).toContain('No policy changes recorded.');
});
