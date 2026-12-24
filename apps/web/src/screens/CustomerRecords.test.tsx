import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordDetails } from './RecordDetails';

describe('Customer related records', () => {
  it('shows only the customer’s policies, quotes, invoices and policy endorsements', () => {
    const { records } = createSeedData();
    const customer = records.find((record) => record.reference === 'CUST-001')!;
    const otherPolicy = records.find((record) => record.reference === 'JQK-5510')!;
    const markup = renderToStaticMarkup(
      <RecordDetails
        record={customer}
        records={[
          ...records,
          {
            id: 'other-endorsement',
            kind: 'endorsements',
            name: 'Other customer endorsement',
            reference: 'EN-OTHER',
            status: 'Effective',
            policyId: otherPolicy.id,
          },
        ]}
        onEdit={() => {}}
        onDelete={() => {}}
        onBack={() => {}}
        onViewRecord={() => {}}
        onAddDocuments={() => {}}
        onRemoveDocument={() => {}}
        onOpenDocument={() => {}}
        onCloseDocument={() => {}}
      />,
    );
    const table = (heading: string) =>
      markup.split(`<h2>${heading}</h2>`)[1]?.split('</section>')[0] ?? '';

    expect(table('Policies')).toContain('<table');
    expect(table('Policies')).toContain('MG-MAR-7001');
    expect(table('Policies')).not.toContain('BT-CAR-7012');
    expect(table('Quotes')).toContain('<table');
    expect(table('Quotes')).toContain('Marine cargo quotation');
    expect(table('Quotes')).not.toContain('Motor quotation');
    expect(table('Invoices')).toContain('<table');
    expect(table('Invoices')).toContain('Marine hull premium invoice');
    expect(table('Invoices')).not.toContain('Motor premium invoice');
    expect(table('Endorsements')).toContain('<table');
    expect(table('Endorsements')).toContain('Correct vessel name');
    expect(table('Endorsements')).not.toContain('Other customer endorsement');
  });
});
