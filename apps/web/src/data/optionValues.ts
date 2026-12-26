import { isChipColor, type ChipColor } from '@qbe/ui';

export type InsuranceClassColors = Record<string, ChipColor>;

export function insuranceClassColor(value: string, colors?: InsuranceClassColors): ChipColor {
  const configured = colors && Object.hasOwn(colors, value) ? colors[value] : undefined;
  if (isChipColor(configured)) return configured;
  if (value === 'Marine') return 'blue';
  if (value === 'Car') return 'amber';
  return 'neutral';
}

export const optionGroups = {
  insuranceClass: { label: 'Insurance class', values: ['Car', 'Marine', 'Motor'] },
  endorsementType: { label: 'Endorsement type', values: ['Premium', 'Non-premium'] },
};

export type OptionKey = keyof typeof optionGroups;
export type OptionValues = Record<OptionKey, string[]>;

export const optionKeys = Object.keys(optionGroups) as OptionKey[];

export function defaultOptionValues(): OptionValues {
  return Object.fromEntries(
    optionKeys.map((key) => [key, [...optionGroups[key].values]]),
  ) as OptionValues;
}
