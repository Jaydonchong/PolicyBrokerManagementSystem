import { describe, expect, it } from 'vitest';
import { fieldsByKind } from './fields';
import { defaultOptionValues } from './optionValues';

describe('insurance class options', () => {
  it('offers Car, Marine and Motor for policies and quotes', () => {
    const values = defaultOptionValues();
    for (const kind of ['policies', 'quotes'] as const) {
      const key = fieldsByKind[kind].find((field) => field.key === 'insuranceClass')?.optionKey;
      expect(key).toBe('insuranceClass');
      expect(key && values[key]).toEqual(['Car', 'Marine', 'Motor']);
    }
  });
});
