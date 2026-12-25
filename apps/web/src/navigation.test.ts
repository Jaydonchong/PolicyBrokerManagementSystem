import { describe, expect, it } from 'vitest';
import { pathForPage, pageFromPath, recordFromPath, pathForRecord } from './navigation';

describe('Page routing', () => {
  it('opens a resource details page by its stable ID', () => {
    expect(pathForRecord({ kind: 'policies', id: 'policy-123' })).toBe('/policies/policy-123');
    expect(recordFromPath('/policies/policy-123')).toEqual({ kind: 'policies', id: 'policy-123' });
    expect(pageFromPath('/policies/policy-123')).toBe('policies');
  });
  it('opens the dashboard when the URL has no path', () => {
    expect(pageFromPath('/')).toBe('dashboard');
  });

  it('opens a page from its pathname', () => {
    expect(pageFromPath('/policies')).toBe('policies');
  });

  it('reports unknown paths as not found', () => {
    expect(pageFromPath('/policies/unknown/extra')).toBeNull();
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
