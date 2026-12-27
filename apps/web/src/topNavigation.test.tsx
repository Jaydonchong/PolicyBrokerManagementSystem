import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App';

afterEach(() => vi.unstubAllGlobals());

it('opens the side navigation from the header and groups Customers before Settings', () => {
  vi.stubGlobal('localStorage', { getItem: () => 'active' });
  const markup = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/dashboard']}>
      <App />
    </MemoryRouter>,
  );
  const header = markup.match(/<header class="app-header">([\s\S]*?)<\/header>/)?.[1] ?? '';
  const navigation = markup.match(/<nav aria-label="Main navigation">([\s\S]*?)<\/nav>/)?.[1] ?? '';
  expect(header).toMatch(/<a[^>]*href="\/dashboard"[^>]*>[\s\S]*?QBE Insurance/);
  expect(header).toContain('aria-controls="app-navigation"');
  expect(navigation).toContain('href="/dashboard"');
  expect(navigation).toMatch(/>Customers<\/a>[\s\S]*?>Settings<\/a>/);
});
