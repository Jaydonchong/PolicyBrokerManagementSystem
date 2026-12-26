import { recordStatus, type EntityKind, type InsuranceRecord } from './model';
import type { DateRange } from '@qbe/ui';
import type { OptionValues } from './optionValues';
import { fieldsByKind } from './fields';

export function recordFilterOptions(
  key: MultiFilterKey,
  records: InsuranceRecord[],
  optionValues: OptionValues,
  kind: EntityKind = 'policies',
): { value: string; label: string }[] {
  const relationship = relationships[key];
  if (relationship) {
    return records
      .filter((record) => record.kind === relationship)
      .map((record) => ({ value: record.id, label: record.name }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }
  const values =
    key === 'insuranceClass'
      ? optionValues.insuranceClass
      : key === 'renewable'
        ? (fieldsByKind.policies.find((field) => field.key === 'renewable')?.options ?? [])
        : (statusOptions[kind] ?? []);
  return values.map((value) => ({ value, label: value }));
}

export type MultiFilterKey =
  | 'renewable'
  | 'insuranceClass'
  | 'supplierId'
  | 'companyId'
  | 'customerId'
  | 'status'
  | 'securedBy';

export type DateFilterKey = 'issuingDate' | 'effectiveDate' | 'expiryDate';

export interface RecordFilterState {
  selections: Partial<Record<MultiFilterKey, string[]>>;
  ranges: Partial<Record<DateFilterKey, DateRange>>;
}

export function matchesRecordFilters(
  record: InsuranceRecord,
  records: InsuranceRecord[],
  filters: RecordFilterState,
): boolean {
  const matchesSelections = Object.entries(filters.selections).every(([key, values]) => {
    if (!values.length) return true;
    const value = key === 'status' ? recordStatus(record, records) : record[key as MultiFilterKey];
    return !!value && values.includes(value);
  });
  const matchesRanges = Object.entries(filters.ranges).every(([key, range]) => {
    const date = record[key as DateFilterKey];
    const afterStart = !range.from || (!!date && date >= range.from);
    const beforeEnd = !range.to || (!!date && date <= range.to);
    return afterStart && beforeEnd;
  });
  return matchesSelections && matchesRanges;
}

type RecordFilterDefinition =
  | { type: 'multi'; key: MultiFilterKey; label: string }
  | { type: 'date'; key: DateFilterKey; label: string };

export const recordFiltersByKind: Partial<Record<EntityKind, RecordFilterDefinition[]>> = {
  policies: [
    { type: 'date', key: 'issuingDate', label: 'Issuing date range' },
    { type: 'multi', key: 'renewable', label: 'Renewability' },
    { type: 'multi', key: 'insuranceClass', label: 'Class' },
    { type: 'multi', key: 'supplierId', label: 'Supplier' },
    { type: 'multi', key: 'companyId', label: 'Company' },
    { type: 'multi', key: 'customerId', label: 'Customer' },
    { type: 'multi', key: 'status', label: 'Status' },
    { type: 'date', key: 'effectiveDate', label: 'Effective date range' },
  ],
  quotes: [
    { type: 'multi', key: 'securedBy', label: 'Secured by' },
    { type: 'multi', key: 'status', label: 'Status' },
    { type: 'date', key: 'expiryDate', label: 'Expiry date range' },
    { type: 'multi', key: 'companyId', label: 'Company' },
    { type: 'multi', key: 'customerId', label: 'Customer' },
  ],
  invoices: [
    { type: 'multi', key: 'customerId', label: 'Customer' },
    { type: 'multi', key: 'companyId', label: 'Company' },
    { type: 'multi', key: 'status', label: 'Status' },
  ],
};

const relationships: Partial<Record<MultiFilterKey, EntityKind>> = {
  supplierId: 'suppliers',
  companyId: 'companies',
  customerId: 'customers',
  securedBy: 'users',
};

const statusOptions: Partial<Record<EntityKind, string[]>> = {
  users: ['Active', 'Inactive'],
  companies: ['Active', 'Inactive', 'Cancelled'],
  suppliers: ['Active', 'Inactive', 'Cancelled'],
  policies: ['Created', 'Effective', 'Expired', 'Cancelled'],
  quotes: ['Created', 'Secured', 'Paid', 'Expired', 'Cancelled'],
  invoices: ['Issued', 'Paid', 'Expired', 'Cancelled'],
  endorsements: ['Effective', 'Cancelled'],
};
