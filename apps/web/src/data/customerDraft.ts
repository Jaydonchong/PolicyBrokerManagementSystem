import { ulid } from 'ulid';
import type { InsuranceRecord } from './model';

export const newCustomerValue = 'new-customer';

export type CustomerDraft = Pick<
  InsuranceRecord,
  | 'name'
  | 'reference'
  | 'address'
  | 'postcode'
  | 'state'
  | 'tinNo'
  | 'ssmNo'
  | 'contacts'
  | 'description'
>;

export function resolveCustomerLink(
  customerId: string | undefined,
  draft: CustomerDraft | null,
  creatorId: string,
) {
  if (customerId !== newCustomerValue) return { customerId, customer: undefined };
  if (!draft) throw new Error('A new customer must have a draft.');
  const customer: InsuranceRecord = {
    ...draft,
    id: ulid(),
    kind: 'customers',
    createdBy: creatorId,
  };
  return { customerId: customer.id, customer };
}
