import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App';

afterEach(() => vi.unstubAllGlobals());

it('links the app title to the dashboard and places Customers immediately before Settings', () => {
  vi.stubGlobal('localStorage', { getItem: () => 'active' });
  const markup = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/dashboard']}>
      <App />
    </MemoryRouter>,
  );
  const header = markup.match(/<header class="app-header">([\s\S]*?)<\/header>/)?.[1] ?? '';
  const navigation = header.match(/<nav aria-label="Main navigation">([\s\S]*?)<\/nav>/)?.[1] ?? '';
  expect(header).toMatch(/<a[^>]*href="\/dashboard"[^>]*>[\s\S]*?QBE Insurance/);
  expect(navigation).not.toContain('Dashboard');
  expect(navigation).toMatch(/>Customers<\/a>[\s\S]*?>Settings<\/a>/);
  expect(navigation).not.toMatch(
    />Customers<\/a>[\s\S]*?<a[\s\S]*?>[^<]+<\/a>[\s\S]*?>Settings<\/a>/,
  );
});
