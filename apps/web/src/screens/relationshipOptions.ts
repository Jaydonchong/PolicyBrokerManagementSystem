import type { SelectOption } from '@qbe/ui';
import type { EntityKind, InsuranceRecord } from '../data/model';

export function relationshipOptions(records: InsuranceRecord[], kind: EntityKind): SelectOption[] {
  return records
    .filter((record) => record.kind === kind)
    .map((record) => ({
      value: record.id,
      label: record.name,
      details: { id: record.id, referenceId: record.reference || undefined },
      description: record.kind === 'users' && record.alias ? '@' + record.alias : undefined,
    }));
}
