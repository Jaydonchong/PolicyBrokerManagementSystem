import { DEMO_DATE, type AuditEvent, type AuditEventName, type PrototypeData } from './model';

function sampleDate(date: string | undefined, created: string, hour: number): string {
  const candidate = date?.slice(0, 10);
  const validDay = (value: string | undefined): value is string =>
    !!value &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value + 'T00:00:00+08:00'));
  const start = validDay(created) ? created : DEMO_DATE;
  const day = validDay(candidate) && candidate >= start ? candidate : start;
  return new Date(day + 'T' + String(hour).padStart(2, '0') + ':00:00+08:00').toISOString();
}

export function backfillAuditHistory(
  data: PrototypeData,
  sampleIds?: ReadonlySet<string>,
): PrototypeData {
  const existing = data.auditEvents ?? [];
  const recorded = new Set(existing.map((event) => event.resourceId));
  const users = data.records.filter((record) => record.kind === 'users');
  const generated: AuditEvent[] = [];
  const policies = data.records.filter((record) => record.kind === 'policies');
  let addedDraftDocument = false;

  for (const record of data.records) {
    if (sampleIds && !sampleIds.has(record.id)) continue;
    if (recorded.has(record.id) || !record.createdDate || !record.createdBy) continue;
    const created = record.createdDate;
    function add(
      event: AuditEventName,
      date: string | undefined,
      hour: number,
      userId: string,
      details?: Pick<AuditEvent, 'changes' | 'details' | 'linkedResourceId'>,
      suffix: string = event,
    ) {
      generated.push({
        id: `sample-${record.id}-${suffix}`,
        resourceId: record.id,
        userId,
        event,
        date: sampleDate(date, created, hour),
        ...details,
      });
    }

    add('Created', created, 9, record.createdBy);
    for (const document of record.documents ?? []) {
      add(
        'Documents uploaded',
        document.addedAt,
        11,
        document.createdBy || record.createdBy,
        { details: document.name },
        'document-' + document.id,
      );
    }
    if (record.kind === 'quotes' && record.securedDate) {
      add('Secured', record.securedDate, 12, record.securedBy || record.createdBy);
    }
    if (record.cancellationDate) {
      add('Cancelled', record.cancellationDate, 13, record.cancelledBy || record.createdBy, {
        details: record.cancellationRemarks || 'Customer requested cancellation.',
      });
    }
    for (const payment of record.payments ?? []) {
      add(
        'Payment created',
        payment.createdDate,
        14,
        payment.createdBy || record.createdBy,
        { details: payment.reference },
        'payment-' + payment.id,
      );
    }
    if (record.kind === 'policies') {
      const root = record.rootPolicyId || record.id;
      const next = policies
        .filter(
          (policy) =>
            policy.id !== record.id &&
            (policy.rootPolicyId || policy.id) === root &&
            !!policy.effectiveDate &&
            !!record.effectiveDate &&
            policy.effectiveDate > record.effectiveDate,
        )
        .sort((a, b) => a.effectiveDate!.localeCompare(b.effectiveDate!))[0];
      if (next)
        add('Renewed', next.createdDate, 15, next.createdBy || record.createdBy, {
          linkedResourceId: next.id,
        });
    }
    if (record.status === 'Deleted') add('Deleted', created, 16, record.createdBy);
    if (['policies', 'quotes', 'endorsements', 'invoices'].includes(record.kind)) {
      const editor = users.find(
        (user) =>
          user.id !== record.createdBy && (!user.createdDate || user.createdDate <= created),
      );
      add('Edited', created, 10, editor?.id || record.createdBy, {
        changes: [{ field: 'Name', old: record.name + ' (draft)', new: record.name }],
      });
    }
    if (!addedDraftDocument && record.kind === 'policies' && record.documents?.length) {
      addedDraftDocument = true;
      add(
        'Documents uploaded',
        created,
        10,
        record.createdBy,
        { details: 'Draft policy schedule.pdf' },
        'draft-upload',
      );
      add('Documents removed', created, 12, record.createdBy, {
        details: 'Draft policy schedule.pdf',
      });
    }
  }

  if (!generated.length) return data;
  generated.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  return { ...data, auditEvents: [...generated, ...existing] };
}
