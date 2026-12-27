import {
  DELETED_STATUS,
  DEMO_DATE,
  endorsablePolicyFields,
  type EndorsablePolicyField,
  type InsuranceRecord,
} from './model';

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
    .sort(
      (a, b) =>
        (a.effectiveDate ?? '').localeCompare(b.effectiveDate ?? '') ||
        (a.createdDate ?? '').localeCompare(b.createdDate ?? '') ||
        a.id.localeCompare(b.id),
    );
}

export function policySnapshot(
  policy: InsuranceRecord,
  records: InsuranceRecord[],
  date = DEMO_DATE,
) {
  const upcoming = activeEndorsements(policy.id, records).filter(
    (endorsement) => !!endorsement.effectiveDate && endorsement.effectiveDate > date,
  );
  let snapshot = policy;
  for (const endorsement of [...upcoming].reverse()) {
    for (const key of endorsablePolicyFields) {
      const change = endorsement.change?.[key];
      if (change) snapshot = { ...snapshot, [key]: change.old ?? undefined };
    }
  }
  const byField: Partial<Record<EndorsablePolicyField, InsuranceRecord[]>> = {};
  for (const endorsement of upcoming) {
    for (const key of endorsablePolicyFields) {
      if (endorsement.change?.[key]) (byField[key] ??= []).push(endorsement);
    }
  }
  return { policy: snapshot, upcomingByField: byField };
}

export function materializeLegacyEndorsements(records: InsuranceRecord[]): InsuranceRecord[] {
  return records.map((policy) => {
    if (policy.kind !== 'policies') return policy;
    const endorsements = activeEndorsements(policy.id, records);
    let latest = policy;
    for (const key of endorsablePolicyFields) {
      const changes = endorsements.flatMap((record) => {
        const change = record.change?.[key];
        return change ? [change] : [];
      });
      if (!changes.length) continue;
      const isContinuous = changes.every(
        (change, index) => index === 0 || change.old === changes[index - 1].new,
      );
      const stored = policy[key] ?? null;
      const matchesEarlierValue = changes.some((change) => change.old === stored);
      const value = changes[changes.length - 1].new;
      if (isContinuous && matchesEarlierValue && stored !== value) {
        latest = { ...latest, [key]: value ?? undefined };
      }
    }
    return latest;
  });
}

export function reconcileEndorsement(
  previous: InsuranceRecord[],
  next: InsuranceRecord[],
  endorsementId: string,
): InsuranceRecord[] {
  const before = previous.find((record) => record.id === endorsementId);
  const after = next.find((record) => record.id === endorsementId);
  if (before?.kind !== 'endorsements' && after?.kind !== 'endorsements') return next;
  const signature = (record?: InsuranceRecord) =>
    JSON.stringify([
      record?.policyId,
      record?.effectiveDate,
      record?.createdDate,
      record?.status,
      record?.cancellationDate,
      record?.change,
    ]);
  if (signature(before) === signature(after)) return next;

  const updated = new Map(next.map((record) => [record.id, record]));
  const policyIds = new Set([before?.policyId, after?.policyId]);
  for (const policyId of policyIds) {
    if (!policyId) continue;
    const policy = updated.get(policyId);
    if (policy?.kind !== 'policies') continue;
    const oldChain = activeEndorsements(policyId, previous);
    const newChain = activeEndorsements(policyId, next);
    let latest = policy;
    for (const key of endorsablePolicyFields) {
      const wasChanged = before?.policyId === policyId && Boolean(before.change?.[key]);
      const isChanged = after?.policyId === policyId && Boolean(after.change?.[key]);
      if (!wasChanged && !isChanged) continue;
      const firstChange = oldChain.find((record) => record.change?.[key])?.change?.[key];
      let value = firstChange ? firstChange.old : (policy[key] ?? null);
      for (const endorsement of newChain) {
        const change = endorsement.change?.[key];
        if (!change) continue;
        const current = updated.get(endorsement.id)!;
        if (change.old !== value) {
          updated.set(endorsement.id, {
            ...current,
            change: { ...current.change, [key]: { ...change, old: value } },
          });
        }
        value = change.new;
      }
      latest = { ...latest, [key]: value ?? undefined };
    }
    updated.set(policyId, latest);
  }
  return next.map((record) => updated.get(record.id) ?? record);
}
