import type { SelectOption } from '@qbe/ui';
import type { InsuranceRecord } from '../data/model';
import type { InsuranceClassColors } from '../data/optionValues';
import { InsuranceClassChip } from './InsuranceClassChip';
import { DirectoryChip } from './LinkedResource';

export function selectionOptionRenderer(
  field: string,
  records: InsuranceRecord[],
  colors?: InsuranceClassColors,
) {
  if (field === 'insuranceClass') {
    return (option: SelectOption) => <InsuranceClassChip value={option.label} colors={colors} />;
  }
  if (field !== 'companyId' && field !== 'supplierId') return undefined;
  return (option: SelectOption) => {
    const record = records.find((item) => item.id === option.value);
    if (!record) return <span>{option.label}</span>;
    return (
      <span className="directory-selection">
        <DirectoryChip record={record} />
        <span className="directory-selection-name">{record.name}</span>
      </span>
    );
  };
}
