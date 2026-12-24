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
