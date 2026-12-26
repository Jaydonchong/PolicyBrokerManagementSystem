import type { SelectOption } from '@qbe/ui';
import type { EntityKind, InsuranceRecord } from '../data/model';

export const unsavedLabel = 'Unsaved';

export function relationshipOptions(
  records: InsuranceRecord[],
  kind: EntityKind,
  unsavedRecords: InsuranceRecord[] = [],
): SelectOption[] {
  return records
    .filter((record) => record.kind === kind)
    .map((record) => ({
      value: record.id,
      label: record.name,
      details: {
        id: unsavedRecords.some((entry) => entry.id === record.id) ? unsavedLabel : record.id,
        ...(kind === 'users' ? { showId: false } : { referenceId: record.reference || undefined }),
      },
      description: record.kind === 'users' && record.alias ? '@' + record.alias : undefined,
    }));
}
