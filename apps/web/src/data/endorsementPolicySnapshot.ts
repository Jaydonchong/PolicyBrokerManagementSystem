import { DELETED_STATUS, DEMO_DATE, endorsablePolicyFields, type InsuranceRecord } from './model';

function compareEndorsements(a: InsuranceRecord, b: InsuranceRecord) {
  return (
    (a.effectiveDate ?? '').localeCompare(b.effectiveDate ?? '') ||
    (a.createdDate ?? '').localeCompare(b.createdDate ?? '') ||
    a.id.localeCompare(b.id)
  );
}

function activeEndorsements(policyId: string, records: InsuranceRecord[]) {
  return records
    .filter(
      (record) =>
        record.kind === 'endorsements' &&
        record.policyId === policyId &&
        record.status !== DELETED_STATUS &&
        record.status !== 'Cancelled' &&
        !record.cancellationDate,
    )
    .sort(compareEndorsements);
}

function reverseChanges(policy: InsuranceRecord, endorsements: InsuranceRecord[]) {
  let snapshot = policy;
  for (const record of [...endorsements].reverse()) {
    for (const key of endorsablePolicyFields) {
      const change = record.change?.[key];
      if (change) snapshot = { ...snapshot, [key]: change.old ?? undefined };
    }
  }
  return snapshot;
}

export function currentPolicySnapshot(policy: InsuranceRecord, records: InsuranceRecord[]) {
  return reverseChanges(
    policy,
    activeEndorsements(policy.id, records).filter(
      (record) => !!record.effectiveDate && record.effectiveDate > DEMO_DATE,
    ),
  );
}

export function endorsementPolicySnapshot(
  policy: InsuranceRecord,
  endorsement: InsuranceRecord,
  records: InsuranceRecord[],
  side: 'before' | 'after' = 'after',
) {
  let snapshot = reverseChanges(
    policy,
    activeEndorsements(policy.id, records).filter(
      (record) => compareEndorsements(record, endorsement) >= 0,
    ),
  );
  for (const key of endorsablePolicyFields) {
    const change = endorsement.change?.[key];
    if (change)
      snapshot = { ...snapshot, [key]: change[side === 'before' ? 'old' : 'new'] ?? undefined };
  }
  return snapshot;
}
