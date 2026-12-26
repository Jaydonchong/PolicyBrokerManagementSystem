import { fieldsByKind } from './fields';
import { invoiceItemKinds, type InsuranceRecord, type InvoiceItem } from './model';

export function linkedPendingRecords(items: InvoiceItem[], pending: InsuranceRecord[]) {
  const linked = new Map<string, InsuranceRecord>();
  function include(id: string | undefined) {
    const record = pending.find((entry) => entry.id === id);
    if (!record || linked.has(record.id)) return;
    linked.set(record.id, record);
    for (const field of fieldsByKind[record.kind]) {
      if (field.relationship) include(record[field.key]);
    }
    include(record.createdBy);
    include(record.change?.customerId?.new ?? undefined);
  }
  for (const item of items) {
    if (invoiceItemKinds[item.type]) include(item.referenceId);
  }
  return [...linked.values()];
}
