import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { CustomerContacts } from './CustomerContacts';
import { RecordDetails } from './RecordDetails';
import type { InsuranceRecord } from '../data/model';

const customer: InsuranceRecord = {
  id: 'customer-1',
  kind: 'customers',
  name: 'Example customer',
  reference: 'CUST-001',
  contacts: [{ id: 'contact-1', name: 'Alex', email: '', contactNo: '', remark: '' }],
};

it('places the add contact control in the table footer', () => {
  const markup = renderToStaticMarkup(
    <CustomerContacts contacts={customer.contacts} onChange={() => {}} />,
  );
  expect(markup.match(/<tfoot>.*?<\/tfoot>/)?.[0]).toContain('Add contact');
  expect(markup).toContain('>Actions</th>');
});

it('allows contacts to be managed directly from the customer details', () => {
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={customer}
      records={[customer]}
      onUpdateRecord={() => true}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup.match(/<tfoot>.*?<\/tfoot>/)?.[0]).toContain('Add contact');
  expect(markup).toContain('Actions for Alex');
});
