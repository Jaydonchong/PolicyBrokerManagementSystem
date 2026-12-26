import { expect, it } from 'vitest';
import { newCustomerValue, resolveCustomerLink, type CustomerDraft } from './customerDraft';

const draft: CustomerDraft = {
  name: 'Taman Logistics',
  reference: 'CUST-104',
  address: '12 Port Klang Road',
  postcode: '42000',
  state: 'Selangor',
};

it('creates a customer ID only when the pending customer is selected for save', () => {
  expect(draft).not.toHaveProperty('id');
  const link = resolveCustomerLink(newCustomerValue, draft, 'creator-1');
  expect(link.customer).toMatchObject({
    kind: 'customers',
    name: 'Taman Logistics',
    reference: 'CUST-104',
    address: '12 Port Klang Road',
    createdBy: 'creator-1',
  });
  expect(link.customer?.id).toMatch(/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/);
  expect(link.customerId).toBe(link.customer?.id);
});

it('does not create a customer when an existing customer is selected', () => {
  expect(resolveCustomerLink('customer-1', draft, 'creator-1')).toEqual({
    customerId: 'customer-1',
    customer: undefined,
  });
});
