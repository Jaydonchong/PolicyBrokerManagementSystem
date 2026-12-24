import { describe, expect, it } from 'vitest';
import { hashForPage, pageFromHash } from './navigation';

describe('Settings navigation', () => {
  it('opens the requested settings section from its URL', () => {
    expect(pageFromHash('#settings/suppliers')).toBe('suppliers');
  });

  it('keeps settings sections under the Settings URL', () => {
    expect(hashForPage('companies')).toBe('#settings/companies');
  });
});
