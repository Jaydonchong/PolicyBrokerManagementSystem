import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { RecordDetails } from './RecordDetails';

it('shows compact policy linked tables with row actions available without an Actions column', () => {
  const policy: InsuranceRecord = {
    id: 'policy',
    kind: 'policies',
    name: 'Cargo',
    reference: 'P-1',
  };
  const endorsement: InsuranceRecord = {
    id: 'endorsement',
    kind: 'endorsements',
    name: 'Cargo change',
    reference: 'E-1',
    policyId: policy.id,
  };
  const invoice: InsuranceRecord = {
    id: 'invoice',
    kind: 'invoices',
    name: 'Cargo invoice',
    reference: 'I-1',
    items: [
      {
        id: 'item',
        type: 'POLICY',
        referenceId: policy.id,
        description: 'Cargo',
        quantity: 1,
        unitPrice: 10,
      },
    ],
  };
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={policy}
      records={[policy, endorsement, invoice]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  const linked = markup.split('<h2>Linked Resource</h2>')[1].split('</details>')[0];
  const headers = [...linked.matchAll(/<thead>(.*?)<\/thead>/g)].map((match) => match[1]);
  expect(headers).toHaveLength(3);
  expect(headers[1]).toContain('aria-label="Endorsement changes"');
  expect(headers[1]).toContain('Name / reference');
  expect(headers[1]).toContain('Type');
  expect(headers[1]).toContain('Effective date');
  expect(headers[1]).toContain('Status');
  expect(headers[1]).not.toContain('Change</th>');
  expect(headers[1]).not.toContain('Actions');
  expect(headers[2]).toContain('Name / reference');
  expect(headers[2]).toContain('Issuing date');
  expect(headers[2]).toContain('Status');
  expect(headers[2]).not.toContain('Total (MYR)');
  expect(headers[2]).not.toContain('Actions');
  expect(linked).toContain('aria-label="Actions for E-1"');
  expect(linked).toContain('aria-label="Actions for I-1"');
  expect(markup).toContain('resource-section-content policy-linked-tables');
});
