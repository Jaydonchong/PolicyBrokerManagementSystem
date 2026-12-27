import type { InsuranceRecord } from './model';

export function referenceExists(records: InsuranceRecord[], record: InsuranceRecord) {
  return records.some(
    (item) =>
      item.kind === record.kind &&
      item.id !== record.id &&
      item.reference.trim().toLowerCase() === record.reference.trim().toLowerCase(),
  );
}
