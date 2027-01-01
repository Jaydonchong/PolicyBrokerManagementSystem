import { isValid, ulid } from 'ulid';
import {
  DEFAULT_POLICY_RENEWABILITY,
  DELETED_STATUS,
  DEMO_DATE,
  invoiceItemKinds,
  type PrototypeData,
} from './model';
import { additionalSeedUsers, createSeedData, seedReferenceUpdates } from './seed';
import { defaultOptionValues, optionKeys, type OptionValues } from './optionValues';
import { currentUser, isMockUserId, mockLoginUsers } from './currentUser';
import { invoiceTotal } from './invoiceAmounts';
import { repairCreationMetadata } from './creationMetadata';
import { repairDeletionMetadata } from './deletionMetadata';
import { backfillAuditHistory } from './auditBackfill';
import { addExpandedSamples } from './seedScenarios';
import { materializeLegacyEndorsements } from './policyEndorsements';

const STORAGE_KEY = 'qbe-insurance-prototype-v1';

export function loadPrototypeData(): PrototypeData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...createSeedData(), endorsementStateMaterialized: true };
    const data: unknown = JSON.parse(raw);
    if (isPrototypeData(data)) {
      const defaults = defaultOptionValues();
      const saved = data.optionValues;
      for (const key of optionKeys) {
        const values = saved?.[key];
        if (Array.isArray(values) && values.every((value) => typeof value === 'string')) {
          defaults[key] = values;
        }
      }
      const normalized = { ...data, optionValues: defaults };
      const customerData = migrateCustomerContacts(normalized);
      const migratedData = removeUserRoles(
        seedAdditionalUsers(
          ensureLoginUsers(
            migratePolicyRenewability(
              migrateRecordStatuses(
                migrateInvoicePayments(
                  migrateResourceIds(migrateLegacyChanges(migrateSeedReferences(customerData))),
                ),
              ),
            ),
          ),
        ),
      );
      const records = repairCreationMetadata(migratedData.records);
      const migrated =
        records === migratedData.records ? migratedData : { ...migratedData, records };
      const withAuditHistory = backfillAuditHistory(
        addExpandedSamples(repairDeletionMetadata(migrated)),
        new Set(createSeedData().records.map((record) => record.id)),
      );
      const current = withAuditHistory.endorsementStateMaterialized
        ? withAuditHistory
        : {
            ...withAuditHistory,
            records: materializeLegacyEndorsements(withAuditHistory.records),
            endorsementStateMaterialized: true,
          };
      if (current !== normalized) savePrototypeData(current);
      return current;
    }
  } catch {
    // Storage may be unavailable or contain an invalid value.
  }
  return createSeedData();
}

function migrateCustomerContacts(data: PrototypeData): PrototypeData {
  let changed = false;
  const records = data.records.map((record) => {
    if (record.kind !== 'customers') return record;
    const legacy = record as typeof record & { contact?: string; email?: string };
    if (!('contact' in legacy) && !('email' in legacy)) return record;
    const { contact, email, ...updated } = legacy;
    changed = true;
    if (!updated.contacts && (contact?.trim() || email?.trim())) {
      updated.contacts = [
        { id: ulid(), name: contact ?? '', email: email ?? '', contactNo: '', remark: '' },
      ];
    }
    return updated;
  });
  return changed ? { ...data, records } : data;
}

function migrateSeedReferences(data: PrototypeData): PrototypeData {
  let changed = false;
  const records = data.records.map((record) => {
    const update = seedReferenceUpdates.find(
      (entry) =>
        entry.kind === record.kind && entry.previous.some((value) => value === record.reference),
    );
    if (!update) return record;
    changed = true;
    return { ...record, reference: update.reference };
  });
  return changed ? { ...data, records } : data;
}

function migratePolicyRenewability(data: PrototypeData): PrototypeData {
  let changed = false;
  const records = data.records.map((record) => {
    if (record.kind !== 'policies' || record.renewable?.trim()) return record;
    changed = true;
    return { ...record, renewable: DEFAULT_POLICY_RENEWABILITY };
  });
  return changed ? { ...data, records } : data;
}

function removeUserRoles(data: PrototypeData): PrototypeData {
  let changed = false;
  const records = data.records.map((record) => {
    if (record.kind !== 'users' || !('role' in record)) return record;
    const updated = { ...record };
    delete (updated as typeof updated & { role?: string }).role;
    changed = true;
    return updated;
  });
  return changed ? { ...data, records } : data;
}

function seedAdditionalUsers(data: PrototypeData): PrototypeData {
  if (data.additionalUsersSeeded) return data;
  const records = [...data.records];
  const references = new Set(
    records
      .filter((record) => record.kind === 'users')
      .map((record) => record.reference.toUpperCase()),
  );
  let nextReference = 4;
  for (const user of additionalSeedUsers) {
    if (records.some((record) => record.id === user.id)) continue;
    let reference = user.reference;
    while (references.has(reference.toUpperCase())) {
      reference = 'EMP-' + String(++nextReference).padStart(3, '0');
    }
    references.add(reference.toUpperCase());
    records.push({ ...user, reference });
  }
  return { ...data, records, additionalUsersSeeded: true };
}

function ensureLoginUsers(data: PrototypeData): PrototypeData {
  const missing = mockLoginUsers.filter(
    (user) => !data.records.some((record) => record.id === user.id),
  );
  if (!missing.length) return data;
  return { ...data, records: [...data.records, ...missing.map((user) => ({ ...user }))] };
}

export function loadLogin(): string | null {
  try {
    const saved = localStorage.getItem('qbe-insurance-session');
    if (saved === 'active') return currentUser.id;
    return saved && isMockUserId(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveLogin(userId: string): void {
  try {
    localStorage.setItem('qbe-insurance-session', userId);
  } catch {
    // Login remains available for the current page when session storage is unavailable.
  }
}

export function clearLogin(): void {
  try {
    localStorage.removeItem('qbe-insurance-session');
  } catch {
    // The current page can still end its in-memory login session.
  }
}

function migrateRecordStatuses(data: PrototypeData): PrototypeData {
  let changed = false;
  const records = data.records.map((record) => {
    const hasDerivedStatus = ['customers', 'policies', 'quotes', 'invoices'].includes(record.kind);
    if (!hasDerivedStatus || record.status === undefined || record.status === DELETED_STATUS)
      return record;
    changed = true;
    const updated = { ...record };
    const legacyDate = record.issuingDate || record.createdDate || DEMO_DATE;
    if (record.kind !== 'customers' && record.status === 'Cancelled')
      updated.cancellationDate ||= legacyDate;
    if (record.kind === 'invoices') {
      updated.issuingDate ||= record.createdDate || DEMO_DATE;
    }
    if (record.kind === 'quotes' && record.status === 'Secured') updated.securedDate ||= legacyDate;
    delete updated.status;
    return updated;
  });
  return changed ? { ...data, records } : data;
}

function migrateInvoicePayments(data: PrototypeData): PrototypeData {
  let changed = false;
  const records = data.records.map((record) => {
    if (record.kind !== 'invoices') return record;
    const legacy = record as typeof record & { paidDate?: string };
    const { paidDate, ...updated } = legacy;
    const wasPaid = record.status === 'Paid';
    if (!paidDate && !wasPaid) return record;
    changed = true;
    if (!updated.payments?.length) {
      updated.payments = [
        {
          id: ulid(),
          reference: `PAY-${record.reference}`,
          remarks: 'Migrated from paid date',
          amount: record.amount ?? invoiceTotal(record.items ?? []),
          paidBy: 'Legacy payment',
          createdDate: paidDate || record.createdDate || record.issuingDate || DEMO_DATE,
          createdBy: record.createdBy || currentUser.id,
        },
      ];
    }
    return updated;
  });
  return changed ? { ...data, records } : data;
}

function migrateLegacyChanges(data: PrototypeData): PrototypeData {
  let changed = false;
  const records = data.records.map((record) => {
    const legacyChange: unknown = record.change;
    if (record.kind !== 'endorsements') return record;
    const description =
      typeof legacyChange === 'string'
        ? [record.description, legacyChange].filter(Boolean).join('\n')
        : record.description;
    const needsRemarks = record.remarks === undefined && Boolean(description);
    if (typeof legacyChange !== 'string' && !needsRemarks) return record;
    changed = true;
    return {
      ...record,
      ...(typeof legacyChange === 'string' ? { change: {}, description } : {}),
      ...(needsRemarks ? { remarks: description } : {}),
    };
  });
  return changed ? { ...data, records } : data;
}

function migrateResourceIds(data: PrototypeData): PrototypeData {
  const ids = new Map<string, string>();
  for (const record of data.records) {
    const isCanonical =
      isValid(record.id) && /^[0-7]/.test(record.id) && record.id === record.id.toUpperCase();
    if (!isCanonical) ids.set(record.id, ulid());
  }
  if (ids.size === 0) return data;

  const relationshipFields = [
    'customerId',
    'companyId',
    'supplierId',
    'policyId',
    'rootPolicyId',
    'createdBy',
    'securedBy',
    'cancelledBy',
  ] as const;
  const records = data.records.map((record) => {
    const updated = { ...record, id: ids.get(record.id) ?? record.id };
    for (const field of relationshipFields) {
      const replacement = record[field] && ids.get(record[field]);
      if (replacement) updated[field] = replacement;
    }
    if (record.items) {
      updated.items = record.items.map((item) => ({
        ...item,
        referenceId: invoiceItemKinds[item.type]
          ? (ids.get(item.referenceId) ?? item.referenceId)
          : item.referenceId,
      }));
    }
    if (record.payments) {
      updated.payments = record.payments.map((payment) => ({
        ...payment,
        createdBy: ids.get(payment.createdBy) ?? payment.createdBy,
      }));
    }
    return updated;
  });
  return { ...data, records };
}

function isPrototypeData(
  value: unknown,
): value is Omit<PrototypeData, 'optionValues'> & { optionValues?: Partial<OptionValues> } {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<PrototypeData>;
  return (
    Array.isArray(data.records) &&
    Array.isArray(data.followUpOptions) &&
    Array.isArray(data.weeklyIssues)
  );
}

export function savePrototypeData(data: PrototypeData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export interface TablePreferences {
  order: string[];
  visibleKeys: string[];
}

function tablePreferencesKey(userId: string, resource: string): string {
  return (
    'qbe-insurance-table-columns-v1:' +
    encodeURIComponent(userId) +
    ':' +
    encodeURIComponent(resource)
  );
}

export function loadTablePreferences(userId: string, resource: string): TablePreferences | null {
  try {
    const raw = localStorage.getItem(tablePreferencesKey(userId, resource));
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return null;
    const { order, visibleKeys } = value as Partial<TablePreferences>;
    if (!Array.isArray(order) || !order.every((key) => typeof key === 'string')) return null;
    if (!Array.isArray(visibleKeys) || !visibleKeys.every((key) => typeof key === 'string'))
      return null;
    return { order, visibleKeys };
  } catch {
    return null;
  }
}

export function saveTablePreferences(
  userId: string,
  resource: string,
  layout: TablePreferences,
): boolean {
  try {
    localStorage.setItem(tablePreferencesKey(userId, resource), JSON.stringify(layout));
    return true;
  } catch {
    return false;
  }
}
