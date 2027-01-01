import type { CustomerContact } from './model';

export function makePrimaryContact(contacts: CustomerContact[], id: string): CustomerContact[] {
  const selected = contacts.find((contact) => contact.id === id);
  if (!selected || contacts[0]?.id === id) return contacts;
  return [selected, ...contacts.filter((contact) => contact.id !== id)];
}

export function removeCustomerContact(contacts: CustomerContact[], id: string): CustomerContact[] {
  return contacts.filter((contact) => contact.id !== id);
}
