import { isValid, ulid } from 'ulid';
import {
  DEFAULT_POLICY_RENEWABILITY,
  DEMO_DATE,
  invoiceItemKinds,
  type PrototypeData,
} from './model';
import { createSeedData } from './seed';
import { defaultOptionValues, optionKeys, type OptionValues } from './optionValues';

const STORAGE_KEY = 'qbe-insurance-prototype-v1';

export function loadPrototypeData(): PrototypeData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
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
      const migrated = migratePolicyRenewability(
        migrateResourceIds(migrateRecordStatuses(migrateLegacyChanges(normalized))),
      );
      if (migrated !== normalized) savePrototypeData(migrated);
      return migrated;
    }
  } catch {
    // Storage may be unavailable or contain an invalid value.
  }
  return createSeedData();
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

function migrateRecordStatuses(data: PrototypeData): PrototypeData {
  let changed = false;
  const records = data.records.map((record) => {
    const hasDerivedStatus = ['customers', 'policies', 'quotes', 'invoices'].includes(record.kind);
    if (!hasDerivedStatus || record.status === undefined) return record;
    changed = true;
    const updated = { ...record };
    const legacyDate = record.issuingDate || record.createdDate || DEMO_DATE;
    if (record.kind !== 'customers' && record.status === 'Cancelled')
      updated.cancellationDate ||= legacyDate;
    if (record.kind === 'invoices') {
      updated.issuingDate ||= record.createdDate || DEMO_DATE;
      if (record.status === 'Paid') updated.paidDate ||= legacyDate;
    }
    if (record.kind === 'quotes' && record.status === 'Secured') updated.securedDate ||= legacyDate;
    delete updated.status;
    return updated;
  });
  return changed ? { ...data, records } : data;
}

function migrateLegacyChanges(data: PrototypeData): PrototypeData {
  let changed = false;
  const records = data.records.map((record) => {
    const legacyChange: unknown = record.change;
    if (record.kind !== 'endorsements' || typeof legacyChange !== 'string') return record;
    changed = true;
    return {
      ...record,
      change: {},
      description: [record.description, legacyChange].filter(Boolean).join('\n'),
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
