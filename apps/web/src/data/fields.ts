import { entityLabels, type EntityKind, type InsuranceRecord } from './model';
import type { OptionKey } from './optionValues';

export type StringField = {
  [K in keyof InsuranceRecord]-?: InsuranceRecord[K] extends string | undefined ? K : never;
}[keyof InsuranceRecord];

export interface FieldDefinition {
  key: StringField;
  label: string;
  input?: 'date' | 'select' | 'relationship' | 'textarea';
  required?: boolean;
  optionKey?: OptionKey;
  options?: string[];
  relationship?: EntityKind;
  display?: 'text' | 'chip' | 'user';
  readOnly?: boolean;
}

export function pairDirectoryFields(fields: FieldDefinition[]): FieldDefinition[] {
  const customerIndex = fields.findIndex((field) => field.key === 'customerId');
  const supplierIndex = fields.findIndex((field) => field.key === 'supplierId');
  const hasCompany = fields.some((field) => field.key === 'companyId');
  if (!hasCompany || customerIndex < 0 || supplierIndex < 0) return fields;
  return fields.map((field, index) => {
    if (index === customerIndex) return fields[supplierIndex];
    if (index === supplierIndex) return fields[customerIndex];
    return field;
  });
}

const name: FieldDefinition = { key: 'name', label: 'Name', required: true };
const reference: FieldDefinition = { key: 'reference', label: 'Reference ID', required: true };
const customer: FieldDefinition = {
  key: 'customerId',
  label: 'Customer',
  input: 'relationship',
  relationship: 'customers',
  required: true,
};
const company: FieldDefinition = {
  key: 'companyId',
  label: entityLabels.companies.singular,
  input: 'relationship',
  relationship: 'companies',
  display: 'chip',
  required: true,
};
const supplier: FieldDefinition = {
  key: 'supplierId',
  label: entityLabels.suppliers.singular,
  input: 'relationship',
  relationship: 'suppliers',
  required: true,
};
const created: FieldDefinition = {
  key: 'createdDate',
  label: 'Created date',
  input: 'date',
  required: true,
};
const creator: FieldDefinition = {
  key: 'createdBy',
  label: 'Created by',
  input: 'relationship',
  relationship: 'users',
  display: 'user',
  required: true,
};
const expiry: FieldDefinition = { key: 'expiryDate', label: 'Expiry date', input: 'date' };
const effective: FieldDefinition = {
  key: 'effectiveDate',
  label: 'Effective date',
  input: 'date',
  required: true,
};
const insuranceClass: FieldDefinition = {
  key: 'insuranceClass',
  label: 'Insurance class',
  input: 'select',
  optionKey: 'insuranceClass',
  required: true,
};
const description: FieldDefinition = {
  key: 'description',
  label: 'Description',
  input: 'textarea',
};
const address: FieldDefinition[] = [
  { key: 'address', label: 'Address', required: true },
  { key: 'postcode', label: 'Postcode', required: true },
];
const state: FieldDefinition = { key: 'state', label: 'State', required: true };

const malaysianStates = [
  'Johor',
  'Kedah',
  'Kelantan',
  'Melaka',
  'Negeri Sembilan',
  'Pahang',
  'Perak',
  'Perlis',
  'Pulau Pinang',
  'Sabah',
  'Sarawak',
  'Selangor',
  'Terengganu',
  'Kuala Lumpur',
  'Labuan',
  'Putrajaya',
];

export const fieldsByKind: Record<EntityKind, FieldDefinition[]> = {
  users: [
    name,
    reference,
    { key: 'alias', label: 'Alias', required: true },
    created,
    {
      key: 'status',
      label: 'Status',
      input: 'select',
      options: ['Active', 'Inactive'],
      required: true,
    },
    { ...creator, readOnly: true },
  ],
  customers: [
    name,
    reference,
    ...address,
    { ...state, input: 'select', options: malaysianStates },
    { key: 'contact', label: 'Main contact' },
    { key: 'email', label: 'Primary email' },
    description,
    { ...creator, readOnly: true },
    { ...created, readOnly: true },
  ],
  companies: [
    name,
    reference,
    ...address,
    state,
    description,
    { ...creator, readOnly: true },
    { ...created, readOnly: true },
  ],
  suppliers: [
    name,
    reference,
    { ...company, required: false },
    ...address,
    state,
    description,
    { ...creator, readOnly: true },
    { ...created, readOnly: true },
  ],
  policies: [
    { ...name, label: 'Insured' },
    reference,
    { key: 'policyNumber', label: 'Policy number' },
    { key: 'coverNoteNumber', label: 'Cover Note no.' },
    insuranceClass,
    customer,
    company,
    supplier,
    effective,
    { ...expiry, required: true },
    { key: 'issuingDate', label: 'Issued date', input: 'date' },
    { key: 'cancellationDate', label: 'Cancellation date', input: 'date' },
    {
      key: 'renewable',
      label: 'Renewable',
      input: 'select',
      options: ['Renewable', 'Non-renewable'],
      required: true,
    },
    { key: 'rootPolicyId', label: 'Root policy', input: 'relationship', relationship: 'policies' },
    creator,
    { ...description, label: 'Description 1' },
    { key: 'description2', label: 'Description 2', input: 'textarea' },
    created,
  ],
  quotes: [
    name,
    { ...reference, label: 'Quote number' },
    insuranceClass,
    customer,
    { ...company, label: 'Provider agency' },
    supplier,
    { key: 'insured', label: 'Insured', required: true },
    created,
    expiry,
    { key: 'securedDate', label: 'Secured date', input: 'date' },
    { key: 'cancellationDate', label: 'Cancellation date', input: 'date' },
    creator,
    {
      key: 'securedBy',
      label: 'Secured by',
      input: 'relationship',
      relationship: 'users',
      display: 'user',
    },
    description,
  ],
  invoices: [
    name,
    { ...reference, label: 'Invoice number' },
    customer,
    company,
    created,
    { key: 'issuingDate', label: 'Issuing date', input: 'date', required: true },
    expiry,
    { ...description, label: 'Description 1' },
    { key: 'description2', label: 'Description 2', input: 'textarea' },
    { ...creator, readOnly: true },
  ],
  endorsements: [
    name,
    { ...reference, label: 'Endorsement number' },
    {
      key: 'policyId',
      label: 'Policy',
      input: 'relationship',
      relationship: 'policies',
      required: true,
    },
    {
      key: 'endorsementType',
      label: 'Type',
      input: 'select',
      optionKey: 'endorsementType',
      required: true,
    },
    created,
    effective,
    creator,
    { key: 'remarks', label: 'Remarks', input: 'textarea' },
  ],
};
