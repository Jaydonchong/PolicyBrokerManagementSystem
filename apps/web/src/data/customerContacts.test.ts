import { afterEach, expect, it, vi } from 'vitest';
import { createSeedData } from './seed';
import { loadPrototypeData } from './storage';
import { makePrimaryContact, removeCustomerContact } from './customerContacts';

afterEach(() => vi.unstubAllGlobals());

const contacts = [
  { id: 'a', name: 'Aina', email: 'aina@example.com', contactNo: '', remark: '' },
  { id: 'b', name: 'Daniel', email: 'daniel@example.com', contactNo: '', remark: '' },
  { id: 'c', name: 'Nur', email: '', contactNo: '', remark: '' },
];

it('moves the selected primary contact first without changing the other contacts’ order', () => {
  expect(makePrimaryContact(contacts, 'c').map((contact) => contact.id)).toEqual(['c', 'a', 'b']);
  expect(makePrimaryContact(contacts, 'missing')).toBe(contacts);
});

it('leaves the first remaining contact as primary after removing the primary', () => {
  const reordered = makePrimaryContact(contacts, 'b');
  expect(removeCustomerContact(reordered, 'b').map((contact) => contact.id)).toEqual(['a', 'c']);
  expect(removeCustomerContact([contacts[0]], 'a')).toEqual([]);
});

it('migrates the legacy customer contact and email into the primary contact once', () => {
  const data = createSeedData();
  const customer = data.records.find((record) => record.kind === 'customers')!;
  const legacy = { ...customer, contacts: undefined, contact: 'Nur Lim', email: 'nur@example.com' };
  data.records = data.records.map((record) => (record.id === customer.id ? legacy : record));
  let stored = JSON.stringify(data);
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });

  const migrated = loadPrototypeData().records.find((record) => record.id === customer.id)!;
  expect(migrated.contacts).toEqual([
    {
      id: expect.any(String),
      name: 'Nur Lim',
      email: 'nur@example.com',
      contactNo: '',
      remark: '',
    },
  ]);
  expect(migrated).not.toHaveProperty('contact');
  expect(migrated).not.toHaveProperty('email');
  expect(loadPrototypeData().records.find((record) => record.id === customer.id)?.contacts).toEqual(
    migrated.contacts,
  );
});
