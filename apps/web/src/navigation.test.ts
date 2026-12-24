import { describe, expect, it } from 'vitest';
import { pathForPage, pageFromPath } from './navigation';

describe('Page routing', () => {
  it('opens the dashboard when the URL has no path', () => {
    expect(pageFromPath('/')).toBe('dashboard');
  });

  it('opens a page from its pathname', () => {
    expect(pageFromPath('/policies')).toBe('policies');
  });

  it('reports unknown paths as not found', () => {
    expect(pageFromPath('/policies/unknown')).toBeNull();
  });
});

describe('Settings navigation', () => {
  it('opens the requested settings section from its URL', () => {
    expect(pageFromPath('/settings/suppliers')).toBe('suppliers');
  });

  it('keeps settings sections under the Settings URL', () => {
    expect(pathForPage('companies')).toBe('/settings/companies');
  });
});
