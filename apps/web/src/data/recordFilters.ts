import {
  DELETED_STATUS,
  DEMO_DATE,
  entityLabels,
  policyRenewalStatus,
  recordStatus,
  type EntityKind,
  type InsuranceRecord,
} from './model';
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

export type DateFilterKey =
  | 'issuingDate'
  | 'effectiveDate'
  | 'expiryDate'
  | 'createdDate'
  | 'securedDate'
  | 'cancellationDate'
  | 'paidDate'
  | 'activityDate';

export function recordFilterDate(
  record: InsuranceRecord,
  key: DateFilterKey,
  records: InsuranceRecord[],
): string | undefined {
  if (key === 'paidDate') {
    if (record.kind === 'policies') {
      return records
        .filter(
          (invoice) =>
            invoice.kind === 'invoices' &&
            invoice.items?.some(
              (item) =>
                (item.type === 'POLICY' || item.type === 'RENEWAL') &&
                item.referenceId === record.id,
            ),
        )
        .map((invoice) => recordFilterDate(invoice, 'paidDate', records))
        .filter((date): date is string => !!date && date <= DEMO_DATE)
        .sort()[0];
    }
    if (record.kind !== 'invoices' || recordStatus(record, records) !== 'Paid') return undefined;
    const payments = [...(record.payments ?? [])].sort((a, b) =>
      a.createdDate.localeCompare(b.createdDate),
    );
    let paidCents = 0;
    const totalCents = Math.round((record.amount ?? 0) * 100);
    return payments.find((payment) => {
      paidCents += Math.round(payment.amount * 100);
      return paidCents >= totalCents;
    })?.createdDate;
  }
  if (key === 'activityDate') {
    if (record.kind !== 'quotes') return undefined;
    const status = recordStatus(record, records);
    if (status === 'Secured') return record.securedDate;
    if (status === 'Created') return record.createdDate;
    return undefined;
  }
  return record[key];
}

export interface RecordFilterState {
  selections: Partial<Record<MultiFilterKey, string[]>>;
  ranges: Partial<Record<DateFilterKey, DateRange>>;
  expiryBefore?: string;
  expiryAfter?: string;
  createdBefore?: string;
  issued?: boolean;
  excludeRenewed?: boolean;
  showDeleted?: boolean;
}

export function matchesRecordFilters(
  record: InsuranceRecord,
  records: InsuranceRecord[],
  filters: RecordFilterState,
): boolean {
  if (!filters.showDeleted && recordStatus(record, records) === DELETED_STATUS) return false;
  const matchesSelections = Object.entries(filters.selections).every(([key, values]) => {
    if (!values.length) return true;
    const value = key === 'status' ? recordStatus(record, records) : record[key as MultiFilterKey];
    return !!value && values.includes(value);
  });
  const matchesRanges = Object.entries(filters.ranges).every(([key, range]) => {
    const date = recordFilterDate(record, key as DateFilterKey, records);
    const afterStart = !range.from || (!!date && date >= range.from);
    const beforeEnd = !range.to || (!!date && date <= range.to);
    return afterStart && beforeEnd;
  });
  return (
    matchesSelections &&
    matchesRanges &&
    (!filters.expiryBefore || (!!record.expiryDate && record.expiryDate < filters.expiryBefore)) &&
    (!filters.expiryAfter || (!!record.expiryDate && record.expiryDate > filters.expiryAfter)) &&
    (!filters.createdBefore ||
      (!!record.createdDate && record.createdDate < filters.createdBefore)) &&
    (filters.issued === undefined || Boolean(record.issuingDate) === filters.issued) &&
    (!filters.excludeRenewed ||
      record.kind !== 'policies' ||
      policyRenewalStatus(record, records) !== 'Renewed')
  );
}

type RecordFilterDefinition =
  | { type: 'multi'; key: MultiFilterKey; label: string }
  | { type: 'date'; key: DateFilterKey; label: string };

export const recordFiltersByKind: Partial<Record<EntityKind, RecordFilterDefinition[]>> = {
  policies: [
    { type: 'date', key: 'issuingDate', label: 'Issued date range' },
    { type: 'multi', key: 'renewable', label: 'Renewable' },
    { type: 'multi', key: 'insuranceClass', label: 'Class' },
    { type: 'multi', key: 'supplierId', label: entityLabels.suppliers.singular },
    { type: 'multi', key: 'companyId', label: entityLabels.companies.singular },
    { type: 'multi', key: 'customerId', label: 'Customer' },
    { type: 'multi', key: 'status', label: 'Status' },
    { type: 'date', key: 'effectiveDate', label: 'Effective date range' },
    { type: 'date', key: 'expiryDate', label: 'Expiry date range' },
    { type: 'date', key: 'createdDate', label: 'Created date range' },
    { type: 'date', key: 'paidDate', label: 'Paid date range' },
  ],
  quotes: [
    { type: 'multi', key: 'securedBy', label: 'Secured by' },
    { type: 'multi', key: 'status', label: 'Status' },
    { type: 'date', key: 'expiryDate', label: 'Expiry date range' },
    { type: 'multi', key: 'companyId', label: entityLabels.companies.singular },
    { type: 'multi', key: 'customerId', label: 'Customer' },
    { type: 'date', key: 'createdDate', label: 'Created date range' },
    { type: 'date', key: 'cancellationDate', label: 'Cancellation date range' },
    { type: 'date', key: 'securedDate', label: 'Secured date range' },
  ],
  invoices: [
    { type: 'multi', key: 'customerId', label: 'Customer' },
    { type: 'multi', key: 'companyId', label: entityLabels.companies.singular },
    { type: 'multi', key: 'status', label: 'Status' },
    { type: 'date', key: 'createdDate', label: 'Created date range' },
    { type: 'date', key: 'paidDate', label: 'Paid date range' },
    { type: 'date', key: 'expiryDate', label: 'Expiry date range' },
    { type: 'date', key: 'issuingDate', label: 'Issued date range' },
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
  policies: ['Created', 'Issued', 'Expired', 'Cancelled'],
  quotes: ['Created', 'Secured', 'Paid', 'Expired', 'Cancelled'],
  invoices: ['Issued', 'Paid', 'Expired', 'Cancelled'],
  endorsements: ['Effective', 'Cancelled'],
};
