import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSeedData } from './seed';
import { loadPrototypeData, savePrototypeData } from './storage';

afterEach(() => vi.unstubAllGlobals());

describe('option values in browser storage', () => {
  it('adds default options to existing data without replacing records', () => {
    const { records, followUpOptions, weeklyIssues } = createSeedData();
    const legacy = { records, followUpOptions, weeklyIssues };
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(legacy) });
    const loaded = loadPrototypeData();
    expect(loaded.records).toEqual(legacy.records);
    expect(loaded.optionValues.insuranceClass).toEqual(['Car', 'Marine', 'Motor']);
  });

  it('restores edited option values after saving', () => {
    let stored = '';
    vi.stubGlobal('localStorage', {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value;
      },
    });
    const data = createSeedData();
    data.optionValues.insuranceClass = ['Marine'];
    expect(savePrototypeData(data)).toBe(true);
    expect(loadPrototypeData().optionValues.insuranceClass).toEqual(['Marine']);
  });

  it('ignores previously saved settings for static options', () => {
    const data = createSeedData();
    const stored = JSON.stringify({
      ...data,
      optionValues: { ...data.optionValues, userStatus: ['Custom status'] },
    });
    vi.stubGlobal('localStorage', { getItem: () => stored });
    expect(loadPrototypeData().optionValues).toEqual({
      insuranceClass: ['Car', 'Marine', 'Motor'],
      endorsementType: ['Premium', 'Non-premium'],
    });
  });
});
