import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { PolicyEndorsementEntry } from './PolicyEndorsementWarning';

it('shows the changed policy field names alongside endorsement dates', () => {
  const markup = renderToStaticMarkup(
    <PolicyEndorsementEntry
      records={[
        { id: 'C-1', kind: 'customers', name: 'Original customer', reference: 'C-1' },
        { id: 'C-2', kind: 'customers', name: 'New customer', reference: 'C-2' },
      ]}
      endorsement={{
        id: 'en-1',
        kind: 'endorsements',
        name: 'Policy update',
        reference: 'EN-1',
        effectiveDate: '2027-01-10',
        createdDate: '2026-12-01',
        change: {
          policyNumber: { old: 'P-1', new: 'P-2' },
          customerId: { old: 'C-1', new: 'C-2' },
        },
      }}
    />,
  );
  expect(markup).toContain('<dt>Customer</dt>');
  expect(markup).toContain('Policy number');
  expect(markup).toContain('<del>Original customer</del>');
  expect(markup).toContain('<ins>New customer</ins>');
  expect(markup).toContain('<del>P-1</del>');
  expect(markup).toContain('<ins>P-2</ins>');
  expect(markup).toContain('→');
  expect(markup).toContain('<dt>Effective date</dt><dd>10/01/2027</dd>');
  expect(markup).toContain('<dt>Created date</dt><dd>01/12/2026</dd>');
});
