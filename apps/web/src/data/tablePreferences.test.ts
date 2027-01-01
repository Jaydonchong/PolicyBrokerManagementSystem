import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadTablePreferences, saveTablePreferences } from './storage';

afterEach(() => vi.unstubAllGlobals());

describe('table preferences', () => {
  it('restores a saved layout only for the same user and resource', () => {
    const values = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
    const layout = { order: ['name', 'status', 'date'], visibleKeys: ['name', 'status'] };
    expect(saveTablePreferences('user-a', 'policies', layout)).toBe(true);
    expect(loadTablePreferences('user-a', 'policies')).toEqual(layout);
    expect(loadTablePreferences('user-b', 'policies')).toBeNull();
    expect(loadTablePreferences('user-a', 'quotes')).toBeNull();
  });
});
