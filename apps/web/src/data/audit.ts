import { ulid } from 'ulid';
import { fieldsByKind } from './fields';
import { policyUrls } from './policyUrls';
import {
  endorsablePolicyFields,
  type AuditChange,
  type AuditEvent,
  type AuditEventName,
  type InsuranceRecord,
} from './model';

export function auditEvent(
  resourceId: string,
  userId: string,
  event: AuditEventName,
  details?: Pick<AuditEvent, 'changes' | 'details' | 'linkedResourceId'>,
): AuditEvent {
  return { id: ulid(), resourceId, userId, event, date: new Date().toISOString(), ...details };
}

export function endorsementAuditChanges(
  previous: InsuranceRecord | undefined,
  next: InsuranceRecord,
): AuditChange[] {
  if (next.kind !== 'endorsements') return [];
  return endorsablePolicyFields.flatMap((key) => {
    const before = previous?.change?.[key];
    const after = next.change?.[key];
    const old = before ? before.new : (after?.old ?? null);
    const value = after ? after.new : (before?.old ?? null);
    if (old === value) return [];
    const field = fieldsByKind.policies.find((item) => item.key === key)!;
    return [{ field: field.label, old, new: value }];
  });
}

export function recordAudit(
  previous: InsuranceRecord,
  next: InsuranceRecord,
  userId: string,
): AuditEvent | undefined {
  const changes = endorsementAuditChanges(previous, next);
  const fields = fieldsByKind[next.kind].filter(
    (field) => !['createdBy', 'createdDate'].includes(field.key),
  );
  for (const field of fields) {
    const old = previous[field.key] || null;
    const value = next[field.key] || null;
    if (old !== value) changes.push({ field: field.label, old, new: value });
  }
  if (next.kind === 'policies') {
    const old = policyUrls(previous).join('\n') || null;
    const value = policyUrls(next).join('\n') || null;
    if (old !== value) changes.push({ field: 'URLs', old, new: value });
  }
  if (
    next.kind === 'invoices' &&
    JSON.stringify(previous.items ?? []) !== JSON.stringify(next.items ?? [])
  ) {
    changes.push({
      field: 'Invoice items',
      old: JSON.stringify(previous.items ?? []),
      new: JSON.stringify(next.items ?? []),
    });
  }
  if (!changes.length) return undefined;
  return auditEvent(next.id, userId, 'Edited', { changes });
}

export function auditRecordUpdate(
  previous: InsuranceRecord | undefined,
  next: InsuranceRecord,
  userId: string,
): AuditEvent[] {
  if (!previous) {
    const changes = endorsementAuditChanges(undefined, next);
    const events = [
      auditEvent(next.id, userId, 'Created', changes.length ? { changes } : undefined),
    ];
    if (next.documents?.length) {
      events.push(
        auditEvent(next.id, userId, 'Documents uploaded', {
          details: next.documents.map((document) => document.name).join('\n'),
        }),
      );
    }
    return events;
  }
  const events: AuditEvent[] = [];
  const oldDocuments = previous.documents ?? [];
  const newDocuments = next.documents ?? [];
  const added = newDocuments.filter(
    (document) => !oldDocuments.some((old) => old.id === document.id),
  );
  const removed = oldDocuments.filter(
    (document) => !newDocuments.some((item) => item.id === document.id),
  );
  if (added.length)
    events.push(
      auditEvent(next.id, userId, 'Documents uploaded', {
        details: added.map((document) => document.name).join('\n'),
      }),
    );
  if (removed.length)
    events.push(
      auditEvent(next.id, userId, 'Documents removed', {
        details: removed.map((document) => document.name).join('\n'),
      }),
    );
  if (!previous.cancellationDate && next.cancellationDate) {
    events.push(auditEvent(next.id, userId, 'Cancelled', { details: next.cancellationRemarks }));
  } else if (next.kind === 'quotes' && !previous.securedDate && next.securedDate) {
    events.push(auditEvent(next.id, userId, 'Secured'));
  } else {
    const edited = recordAudit(previous, next, userId);
    if (edited) events.push(edited);
  }
  const payments = (next.payments ?? []).filter(
    (payment) => !previous.payments?.some((old) => old.id === payment.id),
  );
  for (const payment of payments) {
    events.push(auditEvent(next.id, userId, 'Payment created', { details: payment.reference }));
  }
  return events;
}
