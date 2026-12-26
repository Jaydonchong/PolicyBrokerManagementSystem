import { ValueChip } from '@qbe/ui';
import { insuranceClassColor, type InsuranceClassColors } from '../data/optionValues';

export function InsuranceClassChip({
  value,
  colors,
}: {
  value?: string;
  colors?: InsuranceClassColors;
}) {
  if (!value) return <>—</>;
  return <ValueChip label={value} color={insuranceClassColor(value, colors)} />;
}
