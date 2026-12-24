import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { Dashboard } from './Dashboard';

describe('Dashboard', () => {
  it('shows expiring policies as a warning banner', () => {
    const markup = renderToStaticMarkup(
      <Dashboard data={createSeedData()} onPolicies={() => {}} />,
    );

    expect(markup).toContain('q-banner-warning');
  });
});
