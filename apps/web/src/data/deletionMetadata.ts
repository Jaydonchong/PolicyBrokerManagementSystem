import { DELETED_STATUS, todayDate, type PrototypeData } from './model';

export function deletionMetadata(date: Date): { deletedAt: string; deletedDate: string } {
  return { deletedAt: date.toISOString(), deletedDate: todayDate(date) };
}

export function repairDeletionMetadata(data: PrototypeData): PrototypeData {
  let changed = false;
  const records = data.records.map((record) => {
    if (record.status !== DELETED_STATUS || (record.deletedAt && record.deletedDate)) return record;
    // Sample audit events cannot establish the time of a deletion.
    const timestamps = (data.auditEvents ?? [])
      .filter(
        (event) =>
          event.resourceId === record.id &&
          event.event === 'Deleted' &&
          !event.id.startsWith('sample-'),
      )
      .map((event) => Date.parse(event.date))
      .filter(Number.isFinite);
    const timestamp = record.deletedAt ? Date.parse(record.deletedAt) : Math.max(...timestamps);
    if (!Number.isFinite(timestamp)) return record;
    changed = true;
    const metadata = deletionMetadata(new Date(timestamp));
    return {
      ...record,
      deletedAt: record.deletedAt || metadata.deletedAt,
      deletedDate: record.deletedDate || metadata.deletedDate,
    };
  });
  return changed ? { ...data, records } : data;
}
