import type { ChipColor, DocumentItem } from '@qbe/ui';
import type { InsuranceClassColors, OptionValues } from './optionValues';

export const entityKinds = [
  'users',
  'customers',
  'companies',
  'suppliers',
  'policies',
  'quotes',
  'invoices',
  'endorsements',
] as const;
export type EntityKind = (typeof entityKinds)[number];

export const entityLabels: Record<EntityKind, { singular: string; plural: string }> = {
  users: { singular: 'User', plural: 'Users' },
  customers: { singular: 'Customer', plural: 'Customers' },
  companies: { singular: 'Agency', plural: 'Agencies' },
  suppliers: { singular: 'Insurer', plural: 'Insurers' },
  policies: { singular: 'Policy', plural: 'Policies' },
  quotes: { singular: 'Quote', plural: 'Quotes' },
  invoices: { singular: 'Invoice', plural: 'Invoices' },
  endorsements: { singular: 'Endorsement', plural: 'Endorsements' },
};

export type ValueType = 'FLAT' | 'PERCENTAGE';

export interface InvoiceItem {
  id: string;
  type: 'QUOTE' | 'POLICY' | 'RENEWAL' | 'ENDORSEMENT' | 'DISCOUNTS';
  referenceId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  modifierType?: ValueType;
  modifierValue?: number;
  discountType?: ValueType;
  discountValue?: number;
}

export interface Payment {
  id: string;
  reference: string;
  remarks: string;
  amount: number;
  paidBy: string;
  createdDate: string;
  createdBy: string;
}

export interface CustomerContact {
  id: string;
  name: string;
  email: string;
  contactNo: string;
  remark: string;
}

export const invoiceItemKinds: Partial<Record<InvoiceItem['type'], EntityKind>> = {
  QUOTE: 'quotes',
  POLICY: 'policies',
  RENEWAL: 'policies',
  ENDORSEMENT: 'endorsements',
};

export const endorsablePolicyFields = [
  'customerId',
  'issuingDate',
  'effectiveDate',
  'expiryDate',
  'cancellationDate',
  'name',
  'policyNumber',
] as const;
export type EndorsablePolicyField = (typeof endorsablePolicyFields)[number];
export type PolicyChanges = Partial<
  Record<EndorsablePolicyField, { old: string | null; new: string | null }>
>;

export interface AuditChange {
  field: string;
  old: string | null;
  new: string | null;
}

export type AuditEventName =
  | 'Created'
  | 'Deleted'
  | 'Documents uploaded'
  | 'Documents removed'
  | 'Edited'
  | 'Renewed'
  | 'Cancelled'
  | 'Secured'
  | 'Payment created';

export interface AuditEvent {
  id: string;
  resourceId: string;
  userId: string;
  date: string;
  event: AuditEventName;
  changes?: AuditChange[];
  details?: string;
  linkedResourceId?: string;
}

export interface InsuranceRecord {
  id: string;
  kind: EntityKind;
  name: string;
  reference: string;
  chipColor?: ChipColor;
  policyNumber?: string;
  coverNoteNumber?: string;
  status?: string;
  description?: string;
  description2?: string;
  remarks?: string;
  url1?: string;
  url2?: string;
  urls?: string[];
  address?: string;
  postcode?: string;
  state?: string;
  tinNo?: string;
  ssmNo?: string;
  contacts?: CustomerContact[];
  alias?: string;
  customerId?: string;
  companyId?: string;
  supplierId?: string;
  policyId?: string;
  rootPolicyId?: string;
  securedBy?: string;
  cancelledBy?: string;
  cancellationRemarks?: string;
  createdBy?: string;
  insuranceClass?: string;
  insured?: string;
  createdDate?: string;
  deletedAt?: string;
  deletedDate?: string;
  effectiveDate?: string;
  expiryDate?: string;
  issuingDate?: string;
  securedDate?: string;
  cancellationDate?: string;
  endorsementType?: string;
  change?: PolicyChanges;
  renewable?: string;
  followUp?: string;
  amount?: number;
  items?: InvoiceItem[];
  payments?: Payment[];
  documents?: StoredDocument[];
}

export interface StoredDocument extends DocumentItem {
  dataUrl?: string;
}

export interface PrototypeData {
  records: InsuranceRecord[];
  auditEvents?: AuditEvent[];
  additionalUsersSeeded?: boolean;
  expandedSamplesSeeded?: boolean;
  policyLifecycleSamplesSeeded?: boolean;
  upcomingEndorsementSamplesSeeded?: boolean;
  paidPolicySamplesSeeded?: boolean;
  endorsementStateMaterialized?: boolean;
  optionValues: OptionValues;
  insuranceClassColors?: InsuranceClassColors;
  followUpOptions: string[];
  weeklyIssues: { label: string; value: number }[];
}

export const DEMO_DATE = '2026-12-17';
export const DEFAULT_POLICY_RENEWABILITY = 'Non-renewable';
export const DELETED_STATUS = 'Deleted';

export function policyRenewalStatus(
  policy: InsuranceRecord,
  records: InsuranceRecord[],
): 'Renewable' | 'Non-Renewable' | 'Renewed' | '-' {
  const rootId = policy.rootPolicyId || policy.id;
  const hasRenewal = records.some((record) => {
    const isOtherPolicy = record.kind === 'policies' && record.id !== policy.id;
    const hasSameRoot = (record.rootPolicyId || record.id) === rootId;
    const startsLater =
      !!policy.effectiveDate &&
      !!record.effectiveDate &&
      record.effectiveDate > policy.effectiveDate;
    return isOtherPolicy && hasSameRoot && startsLater;
  });
  if (hasRenewal) return 'Renewed';
  if (policy.renewable === 'Renewable') return 'Renewable';
  if (policy.renewable === 'Non-renewable') return 'Non-Renewable';
  return '-';
}

export function invoiceTypeFor(record: InsuranceRecord): InvoiceItem['type'] | undefined {
  if (record.kind === 'quotes') return 'QUOTE';
  if (record.kind === 'policies') return 'POLICY';
  if (record.kind === 'endorsements') return 'ENDORSEMENT';
  return undefined;
}

export function canCreateInvoice(record: InsuranceRecord, records: InsuranceRecord[]): boolean {
  if (!invoiceTypeFor(record)) return false;
  return !records.some(
    (invoice) =>
      invoice.kind === 'invoices' &&
      recordStatus(invoice) === 'Paid' &&
      invoice.items?.some(
        (item) => item.referenceId === record.id && invoiceItemKinds[item.type] === record.kind,
      ),
  );
}

export function invoicePaidAmount(invoice: InsuranceRecord): number {
  return (
    (invoice.payments ?? []).reduce((sum, payment) => sum + Math.round(payment.amount * 100), 0) /
    100
  );
}

export function recordStatus(record: InsuranceRecord, records: InsuranceRecord[] = []): string {
  if (record.status === DELETED_STATUS) return DELETED_STATUS;
  if (record.kind === 'customers') return '';
  if (record.kind === 'policies') {
    if (record.cancellationDate && record.cancellationDate <= DEMO_DATE) return 'Cancelled';
    const isIssued = !!record.issuingDate && record.issuingDate <= DEMO_DATE;
    if (!isIssued) return 'Created';
    if (record.expiryDate && record.expiryDate < DEMO_DATE) return 'Expired';
    return 'Issued';
  }
  if (record.kind === 'invoices') {
    if (record.cancellationDate && record.cancellationDate <= DEMO_DATE) return 'Cancelled';
    const payments = record.payments ?? [];
    const total = Math.round((record.amount ?? 0) * 100) / 100;
    if (payments.length && invoicePaidAmount(record) >= total) return 'Paid';
    if (record.expiryDate && record.expiryDate < DEMO_DATE) return 'Expired';
    if (record.status === 'Created' || (record.issuingDate && record.issuingDate > DEMO_DATE)) {
      return 'Created';
    }
    return 'Issued';
  }
  if (record.kind === 'endorsements') {
    if (record.status === 'Cancelled' || record.cancellationDate) return 'Cancelled';
    if (!record.effectiveDate) return record.status ?? 'Created';
    return record.effectiveDate <= DEMO_DATE ? 'Effective' : 'Created';
  }
  if (record.kind === 'quotes') {
    if (record.cancellationDate) return 'Cancelled';
    const isPaid = records.some(
      (invoice) =>
        invoice.kind === 'invoices' &&
        invoice.items?.some((item) => item.type === 'QUOTE' && item.referenceId === record.id) &&
        recordStatus(invoice) === 'Paid',
    );
    if (isPaid) return 'Paid';
    if (record.securedDate) return 'Secured';
    if (record.expiryDate && record.expiryDate < DEMO_DATE) return 'Expired';
    return 'Created';
  }
  if (record.status === 'Cancelled' || record.cancellationDate) return 'Cancelled';
  return record.status ?? '';
}

export function canCancelRecord(record: InsuranceRecord): boolean {
  const status = recordStatus(record);
  if (status === DELETED_STATUS || status === 'Cancelled' || record.cancellationDate) return false;
  if (record.kind === 'endorsements') return status !== 'Effective';
  if (record.kind === 'invoices') return status !== 'Created';
  return true;
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
}

export function formatDate(value?: string): string {
  if (!value) return '—';
  const [year, month, day] = value.split('-');
  return day && month && year ? `${day}/${month}/${year}` : '—';
}

export function todayDate(today = new Date()): string {
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function statusTone(status: string): 'neutral' | 'info' | 'success' | 'warning' | 'danger' {
  if (['Issued', 'Secured', 'Paid', 'Active', 'Effective', 'Renewed'].includes(status))
    return 'success';
  if (['Expiring soon', 'Open', 'Due'].includes(status)) return 'warning';
  if (['Cancelled', 'Expired', 'Inactive', DELETED_STATUS].includes(status)) return 'danger';
  if (['Created', 'Awaiting issue', 'Draft', 'Renewable'].includes(status)) return 'info';
  return 'neutral';
}
