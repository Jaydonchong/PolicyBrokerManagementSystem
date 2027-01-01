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

it('shows the contact count beside Contacts in the form and resource view', () => {
  const form = renderToStaticMarkup(
    <CustomerContacts contacts={customer.contacts} onChange={() => {}} />,
  );
  const details = renderToStaticMarkup(
    <RecordDetails
      record={customer}
      records={[customer]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(form).toMatch(/<h3>Contacts<\/h3><span[^>]*>1<\/span>/);
  expect(details).toMatch(/<dt[^>]*>Contacts<span[^>]*>1<\/span><\/dt>/);
});

it('makes nonempty remarks available to keyboard users', () => {
  const markup = renderToStaticMarkup(
    <CustomerContacts
      contacts={[
        { id: 'contact-1', name: 'Alex', email: '', contactNo: '', remark: 'Full remark' },
      ]}
      onChange={() => {}}
    />,
  );
  expect(markup).toContain(
    'class="contact-cell-text contact-remark" tabindex="0">Full remark</span>',
  );
});

it('labels the unfilled primary contact star with its tooltip', () => {
  const markup = renderToStaticMarkup(
    <CustomerContacts
      contacts={[
        { id: '1', name: 'Alex', email: '', contactNo: '', remark: '' },
        { id: '2', name: 'Sam', email: '', contactNo: '', remark: '' },
      ]}
      onChange={() => {}}
    />,
  );
  expect(markup).toContain('title="Make primary contact"');
});
